// 行为层回归测试（第 4 批 P1-9）：真实调用服务端 action handler，
// 数据库为临时文件（迁移链逐级建表），不触碰用户数据。
// 运行：bun run test（或 bun scripts/regression-test.ts）
// 覆盖：迁移链空库+存量升级（0007 去重）、answerQuiz 模式判定与幂等、
// 跨项目搬移拒绝、覆盖导入原子性、删项目级联、唯一约束防重复行。
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Actions } from "../server/src/actions";

let passed = 0;
let failed = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; failures.push(name); console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`); }
}
async function expectReject(name: string, fn: () => Promise<unknown>) {
  try { await fn(); check(name, false, "未抛错"); }
  catch { check(name, true); }
}

const MIGRATIONS = readdirSync(new URL("../drizzle", import.meta.url))
  .filter((f) => f.endsWith(".sql")).sort();
function applyMigration(sqlite: Database, file: string) {
  const sql = readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8");
  for (const stmt of sql.split("--> statement-breakpoint")) {
    const s = stmt.trim();
    if (s) sqlite.exec(s);
  }
}
function freshDb(path: string) {
  rmSync(path, { force: true });
  const sqlite = new Database(path);
  for (const f of MIGRATIONS) applyMigration(sqlite, f);
  return sqlite;
}
// 最小 fake ctx：handler 只用 ctx.db 与 ctx.invalidateQueries
function fakeCtx(sqlite: Database) {
  const db = drizzle(sqlite) as ReturnType<typeof drizzle> & {
    batch: (stmts: { all: () => unknown }[]) => Promise<unknown[]>;
  };
  // 平台 ctx.db.batch 是原子批（D1 语义）；本地 drizzle bun-sqlite 无 batch，
  // 用显式事务顺序执行等价模拟：任一语句失败整批回滚。
  db.batch = async (stmts) => {
    sqlite.exec("BEGIN");
    try {
      const results = stmts.map((stmt) => stmt.all());
      sqlite.exec("COMMIT");
      return results;
    } catch (e) {
      sqlite.exec("ROLLBACK");
      throw e;
    }
  };
  return {
    db: () => db,
    invalidateQueries: () => {},
  } as never;
}
type Handler = (ctx: never, args: never) => Promise<unknown>;
// 经 request schema 解析再调 handler，等价平台分发（默认值/校验都生效）
const call = <T>(
  action: { handler: Handler; request: { parse: (v: unknown) => unknown } },
  ctx: never, args: unknown,
): Promise<T> => action.handler(ctx, action.request.parse(args) as never) as Promise<T>;

async function main() {
  console.log("迁移链");
  const migPath = join(tmpdir(), `regression-mig-${process.pid}.db`);
  rmSync(migPath, { force: true });
  const mig = new Database(migPath);
  for (const f of MIGRATIONS) applyMigration(mig, f);
  const tables = mig.query(
    "SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[];
  check(`空库逐级升级 ${MIGRATIONS.length} 个迁移`, tables.length >= 15,
    `tables=${tables.length}`);
  // 存量升级：回到 0006 状态造重复行，再跑 0007 应去重且可重跑
  const stockPath = join(tmpdir(), `regression-stock-${process.pid}.db`);
  rmSync(stockPath, { force: true });
  const stock = new Database(stockPath);
  for (const f of MIGRATIONS.filter((x) => x < "0007")) applyMigration(stock, f);
  stock.exec(`INSERT INTO biz_projects (id,name,created_at,updated_at) VALUES ('p1','存量项目',1,1);
    INSERT INTO biz_reports (id,project_id,month,done_text,created_at,updated_at) VALUES
      ('r-old','p1','2026-12','旧',1,1000),('r-new','p1','2026-12','新',1,2000);
    INSERT INTO biz_automation_checks (id,project_id,check_id,done,created_at,updated_at) VALUES
      ('c-old','p1','chk',0,1,1000),('c-new','p1','chk',1,1,2000);
    INSERT INTO marks (item_id,kind,updated_at) VALUES ('tombstone','test',1);`);
  const m7 = MIGRATIONS.find((x) => x.startsWith("0007"));
  if (!m7) throw new Error("缺 0007 迁移");
  applyMigration(stock, m7);
  applyMigration(stock, m7); // 可重跑
  const reports = stock.query("SELECT id FROM biz_reports").all() as { id: string }[];
  const checks = stock.query("SELECT id,done FROM biz_automation_checks").all() as
    { id: string; done: number }[];
  const marks = stock.query("SELECT item_id FROM marks").all() as { item_id: string }[];
  check("0007 存量去重保留最新月报", reports.length === 1 && reports[0]?.id === "r-new");
  check("0007 存量去重保留最新打卡", checks.length === 1 && checks[0]?.done === 1);
  check("0007 不动存量标记行", marks.length === 1);
  let dupRejected = false;
  try {
    stock.exec("INSERT INTO biz_reports (id,project_id,month,created_at,updated_at) VALUES ('r-dup','p1','2026-12',1,1)");
  } catch { dupRejected = true; }
  check("唯一约束拒绝重复自然键", dupRejected);
  mig.close(); stock.close();
  rmSync(migPath, { force: true }); rmSync(stockPath, { force: true });

  console.log("answerQuiz 模式判定与幂等");
  const dbPath = join(tmpdir(), `regression-main-${process.pid}.db`);
  const sqlite = freshDb(dbPath);
  const ctx = fakeCtx(sqlite);
  type QuizRes = {
    correct: boolean; mode: string; downgraded: boolean;
    correctIndex: number | null; explanation: string | null;
    quiz: { attempts: number; firstCorrect: boolean | null; streak: number;
      dueAt: number | null; lastChosen: number; wrongCount: number };
  };
  // q0-2 正确答案 index=1：新题 practice 答错必须被强制 graded 且不揭示
  const r1 = await call<QuizRes>(Actions.answerQuiz, ctx,
    { quizId: "q0-2", chosenIndex: 0, mode: "practice", requestId: "t-1" });
  check("新题 practice 强制 graded", r1.mode === "graded" && !r1.correct);
  check("正式答错不揭示答案/解析", r1.correctIndex === null && r1.explanation === null);
  check("正式答错记错题与到期", r1.quiz.wrongCount === 1 && r1.quiz.dueAt !== null);
  const r2 = await call<QuizRes>(Actions.answerQuiz, ctx,
    { quizId: "q0-2", chosenIndex: 1, mode: "practice", requestId: "t-2" });
  check("graded 后 practice 可用并揭示", r2.mode === "practice" && r2.correct
    && r2.correctIndex === 1 && !!r2.explanation);
  check("practice 不改正式成绩", r2.quiz.firstCorrect === false
    && r2.quiz.streak === 0 && r2.quiz.dueAt === r1.quiz.dueAt
    && r2.quiz.lastChosen === 0);
  const r3 = await call<QuizRes>(Actions.answerQuiz, ctx,
    { quizId: "q0-2", chosenIndex: 1, mode: "graded", requestId: "t-3" });
  check("未到期 graded 降级 practice", r3.mode === "practice" && r3.downgraded);
  const before = r3.quiz.attempts;
  const r4 = await call<QuizRes>(Actions.answerQuiz, ctx,
    { quizId: "q0-2", chosenIndex: 1, mode: "graded", requestId: "t-3" });
  check("同 requestId 幂等不重复计", r4.quiz.attempts === before);
  await expectReject("未知测验被拒", () => call(Actions.answerQuiz, ctx,
    { quizId: "nope", chosenIndex: 0, mode: "graded", requestId: "t-x" }));

  console.log("归属校验与导入原子性");
  type ProjRes = { row: { id: string } };
  const pa = await call<ProjRes>(Actions.saveProject, ctx,
    { id: "proj-a", intent: "create", name: "项目A" });
  const pb = await call<ProjRes>(Actions.saveProject, ctx,
    { id: "proj-b", intent: "create", name: "项目B" });
  check("客户端 id 新建项目", pa.row.id === "proj-a" && pb.row.id === "proj-b");
  await call(Actions.saveCompetitor, ctx,
    { id: "comp-1", projectId: "proj-a", name: "竞品1" });
  await expectReject("跨项目搬移竞品被拒", () => call(Actions.saveCompetitor, ctx,
    { id: "comp-1", projectId: "proj-b", name: "搬移" }));
  await expectReject("跨项目删除竞品被拒", () => call(Actions.deleteCompetitor, ctx,
    { id: "comp-1", projectId: "proj-b" }));
  await expectReject("伪造项目 id 更新被拒", () => call(Actions.saveProject, ctx,
    { id: "proj-ghost", intent: "update", name: "复活" }));

  type WsRes = { projects: { id: string }[];
    competitors: { id: string; projectId: string; name: string }[] };
  const ws1 = await call<WsRes>(Actions.getWorkspace, ctx, {});
  check("搬移失败后竞品仍属项目A",
    ws1.competitors.find((c) => c.id === "comp-1")?.projectId === "proj-a");
  // 覆盖导入含非法 URL：整批回滚，原数据不丢
  await expectReject("覆盖导入非法 URL 被拒", () => call(Actions.importWorkspace, ctx, {
    mode: "overwrite", targetProjectId: "proj-a",
    data: { version: "biz-workspace/2", project: { name: "项目A改" },
      competitors: [{ name: "坏竞品", url: "javascript:alert(1)" }] },
  }));
  const ws2 = await call<WsRes>(Actions.getWorkspace, ctx, {});
  check("导入失败原数据不丢",
    ws2.competitors.some((c) => c.id === "comp-1")
    && ws2.projects.some((p) => p.id === "proj-a"));
  // 覆盖导入成功 + new 模式幂等
  type ImpRes = { projectId: string; counts: Record<string, number> };
  const imp = await call<ImpRes>(Actions.importWorkspace, ctx, {
    mode: "overwrite", targetProjectId: "proj-a",
    data: { version: "biz-workspace/2", project: { name: "项目A改" },
      competitors: [{ name: "竞品2" }],
      weekly: [{ weekStart: "2026-12-21", visits: 5 },
        { weekStart: "2026-12-21", visits: 9 }] },
  });
  check("覆盖导入成功且包内自然键去重",
    imp.counts.competitors === 1 && imp.counts.weekly === 1);
  const impNew1 = await call<ImpRes>(Actions.importWorkspace, ctx, {
    mode: "new", requestId: "imp-1",
    data: { version: "biz-workspace/2", project: { name: "导入项目" }, competitors: [] },
  });
  const impNew2 = await call<ImpRes>(Actions.importWorkspace, ctx, {
    mode: "new", requestId: "imp-1",
    data: { version: "biz-workspace/2", project: { name: "导入项目" }, competitors: [] },
  });
  check("new 导入同 requestId 不重复建", impNew1.projectId === impNew2.projectId);

  console.log("级联删除与自然键");
  await call(Actions.saveWeekly, ctx,
    { projectId: "proj-b", weekStart: "2026-12-21", visits: 10 });
  await call(Actions.saveWeekly, ctx,
    { projectId: "proj-b", weekStart: "2026-12-21", visits: 20 });
  const weekly = sqlite.query(
    "SELECT visits FROM biz_weekly WHERE project_id='proj-b'").all() as
    { visits: number }[];
  check("同周复盘冲突更新不重复行",
    weekly.length === 1 && weekly[0]?.visits === 20);
  await call(Actions.deleteProject, ctx, { id: "proj-a" });
  const orphans = sqlite.query(
    "SELECT COUNT(*) AS n FROM biz_competitors WHERE project_id='proj-a'")
    .get() as { n: number };
  const ws3 = await call<WsRes>(Actions.getWorkspace, ctx, {});
  check("删项目级联清子表且不误伤其他项目", orphans.n === 0
    && ws3.projects.some((p) => p.id === "proj-b"));

  sqlite.close();
  rmSync(dbPath, { force: true });
  console.log(`\n回归测试：${passed} 通过，${failed} 失败`);
  if (failed > 0) {
    console.error(`失败项：${failures.join("；")}`);
    process.exit(1);
  }
}

await main();
