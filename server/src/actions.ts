import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as schema from "./schema";
import originalBundle from "./content/original.json";
import deepBundle from "./content/deep.json";
import p1Bundle from "./content/p1.json";
import quizAnswers from "./content/quiz-answers.json";
import { workspaceActions } from "./workspace";

// 第 3 批 P1-5 可信判分：答案、解析与选项反馈只存服务端 quiz-answers.json，
// 客户端题库只有题干/选项/提示；作答对错一律服务端判定，正式作答答错时
// 响应不含 correctIndex/解析（防抓包探底），答对或练习模式才揭示。
interface QuizAnswer {
  correctIndex: number; stageNo: number; optionCount: number;
  explanation: string; feedbacks: (string | null)[];
}
const QUIZ_ANSWERS = quizAnswers as Record<string, QuizAnswer>;

// P2 代码分包：大内容（原文/融合/纵深）存服务端 JSON，不打进首屏 JS，
// 按需经 action 拉取并在客户端缓存。
const CONTENT_BUNDLES: Record<string, string> = {
  original: JSON.stringify(originalBundle),
  deep: JSON.stringify(deepBundle),
  p1: JSON.stringify(p1Bundle),
};

const markSchema = z.object({
  itemId: z.string(),
  kind: z.string(),
  favorite: z.boolean(),
  mastered: z.boolean(),
  inList: z.boolean(),
});

const checkSchema = z.object({
  checkId: z.string(),
  stageNo: z.number(),
  done: z.boolean(),
});

const quizSchema = z.object({
  quizId: z.string(),
  stageNo: z.number(),
  attempts: z.number(),
  wrongCount: z.number(),
  firstCorrect: z.boolean().nullable(),
  lastCorrect: z.boolean(),
  lastChosen: z.number(),
  streak: z.number(),
  dueAt: z.number().nullable(),
  updatedAt: z.number(),
});

const opsProfileSchema = z.object({
  mode: z.string(),
  tier: z.string(),
  answers: z.array(z.number()),
  updatedAt: z.number(),
}).nullable();

const profileSchema = z.object({
  profile: z.string(),
  answers: z.array(z.number()),
  updatedAt: z.number(),
}).nullable();

const DAY_MS = 24 * 60 * 60 * 1000;
// 间隔复习：答错 1 天后到期；答对按连对次数拉长 3 / 7 / 16 / 35 天
function nextDueAt(correct: boolean, streak: number, now: Date): Date {
  if (!correct) return new Date(now.getTime() + DAY_MS);
  const days = [3, 7, 16, 35][Math.min(Math.max(streak - 1, 0), 3)] ?? 35;
  return new Date(now.getTime() + days * DAY_MS);
}

export const Actions = {
  ...workspaceActions,
  getMarks: defineAction({
    description: "Returns all of the user's item marks: favorites, mastered flags, and learning-list membership.",
    request: z.object({}),
    response: z.object({ marks: z.array(markSchema) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.marks);
      return {
        marks: rows.map((r) => ({
          itemId: r.itemId,
          kind: r.kind,
          favorite: r.favorite === 1,
          mastered: r.mastered === 1,
          inList: r.inList === 1,
        })),
      };
    },
  }),

  setMark: defineAction({
    description: "Sets one mark field (favorite, mastered, or inList) for a content item, creating the row if needed.",
    request: z.object({
      itemId: z.string().trim().min(1).max(120),
      kind: z.string().trim().min(1).max(30),
      field: z.enum(["favorite", "mastered", "inList"]),
      value: z.boolean(),
    }),
    response: z.object({ mark: markSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      // P1-4：onConflict 只更新目标列，并发改不同 flag 互不覆盖
      // （不再读-改-写整行）；kind 仅新建时写入。
      const now = new Date();
      const rows = await db.insert(schema.marks).values({
        itemId: args.itemId, kind: args.kind,
        favorite: args.field === "favorite" && args.value ? 1 : 0,
        mastered: args.field === "mastered" && args.value ? 1 : 0,
        inList: args.field === "inList" && args.value ? 1 : 0,
        updatedAt: now,
      }).onConflictDoUpdate({
        target: schema.marks.itemId,
        set: { [args.field]: args.value ? 1 : 0, updatedAt: now },
      }).returning();
      const row = rows[0];
      if (!row) throw new Error("保存冲突，请刷新后重试");
      ctx.invalidateQueries();
      return {
        mark: {
          itemId: row.itemId, kind: row.kind,
          favorite: row.favorite === 1,
          mastered: row.mastered === 1,
          inList: row.inList === 1,
        },
      };
    },
  }),

  clearMarks: defineAction({
    description: "Clears all of the user's marks (favorites, mastered flags, and learning list).",
    request: z.object({}),
    response: z.object({ cleared: z.number() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // P1-3：cleared 用 delete returning 的实际删除行数，不再预先 count。
      const deleted = await db.delete(schema.marks)
        .returning({ itemId: schema.marks.itemId });
      ctx.invalidateQueries();
      return { cleared: deleted.length };
    },
  }),

  getContent: defineAction({
    description: "Returns a lazily-loaded content bundle (original guide text, deep stage text, or P1 sections) as JSON so the first screen stays light.",
    request: z.object({ key: z.enum(["original", "deep", "p1"]) }),
    response: z.object({ key: z.string(), json: z.string() }),
    async handler(_ctx, args) {
      return { key: args.key, json: CONTENT_BUNDLES[args.key] ?? "{}" };
    },
  }),

  getLearning: defineAction({
    description: "Returns persisted learning progress: checklist ticks, quiz attempts with review due dates, and the onboarding diagnosis profile.",
    request: z.object({}),
    response: z.object({
      checks: z.array(checkSchema),
      quizzes: z.array(quizSchema),
      profile: profileSchema,
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const checkRows = await db.select().from(schema.learningChecks);
      const quizRows = await db.select().from(schema.quizAttempts);
      const profileRows = await db.select().from(schema.learnerProfile).limit(1);
      const p = profileRows[0];
      let answers: number[] = [];
      if (p) {
        try {
          const parsed: unknown = JSON.parse(p.answersJson);
          if (Array.isArray(parsed)) answers = parsed.filter((x): x is number => typeof x === "number");
        } catch { answers = []; }
      }
      return {
        checks: checkRows.map((r) => ({ checkId: r.checkId, stageNo: r.stageNo, done: r.done === 1 })),
        quizzes: quizRows.map((r) => ({
          quizId: r.quizId,
          stageNo: r.stageNo,
          attempts: r.attempts,
          wrongCount: r.wrongCount,
          firstCorrect: r.firstCorrect === null ? null : r.firstCorrect === 1,
          lastCorrect: r.lastCorrect === 1,
          lastChosen: r.lastChosen,
          streak: r.streak,
          dueAt: r.dueAt ? r.dueAt.getTime() : null,
          updatedAt: r.updatedAt.getTime(),
        })),
        profile: p ? { profile: p.profile, answers, updatedAt: p.updatedAt.getTime() } : null,
      };
    },
  }),

  setCheck: defineAction({
    description: "Persists one checklist or self-test tick (done or not) so progress survives page switches and refreshes.",
    request: z.object({
      checkId: z.string().trim().min(1).max(120),
      stageNo: z.number().int().min(-1).max(9),
      done: z.boolean(),
    }),
    response: z.object({ check: checkSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      // P1-4：主键 onConflict 原子 upsert，无读-改-写竞态。
      const now = new Date();
      const rows = await db.insert(schema.learningChecks).values({
        checkId: args.checkId, stageNo: args.stageNo,
        done: args.done ? 1 : 0, updatedAt: now,
      }).onConflictDoUpdate({
        target: schema.learningChecks.checkId,
        set: { stageNo: args.stageNo, done: args.done ? 1 : 0, updatedAt: now },
      }).returning();
      const row = rows[0];
      if (!row) throw new Error("保存冲突，请刷新后重试");
      ctx.invalidateQueries();
      return { check: { checkId: row.checkId, stageNo: row.stageNo, done: row.done === 1 } };
    },
  }),

  answerQuiz: defineAction({
    description: "Records one quiz attempt with server-side grading and server-decided mode: the first attempt of a review cycle is always graded (practice requests are forced to graded, so answers cannot be probed before the graded attempt); after grading, attempts before the due date are practice and never brush streak or due date. The response reveals correctIndex/explanation only when the answer is correct or in practice mode.",
    request: z.object({
      quizId: z.string().trim().min(1).max(120),
      chosenIndex: z.number().int().min(0).max(7),
      // P3：客户端只声明意图模式，对错由服务端按答案键判定。
      mode: z.enum(["graded", "practice"]).default("graded"),
      // 兼容旧客户端字段，服务端忽略，绝不作为判定依据。
      correct: z.boolean().optional(),
      stageNo: z.number().int().min(-1).max(9).optional(),
      // P1-7 请求级幂等键：客户端每次作答生成，失败重提复用同一键，
      // 服务端已处理则返回上次结果，不重复计 attempts。
      requestId: z.string().trim().min(1).max(80).optional(),
    }),
    response: z.object({
      quiz: quizSchema,
      correct: z.boolean(),
      mode: z.enum(["graded", "practice"]),
      downgraded: z.boolean(),
      // 揭示字段：正式作答答错时为 null（只给提示再答）；答对/练习才揭示。
      // default(null) 兼容第 2 批已存的幂等响应 JSON。
      correctIndex: z.number().nullable().default(null),
      explanation: z.string().nullable().default(null),
      feedback: z.string().nullable().default(null),
    }),
    async handler(ctx, args) {
      const answer = QUIZ_ANSWERS[args.quizId];
      if (!answer) throw new Error(`未知测验：${args.quizId}`);
      if (args.chosenIndex >= answer.optionCount) {
        throw new Error(`选项超出范围：${args.quizId}`);
      }
      const correct = args.chosenIndex === answer.correctIndex;
      const db = ctx.db<typeof schema>();
      type QuizResponse = {
        quiz: z.infer<typeof quizSchema>; correct: boolean;
        mode: "graded" | "practice"; downgraded: boolean;
        correctIndex: number | null; explanation: string | null;
        feedback: string | null;
      };
      const replay = async (): Promise<QuizResponse | null> => {
        if (!args.requestId) return null;
        const seen = await db.select().from(schema.processedRequests)
          .where(eq(schema.processedRequests.requestId, args.requestId)).limit(1);
        return seen[0]?.kind === "quiz" && seen[0].responseJson
          ? JSON.parse(seen[0].responseJson) as QuizResponse : null;
      };
      const seen = await replay();
      if (seen) return seen;
      const existing = await db
        .select()
        .from(schema.quizAttempts)
        .where(eq(schema.quizAttempts.quizId, args.quizId))
        .limit(1);
      const prev = existing[0];
      const now = new Date();
      // P1-6 服务端决定模式，不信任客户端声明：
      // - 本周期已正式作答（有 dueAt 且未到期）：一律练习，graded 请求降级；
      // - 新题/到期题/只有练习记录（dueAt 为空）：一律正式作答，
      //   practice 请求被强制为 graded——正式作答前无从探底。
      const gradedThisCycle = !!prev?.dueAt && prev.dueAt.getTime() > now.getTime();
      let mode: "graded" | "practice" = gradedThisCycle ? "practice" : "graded";
      let downgraded = args.mode === "graded" && mode === "practice";
      const streak = correct ? (prev?.streak ?? 0) + 1 : 0;
      type QuizRow = {
        quizId: string; stageNo: number; attempts: number; wrongCount: number;
        firstCorrect: number | null; lastCorrect: number; lastChosen: number;
        streak: number; dueAt: Date | null; updatedAt: Date;
      };
      const gradedRow: QuizRow = {
        quizId: args.quizId,
        stageNo: answer.stageNo,
        attempts: (prev?.attempts ?? 0) + 1,
        wrongCount: (prev?.wrongCount ?? 0) + (correct ? 0 : 1),
        firstCorrect: prev && prev.firstCorrect !== null
          ? prev.firstCorrect : correct ? 1 : 0,
        lastCorrect: correct ? 1 : 0,
        lastChosen: args.chosenIndex,
        streak,
        dueAt: nextDueAt(correct, streak, now) as Date | null,
        updatedAt: now,
      };
      const toResponse = (r: QuizRow): QuizResponse => {
        // 揭示策略：答对或练习模式才返回答案/解析/所选反馈；
        // 正式作答答错只返回 correct=false，客户端显示提示再答一次。
        const reveal = correct || mode === "practice";
        return {
        quiz: {
          quizId: r.quizId, stageNo: r.stageNo, attempts: r.attempts,
          wrongCount: r.wrongCount,
          firstCorrect: r.firstCorrect === null ? null : r.firstCorrect === 1,
          lastCorrect: r.lastCorrect === 1, lastChosen: r.lastChosen,
          streak: r.streak,
          dueAt: r.dueAt ? r.dueAt.getTime() : null,
          updatedAt: r.updatedAt.getTime(),
        },
        correct, mode, downgraded,
        correctIndex: reveal ? answer.correctIndex : null,
        explanation: reveal ? answer.explanation : null,
        feedback: reveal ? (answer.feedbacks[args.chosenIndex] ?? null) : null,
        };
      };
      // P1-4 原子化写入：
      // - practice：onConflict 原子 attempts+1（SQL 自增，不读-改-写）；
      // - graded 且已有记录：条件更新（due_at 为空或已到期才生效），
      //   并行 graded 只有一个能改动行，另一个 returning 为空走降级；
      // - graded 且无记录：insert onConflictDoNothing，并行首答只有一个成功。
      // 幂等记录与作答写入同批提交：并行同 requestId 只有一个批成功，
      // 落败批整体回滚后返回已存结果，attempts 不重复计。
      // P2-4 字段语义：lastChosen/lastCorrect 只描述最近一次正式作答，
      // 练习只计 attempts，不再覆盖 lastChosen 造成展示误导。
      const practiceStmt = db.insert(schema.quizAttempts).values({
        quizId: args.quizId, stageNo: answer.stageNo, attempts: 1,
        wrongCount: 0, firstCorrect: null, lastCorrect: 0,
        lastChosen: -1, streak: 0, dueAt: null, updatedAt: now,
      }).onConflictDoUpdate({
        target: schema.quizAttempts.quizId,
        set: {
          attempts: sql`${schema.quizAttempts.attempts} + 1`,
          updatedAt: now,
        },
      }).returning();
      const quizStmt = mode === "practice"
        ? practiceStmt
        : prev
          ? db.update(schema.quizAttempts).set(gradedRow)
              .where(and(
                eq(schema.quizAttempts.quizId, args.quizId),
                or(isNull(schema.quizAttempts.dueAt),
                  lte(schema.quizAttempts.dueAt, now)),
              )).returning()
          : db.insert(schema.quizAttempts).values(gradedRow)
              .onConflictDoNothing().returning();
      const expected = mode === "practice"
        ? { ...gradedRow,
            attempts: (prev?.attempts ?? 0) + 1,
            wrongCount: prev?.wrongCount ?? 0,
            firstCorrect: prev ? prev.firstCorrect : null,
            lastCorrect: prev?.lastCorrect ?? 0,
            lastChosen: prev?.lastChosen ?? -1,
            streak: prev?.streak ?? 0,
            dueAt: prev?.dueAt ?? null }
        : gradedRow;
      const stmts: BatchItem<"sqlite">[] = [];
      if (args.requestId) {
        stmts.push(db.insert(schema.processedRequests).values({
          requestId: args.requestId, kind: "quiz",
          responseJson: JSON.stringify(toResponse(expected)), createdAt: now,
        }) as unknown as BatchItem<"sqlite">);
      }
      stmts.push(quizStmt as unknown as BatchItem<"sqlite">);
      const [first, ...rest] = stmts;
      let results: unknown[];
      try {
        results = first ? await db.batch([first, ...rest]) as unknown[] : [];
      } catch (e) {
        const again = await replay();
        if (again) return again;
        throw e;
      }
      const quizRows = results[results.length - 1] as QuizRow[] | undefined;
      let row = quizRows?.[0];
      if (!row) {
        // 并行 graded 已抢先记正式作答：本次降级为练习，只补 attempts+1，
        // 并修正幂等记录里的响应（与实际返回一致）。
        mode = "practice";
        downgraded = true;
        const rows = await db.update(schema.quizAttempts).set({
          attempts: sql`${schema.quizAttempts.attempts} + 1`,
          updatedAt: now,
        }).where(eq(schema.quizAttempts.quizId, args.quizId)).returning();
        row = rows[0] ?? expected;
        if (args.requestId) {
          await db.update(schema.processedRequests)
            .set({ responseJson: JSON.stringify(toResponse(row)) })
            .where(eq(schema.processedRequests.requestId, args.requestId));
        }
      }
      ctx.invalidateQueries();
      return toResponse(row);
    },
  }),

  saveProfile: defineAction({
    description: "Saves the onboarding diagnosis result (learner profile and answers) for path recommendations.",
    request: z.object({
      profile: z.enum(["zero", "some", "product", "engineer"]),
      answers: z.array(z.number().int().min(0).max(7)).max(12),
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      const next = {
        id: 1,
        profile: args.profile,
        answersJson: JSON.stringify(args.answers),
        updatedAt: now,
      };
      const existing = await db.select().from(schema.learnerProfile).limit(1);
      if (existing[0]) {
        await db.update(schema.learnerProfile).set(next).where(eq(schema.learnerProfile.id, 1));
      } else {
        await db.insert(schema.learnerProfile).values(next);
      }
      ctx.invalidateQueries();
      return { profile: { profile: next.profile, answers: args.answers, updatedAt: now.getTime() } };
    },
  }),

  getOpsProfile: defineAction({
    description: "Returns the saved solo-business mode diagnosis (mode, tool tier, answers), separate from the onboarding learning profile.",
    request: z.object({}),
    response: z.object({ opsProfile: opsProfileSchema }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.opsProfile).limit(1);
      const r = rows[0];
      if (!r) return { opsProfile: null };
      let answers: number[] = [];
      try {
        const parsed: unknown = JSON.parse(r.answersJson);
        if (Array.isArray(parsed)) answers = parsed.filter((x): x is number => typeof x === "number");
      } catch { answers = []; }
      return { opsProfile: { mode: r.mode, tier: r.tier, answers, updatedAt: r.updatedAt.getTime() } };
    },
  }),

  saveOpsProfile: defineAction({
    description: "Saves the solo-business mode diagnosis result (mode, recommended tool tier, answers) for the overseas operations system.",
    request: z.object({
      mode: z.enum(["saas", "digital", "ecommerce", "b2b", "service", "mixed"]),
      tier: z.enum(["lean", "pro", "auto"]),
      answers: z.array(z.number().int().min(0).max(7)).max(12),
    }),
    response: z.object({ opsProfile: opsProfileSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      const next = {
        id: 1, mode: args.mode, tier: args.tier,
        answersJson: JSON.stringify(args.answers), updatedAt: now,
      };
      const existing = await db.select().from(schema.opsProfile).limit(1);
      if (existing[0]) {
        await db.update(schema.opsProfile).set(next).where(eq(schema.opsProfile.id, 1));
      } else {
        await db.insert(schema.opsProfile).values(next);
      }
      ctx.invalidateQueries();
      return { opsProfile: { mode: next.mode, tier: next.tier, answers: args.answers, updatedAt: now.getTime() } };
    },
  }),

  clearLearning: defineAction({
    description: "Clears persisted learning progress only (checklist ticks, quiz attempts, wrong-book, diagnoses). Never touches business workspace data.",
    request: z.object({}),
    response: z.object({ cleared: z.number() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // P1-3：四张学习表一批清空（原子批），cleared 用 returning 实际行数。
      const stmts = [
        db.delete(schema.learningChecks).returning({ id: schema.learningChecks.checkId }),
        db.delete(schema.quizAttempts).returning({ id: schema.quizAttempts.quizId }),
        db.delete(schema.learnerProfile),
        db.delete(schema.opsProfile),
      ] as unknown as BatchItem<"sqlite">[];
      const [first, ...rest] = stmts;
      const results = first
        ? await db.batch([first, ...rest]) as unknown as { id: string }[][]
        : [];
      ctx.invalidateQueries();
      return { cleared: (results[0]?.length ?? 0) + (results[1]?.length ?? 0) };
    },
  }),
} satisfies ActionsModule;
