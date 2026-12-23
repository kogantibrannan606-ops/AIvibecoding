import { defineAction, z, type Ctx } from "@hatch/space-sdk";
import { and, eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as schema from "./schema";

// P1 经营工作台 actions：用户自己的项目/竞品/工具栈/实验/CRM/周复盘。
// 与学习数据分表；clearLearning 不触碰这里，经营数据只由 clearWorkspace 清空。
//
// 第 1 批（数据安全）事务方案：space-sdk 的 ctx.db 提供 batch（原子批），
// 多步写（覆盖导入的删+插、删项目级联、清空、批量添加）全部组装成
// 一批语句一次提交，中途失败整批回滚，不留半成品。批量插入用多值
// insert 分片（每片 50 行，控制单语句变量数），全程只 invalidate 一次。

const S = (max: number) => z.string().trim().max(max).default("");
const NAME = z.string().trim().min(1, "名称不能为空").max(80);
const MONEY = z.number().finite().min(0, "金额不能为负").max(1e12);
const COUNT = z.number().int().min(0, "数量不能为负").max(1e12);
const CURRENCY = z.enum(["USD", "CNY", "EUR", "GBP", "JPY", "HKD", "AUD", "CAD", "SGD"]);
const DATE = z.string().trim().max(10).refine(
  (v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))),
  "日期格式应为 YYYY-MM-DD").default("");
const DATE_REQ = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式应为 YYYY-MM-DD")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "日期不合理");
const URLF = z.string().trim().max(500).refine((v) => {
  if (v === "") return true;
  try { const u = new URL(v); return u.protocol === "http:" || u.protocol === "https:"; }
  catch { return false; }
}, "链接应为 http/https 开头的完整 URL").default("");
const ID = z.string().trim().min(1).max(80);

export const projectIn = z.object({
  id: ID.optional(), name: NAME,
  mode: z.enum(["saas", "digital", "ecommerce", "b2b", "service", "mixed"]).default("mixed"),
  tier: z.enum(["lean", "pro", "auto"]).default("lean"),
  positioning: S(300), targetCustomer: S(200), targetMarket: S(200), productForm: S(100),
  stage: z.enum(["idea", "validating", "mvp", "launched", "growing", "paused"]).default("idea"),
  pricingModel: S(100), priceAmount: MONEY.nullable().default(null), priceCurrency: CURRENCY.default("USD"),
  websiteUrl: URLF,
  paymentRoute: z.enum(["gateway", "mor", "platform", "undecided"]).default("undecided"),
  monthlyGoal: S(300), monthlyBudgetCap: MONEY.nullable().default(null),
  notes: S(2000), archived: z.boolean().default(false),
});
export const competitorIn = z.object({
  id: ID.optional(), projectId: ID, name: NAME, url: URLF,
  positioning: S(300), targetCustomer: S(200), pricing: S(200), channels: S(300),
  strengths: S(500), weaknesses: S(500), takeaways: S(500),
  threat: z.enum(["high", "medium", "low"]).default("medium"), lastChecked: DATE,
});
export const toolIn = z.object({
  id: ID.optional(), projectId: ID, name: NAME, area: S(60),
  tier: z.enum(["lean", "pro", "auto"]).default("lean"),
  cost: MONEY.default(0), currency: CURRENCY.default("USD"),
  cycle: z.enum(["monthly", "yearly", "oneoff", "free"]).default("monthly"),
  renewalDate: DATE,
  necessity: z.enum(["essential", "common", "advanced", "optional"]).default("common"),
  alternative: S(200),
  status: z.enum(["active", "trial", "stopped"]).default("active"),
});
const experimentBase = z.object({
  id: ID.optional(), projectId: ID, name: NAME, channel: S(80),
  hypothesis: S(500), audience: S(200), link: URLF,
  startDate: DATE, endDate: DATE,
  budget: MONEY.default(0), spend: MONEY.default(0), currency: CURRENCY.default("USD"),
  impressions: COUNT.default(0), clicks: COUNT.default(0),
  signups: COUNT.default(0), paid: COUNT.default(0), revenue: MONEY.default(0),
  status: z.enum(["planned", "running", "done", "stopped"]).default("planned"),
  conclusion: S(1000), nextStep: S(500),
});
export const experimentIn = experimentBase.refine(
  (v) => !v.startDate || !v.endDate || v.endDate >= v.startDate,
  { message: "结束日期不能早于开始日期", path: ["endDate"] });
export const contactIn = z.object({
  id: ID.optional(), projectId: ID, name: NAME, company: S(120),
  type: z.enum(["lead", "trial", "customer", "partner"]).default("lead"),
  source: S(80), country: S(60),
  stage: z.enum(["new", "contacted", "demo", "negotiating", "won", "lost"]).default("new"),
  amount: MONEY.nullable().default(null), currency: CURRENCY.default("USD"),
  nextFollowUp: DATE, lastContact: DATE, notes: S(1000),
});
export const weeklyIn = z.object({
  id: ID.optional(), projectId: ID, weekStart: DATE_REQ,
  visits: COUNT.default(0), signups: COUNT.default(0), paidUsers: COUNT.default(0),
  revenue: MONEY.default(0), expenses: MONEY.default(0), currency: CURRENCY.default("USD"),
  tickets: COUNT.default(0), posts: COUNT.default(0),
  doneText: S(1000), problems: S(1000), nextFocus: S(500),
});

// P2 模板与自动化
export const bizTemplateIn = z.object({
  id: ID.optional(), projectId: ID,
  sourceTemplateId: S(80), title: z.string().trim().min(1, "模板名不能为空").max(120),
  category: S(40), body: S(20000), favorite: z.boolean().default(false),
});
export const bizActionIn = z.object({
  id: ID.optional(), projectId: ID,
  source: z.enum(["manual", "crm", "renewal", "experiment", "weekly",
    "automation", "plan90", "budget", "competitor"]).default("manual"),
  sourceKey: S(160),
  title: z.string().trim().min(1, "行动标题不能为空").max(200),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  dueDate: DATE,
  status: z.enum(["todo", "doing", "done"]).default("todo"),
  module: S(40), notes: S(1000),
});
export const bizReportIn = z.object({
  id: ID.optional(), projectId: ID,
  month: z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "月份格式应为 YYYY-MM"),
  doneText: S(3000), problems: S(3000), nextFocus: S(3000), snapshot: S(60000),
});
export const automationCheckIn = z.object({
  projectId: ID, checkId: z.string().trim().min(1).max(80), done: z.boolean(),
});

const stamps = { createdAt: z.number(), updatedAt: z.number() };
const projectOut = projectIn.extend({ id: ID, ...stamps });
const competitorOut = competitorIn.extend({ id: ID, ...stamps });
const toolOut = toolIn.extend({ id: ID, ...stamps });
const experimentOut = experimentBase.extend({ id: ID, ...stamps });
const contactOut = contactIn.extend({ id: ID, ...stamps });
const weeklyOut = weeklyIn.extend({ id: ID, ...stamps });
const bizTemplateOut = bizTemplateIn.extend({ id: ID, ...stamps });
const bizActionOut = bizActionIn.extend({ id: ID, ...stamps });
const bizReportOut = bizReportIn.extend({ id: ID, ...stamps });
const automationCheckOut = automationCheckIn.extend({ id: ID, ...stamps });

type Row = Record<string, unknown> & { createdAt: Date; updatedAt: Date };
const out = (r: Row) => ({ ...r, createdAt: r.createdAt.getTime(), updatedAt: r.updatedAt.getTime() });
const newId = () => crypto.randomUUID();

async function requireProject(ctx: Ctx, projectId: string) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select({ id: schema.bizProjects.id }).from(schema.bizProjects)
    .where(eq(schema.bizProjects.id, projectId)).limit(1);
  if (!rows[0]) throw new Error("项目不存在或已被删除，请刷新后重试");
  return db;
}

type Stmt = BatchItem<"sqlite">;

// 原子批：整批语句一次提交，任一失败全部回滚。
async function runBatch(ctx: Ctx, stmts: Stmt[]): Promise<unknown[]> {
  const [first, ...rest] = stmts;
  if (!first) return [];
  return ctx.db<typeof schema>().batch([first, ...rest]) as Promise<unknown[]>;
}

// 多值 insert 分片语句（每片 50 行），供批量添加/导入组装原子批。
function insertStmts(ctx: Ctx, table: never, rows: Record<string, unknown>[]): Stmt[] {
  const db = ctx.db<typeof schema>();
  const t = table as typeof schema.bizProjects;
  const stmts: Stmt[] = [];
  for (let i = 0; i < rows.length; i += 50) {
    stmts.push(db.insert(t).values(rows.slice(i, i + 50) as never) as unknown as Stmt);
  }
  return stmts;
}

// 子表 upsert（P1-2 归属校验 + 第 2 批 P1-7 幂等 + P1-4 竞态）：
// - 带 id 且记录已存在：必须属于 values.projectId，否则拒绝（防跨项目搬移/覆盖）；
// - 带 id 且记录不存在：按客户端生成的 id 新建，重试同 id 走同项目更新，不重复建；
// - 新建用 onConflictDoNothing+returning：并行同 id 插入只有一个成功，
//   落败者回读并做归属校验后更新，不抛主键冲突、不产生重复行；
// - 不带 id：服务端生成 id 新建（旧客户端兼容）。
async function upsertChild(ctx: Ctx, table: never, values: Record<string, unknown>) {
  const db = ctx.db<typeof schema>();
  const now = new Date();
  const t = table as typeof schema.bizCompetitors;
  const projectId = values.projectId as string;
  const givenId = typeof values.id === "string" && values.id ? values.id : null;
  if (givenId) {
    const rows = await db.select().from(t).where(eq(t.id, givenId)).limit(1);
    const existing = rows[0];
    if (existing) {
      if (existing.projectId !== projectId) {
        throw new Error("这条记录属于其他项目，不能跨项目保存，请刷新后重试");
      }
      const row = { ...values, id: givenId, updatedAt: now, createdAt: existing.createdAt };
      await db.update(t).set(row as never).where(eq(t.id, givenId));
      ctx.invalidateQueries();
      return row;
    }
  }
  const id = givenId ?? newId();
  const row = { ...values, id, updatedAt: now, createdAt: now };
  const inserted = await db.insert(t).values(row as never)
    .onConflictDoNothing().returning({ id: t.id });
  if (inserted.length === 0) {
    // 并行请求已用同 id 建好：回读校验归属后按更新处理（幂等重试语义）。
    const rows = await db.select().from(t).where(eq(t.id, id)).limit(1);
    const existing = rows[0];
    if (!existing) throw new Error("保存冲突，请刷新后重试");
    if (existing.projectId !== projectId) {
      throw new Error("这条记录属于其他项目，不能跨项目保存，请刷新后重试");
    }
    const next = { ...row, createdAt: existing.createdAt };
    await db.update(t).set(next as never).where(eq(t.id, id));
    ctx.invalidateQueries();
    return next;
  }
  ctx.invalidateQueries();
  return row;
}

// 项目保存（第 2 批 P1-7 幂等，调整第 1 批语义）：
// 客户端新建时生成 id 并声明 intent="create" 随 create 传入——
// - id 不存在：按客户端 id 新建（重试同 id 不重复建）；
// - id 已存在且内容与已存一致：视为同一次创建的重试，返回已有项目；
// - id 已存在但内容不同：报错（防拿已删/他人 id 复活覆盖，也防误传串写）；
// intent="update" 或未声明（旧客户端/归档切换）：带 id 必须已存在才更新，
// 不存在报错（保留第 1 批防复活）；不带 id 服务端生成 id 新建。
const PROJECT_FIELDS = [
  "name", "mode", "tier", "positioning", "targetCustomer", "targetMarket",
  "productForm", "stage", "pricingModel", "priceAmount", "priceCurrency",
  "websiteUrl", "paymentRoute", "monthlyGoal", "monthlyBudgetCap", "notes",
  "archived",
] as const;
async function saveProjectRow(
  ctx: Ctx, values: Record<string, unknown>, intent?: "create" | "update",
) {
  const db = ctx.db<typeof schema>();
  const now = new Date();
  const givenId = typeof values.id === "string" && values.id ? values.id : null;
  if (givenId) {
    const rows = await db.select().from(schema.bizProjects)
      .where(eq(schema.bizProjects.id, givenId)).limit(1);
    const existing = rows[0] as Record<string, unknown> | undefined;
    if (existing) {
      if (intent === "create") {
        const identical = PROJECT_FIELDS.every((f) => existing[f] === values[f]);
        if (!identical) {
          throw new Error("该项目 id 已存在且内容不同，可能是重复提交或 id 冲突，请刷新后重试");
        }
        return { ...existing };
      }
      const row = { ...values, id: givenId, updatedAt: now,
        createdAt: existing.createdAt as Date };
      await db.update(schema.bizProjects).set(row as never)
        .where(eq(schema.bizProjects.id, givenId));
      ctx.invalidateQueries();
      return row;
    }
    if (intent !== "create") {
      throw new Error("项目不存在或已被删除，请刷新后重试");
    }
  }
  const row = { ...values, id: givenId ?? newId(), updatedAt: now, createdAt: now };
  const inserted = await db.insert(schema.bizProjects).values(row as never)
    .onConflictDoNothing().returning({ id: schema.bizProjects.id });
  if (inserted.length === 0 && givenId) {
    // 并行同 id 创建已成功：按 create 重试语义回读比对。
    return saveProjectRow(ctx, values, "create");
  }
  ctx.invalidateQueries();
  return row;
}

// 自然键子表 upsert（周复盘 weekStart / 月报 month）：
// - 带 id 且记录已存在：归属项目与自然键都必须与入参一致，否则报错（P1-2）；
// - 否则走唯一索引 onConflictDoUpdate（P1-4）：同项目同自然键已有记录时
//   原子更新那条并返回其 id，并行保存不产生重复行；都没有则新建。
async function saveNatural(
  ctx: Ctx, table: never, values: Record<string, unknown>,
  keyField: "weekStart" | "month", label: string,
  conflictTarget: never[],
) {
  const db = ctx.db<typeof schema>();
  const now = new Date();
  const t = table as typeof schema.bizWeekly;
  const projectId = values.projectId as string;
  const keyValue = values[keyField] as string;
  const givenId = typeof values.id === "string" && values.id ? values.id : null;
  if (givenId) {
    const rows = await db.select().from(t).where(eq(t.id, givenId)).limit(1);
    const byId = rows[0] as ({ projectId: string } & Record<string, unknown>) | undefined;
    if (byId) {
      if (byId.projectId !== projectId) {
        throw new Error("这条记录属于其他项目，不能跨项目保存，请刷新后重试");
      }
      if (byId[keyField] !== keyValue) {
        throw new Error(`${label}与记录不一致（记录为 ${String(byId[keyField])}，提交为 ${keyValue}），请刷新后重试`);
      }
      const row = { ...values, id: givenId, updatedAt: now,
        createdAt: byId.createdAt as Date };
      await db.update(t).set(row as never).where(eq(t.id, givenId));
      ctx.invalidateQueries();
      return row;
    }
  }
  const { id: _omit, ...fields } = values;
  const inserted = await db.insert(t)
    .values({ ...values, id: givenId ?? newId(), createdAt: now, updatedAt: now } as never)
    .onConflictDoUpdate({ target: conflictTarget as never,
      set: { ...fields, updatedAt: now } as never })
    .returning();
  const row = inserted[0] as Record<string, unknown> | undefined;
  if (!row) throw new Error("保存冲突，请刷新后重试");
  ctx.invalidateQueries();
  return row;
}

// 子表删除（P1-2）：必须带 projectId 且与记录归属一致，防误删/串删。
async function removeChild(ctx: Ctx, table: never, id: string, projectId: string) {
  const db = ctx.db<typeof schema>();
  const t = table as typeof schema.bizCompetitors;
  const rows = await db.select({ id: t.id, projectId: t.projectId }).from(t)
    .where(eq(t.id, id)).limit(1);
  const existing = rows[0];
  if (!existing) throw new Error("记录不存在或已被删除，请刷新后重试");
  if (existing.projectId !== projectId) {
    throw new Error("这条记录属于其他项目，不能跨项目删除，请刷新后重试");
  }
  await db.delete(t).where(and(eq(t.id, id), eq(t.projectId, projectId)));
  ctx.invalidateQueries();
  return { deleted: id };
}

const childSave = (
  table: never,
  input: typeof competitorIn | typeof toolIn | typeof experimentIn | typeof contactIn
    | typeof bizTemplateIn | typeof bizActionIn,
  response: z.ZodTypeAny, label: string,
) => defineAction({
  description: `Creates or updates one ${label} record in the user's business workspace project.`,
  request: input,
  response: z.object({ row: response }),
  async handler(ctx, args) {
    await requireProject(ctx, args.projectId);
    const row = await upsertChild(ctx, table, { ...args });
    return { row: out(row as Row) };
  },
});
const childDelete = (table: never, label: string) => defineAction({
  description: `Deletes one ${label} record from the user's business workspace project (projectId must match the record's project).`,
  request: z.object({ id: ID, projectId: ID }),
  response: z.object({ deleted: z.string() }),
  async handler(ctx, args) { return removeChild(ctx, table, args.id, args.projectId); },
});

export const workspaceActions = {
  getWorkspace: defineAction({
    description: "Returns all of the user's business workspace data: projects, competitors, tool stack, experiments, CRM, weekly reviews, saved templates, action list, monthly reports and automation maturity checks.",
    request: z.object({}),
    response: z.object({
      projects: z.array(projectOut), competitors: z.array(competitorOut),
      tools: z.array(toolOut), experiments: z.array(experimentOut),
      contacts: z.array(contactOut), weekly: z.array(weeklyOut),
      bizTemplates: z.array(bizTemplateOut), bizActions: z.array(bizActionOut),
      bizReports: z.array(bizReportOut), automationChecks: z.array(automationCheckOut),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [projects, competitors, tools, experiments, contacts, weekly,
        bizTemplates, bizActions, bizReports, automationChecks] = await Promise.all([
        db.select().from(schema.bizProjects), db.select().from(schema.bizCompetitors),
        db.select().from(schema.bizTools), db.select().from(schema.bizExperiments),
        db.select().from(schema.bizContacts), db.select().from(schema.bizWeekly),
        db.select().from(schema.bizTemplates), db.select().from(schema.bizActions),
        db.select().from(schema.bizReports), db.select().from(schema.bizAutomationChecks),
      ]);
      return {
        projects: projects.map((r) => out({ ...r, archived: r.archived === 1 } as unknown as Row)),
        competitors: competitors.map((r) => out(r as Row)),
        tools: tools.map((r) => out(r as Row)),
        experiments: experiments.map((r) => out(r as Row)),
        contacts: contacts.map((r) => out(r as Row)),
        weekly: weekly.map((r) => out(r as Row)),
        bizTemplates: bizTemplates.map((r) => out({ ...r, favorite: r.favorite === 1 } as unknown as Row)),
        bizActions: bizActions.map((r) => out(r as Row)),
        bizReports: bizReports.map((r) => out(r as Row)),
        automationChecks: automationChecks.map((r) => out({ ...r, done: r.done === 1 } as unknown as Row)),
      } as never;
    },
  }),

  saveProject: defineAction({
    description: "Creates or updates a business project (mode, positioning, market, stage, pricing, payment route, monthly goal, budget cap, archive flag).",
    request: projectIn.extend({
      // P1-7：create=客户端生成 id 新建（同 id 同内容重试返回已有）；
      // update/未声明=带 id 必须已存在。见 saveProjectRow。
      intent: z.enum(["create", "update"]).optional(),
    }),
    response: z.object({ row: projectOut }),
    async handler(ctx, args) {
      const { intent, ...fields } = args;
      const row = await saveProjectRow(ctx,
        { ...fields, archived: args.archived ? 1 : 0 }, intent);
      return { row: out({ ...(row as unknown as Record<string, unknown>), archived: args.archived } as unknown as Row) as never };
    },
  }),

  deleteProject: defineAction({
    description: "Atomically deletes a business project together with all its competitors, tools, experiments, contacts, weekly reviews, templates, actions, reports and automation checks.",
    request: z.object({ id: ID }),
    response: z.object({ deleted: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select({ id: schema.bizProjects.id }).from(schema.bizProjects)
        .where(eq(schema.bizProjects.id, args.id)).limit(1);
      if (!existing[0]) throw new Error("项目不存在或已被删除，请刷新后重试");
      // P1-3：10 条 delete 一批提交，中途失败整批回滚，不留半删项目。
      await runBatch(ctx, [
        db.delete(schema.bizCompetitors).where(eq(schema.bizCompetitors.projectId, args.id)),
        db.delete(schema.bizTools).where(eq(schema.bizTools.projectId, args.id)),
        db.delete(schema.bizExperiments).where(eq(schema.bizExperiments.projectId, args.id)),
        db.delete(schema.bizContacts).where(eq(schema.bizContacts.projectId, args.id)),
        db.delete(schema.bizWeekly).where(eq(schema.bizWeekly.projectId, args.id)),
        db.delete(schema.bizTemplates).where(eq(schema.bizTemplates.projectId, args.id)),
        db.delete(schema.bizActions).where(eq(schema.bizActions.projectId, args.id)),
        db.delete(schema.bizReports).where(eq(schema.bizReports.projectId, args.id)),
        db.delete(schema.bizAutomationChecks).where(eq(schema.bizAutomationChecks.projectId, args.id)),
        db.delete(schema.bizProjects).where(eq(schema.bizProjects.id, args.id)),
      ] as unknown as Stmt[]);
      ctx.invalidateQueries();
      return { deleted: args.id };
    },
  }),

  saveCompetitor: childSave(schema.bizCompetitors as never, competitorIn, competitorOut, "competitor"),
  deleteCompetitor: childDelete(schema.bizCompetitors as never, "competitor"),
  saveTool: childSave(schema.bizTools as never, toolIn, toolOut, "tool stack"),
  deleteTool: childDelete(schema.bizTools as never, "tool stack"),
  saveExperiment: childSave(schema.bizExperiments as never, experimentIn, experimentOut, "acquisition experiment"),
  deleteExperiment: childDelete(schema.bizExperiments as never, "acquisition experiment"),
  saveContact: childSave(schema.bizContacts as never, contactIn, contactOut, "CRM contact"),
  deleteContact: childDelete(schema.bizContacts as never, "CRM contact"),

  saveWeekly: defineAction({
    description: "Creates or updates the weekly operations review for a project; the same project and week is overwritten instead of duplicated.",
    request: weeklyIn,
    response: z.object({ row: weeklyOut }),
    async handler(ctx, args) {
      await requireProject(ctx, args.projectId);
      const row = await saveNatural(ctx, schema.bizWeekly as never,
        { ...args }, "weekStart", "周复盘周起始日",
        [schema.bizWeekly.projectId, schema.bizWeekly.weekStart] as never[]);
      return { row: out(row as Row) as never };
    },
  }),
  deleteWeekly: childDelete(schema.bizWeekly as never, "weekly review"),

  // P2 我的模板（收藏常用、编辑、重命名、关联项目）
  saveBizTemplate: defineAction({
    description: "Creates or updates one of the user's saved business templates (filled from the template library or written from scratch), linked to a project.",
    request: bizTemplateIn,
    response: z.object({ row: bizTemplateOut }),
    async handler(ctx, args) {
      await requireProject(ctx, args.projectId);
      const row = await upsertChild(ctx, schema.bizTemplates as never,
        { ...args, favorite: args.favorite ? 1 : 0 });
      return { row: out({ ...row, favorite: args.favorite }) as never };
    },
  }),
  deleteBizTemplate: childDelete(schema.bizTemplates as never, "saved template"),

  // P2 行动清单
  saveBizAction: defineAction({
    description: "Creates or updates one action item in the user's business action list.",
    request: bizActionIn,
    response: z.object({ row: bizActionOut }),
    async handler(ctx, args) {
      await requireProject(ctx, args.projectId);
      const row = await upsertChild(ctx, schema.bizActions as never, { ...args });
      return { row: out(row as Row) as never };
    },
  }),
  deleteBizAction: childDelete(schema.bizActions as never, "action item"),

  addBizActions: defineAction({
    description: "Bulk-generates action items from workspace signals (overdue CRM, renewals, experiments without conclusions, missing weekly review, automation gaps, next 90-day task), skipping unfinished duplicates with the same source key or title.",
    request: z.object({
      projectId: ID,
      actions: z.array(bizActionIn.omit({ id: true, projectId: true })).max(60),
    }),
    response: z.object({ added: z.number(), skipped: z.number() }),
    async handler(ctx, args) {
      const db = await requireProject(ctx, args.projectId);
      const existing = await db.select().from(schema.bizActions)
        .where(eq(schema.bizActions.projectId, args.projectId));
      const open = existing.filter((a) => a.status !== "done");
      const keys = new Set(open.map((a) => a.sourceKey).filter(Boolean));
      const titles = new Set(open.map((a) => a.title.trim().toLowerCase()));
      const now = new Date();
      const rows: Record<string, unknown>[] = [];
      let skipped = 0;
      for (const a of args.actions) {
        const key = a.sourceKey.trim();
        if ((key && keys.has(key)) || titles.has(a.title.trim().toLowerCase())) {
          skipped += 1; continue;
        }
        if (key) keys.add(key);
        titles.add(a.title.trim().toLowerCase());
        rows.push({ ...a, id: newId(), projectId: args.projectId,
          createdAt: now, updatedAt: now });
      }
      // P1-3：整批多值 insert 一次提交，不再逐条 upsert。
      await runBatch(ctx, insertStmts(ctx, schema.bizActions as never, rows));
      ctx.invalidateQueries();
      return { added: rows.length, skipped };
    },
  }),

  // P2 月度经营报告（按项目+月份唯一，重新生成覆盖快照并保留编辑文本由客户端合并）
  saveBizReport: defineAction({
    description: "Saves the monthly business report snapshot for a project and month (unique per project+month), including the user's edited done/problems/next-focus text.",
    request: bizReportIn,
    response: z.object({ row: bizReportOut }),
    async handler(ctx, args) {
      await requireProject(ctx, args.projectId);
      const row = await saveNatural(ctx, schema.bizReports as never,
        { ...args }, "month", "月报月份",
        [schema.bizReports.projectId, schema.bizReports.month] as never[]);
      return { row: out(row as Row) as never };
    },
  }),
  deleteBizReport: childDelete(schema.bizReports as never, "monthly report"),

  // P2 自动化成熟度打卡（按项目，与学习清单完全分开）
  setAutomationCheck: defineAction({
    description: "Persists one automation maturity checklist tick for a project, separate from learning checklists.",
    request: automationCheckIn,
    response: z.object({ row: automationCheckOut }),
    async handler(ctx, args) {
      const db = await requireProject(ctx, args.projectId);
      // P1-4：唯一索引 (project_id, check_id) onConflict 原子更新，
      // 并行打卡不产生重复行（不再先查 dup 再 upsert）。
      const now = new Date();
      const rows = await db.insert(schema.bizAutomationChecks).values({
        id: newId(), projectId: args.projectId, checkId: args.checkId,
        done: args.done ? 1 : 0, createdAt: now, updatedAt: now,
      }).onConflictDoUpdate({
        target: [schema.bizAutomationChecks.projectId, schema.bizAutomationChecks.checkId],
        set: { done: args.done ? 1 : 0, updatedAt: now },
      }).returning();
      const row = rows[0];
      if (!row) throw new Error("保存冲突，请刷新后重试");
      ctx.invalidateQueries();
      return { row: out({ ...row, done: args.done }) as never };
    },
  }),

  addWorkspaceTools: defineAction({
    description: "Bulk-adds tool stack entries to a project (e.g. importing a recommended tool tier), skipping names already present.",
    request: z.object({ projectId: ID, tools: z.array(toolIn.omit({ projectId: true })).max(60) }),
    response: z.object({ added: z.number(), skipped: z.number() }),
    async handler(ctx, args) {
      const db = await requireProject(ctx, args.projectId);
      const existing = await db.select().from(schema.bizTools)
        .where(eq(schema.bizTools.projectId, args.projectId));
      const names = new Set(existing.map((t) => t.name.toLowerCase()));
      const now = new Date();
      const rows: Record<string, unknown>[] = [];
      let skipped = 0;
      for (const t of args.tools) {
        if (names.has(t.name.toLowerCase())) { skipped += 1; continue; }
        names.add(t.name.toLowerCase());
        rows.push({ ...t, id: newId(), projectId: args.projectId,
          createdAt: now, updatedAt: now });
      }
      // P1-3：整批多值 insert 一次提交。注意入参 tools 可能带 id，一律换新 id
      // （批量带入是新建语义，不覆盖已有工具）。
      await runBatch(ctx, insertStmts(ctx, schema.bizTools as never, rows));
      ctx.invalidateQueries();
      return { added: rows.length, skipped };
    },
  }),

  importWorkspace: defineAction({
    description: "Atomically imports a previously exported workspace JSON payload as a new project, or overwrites an existing project's data after user confirmation; the whole delete+insert commits as one batch so a failure leaves the original data intact.",
    request: z.object({
      mode: z.enum(["new", "overwrite"]),
      targetProjectId: ID.optional(),
      // P1-7：new 模式幂等键（客户端生成，同一次导入重试复用同一键，
      // 不重复建项目）；overwrite 重试本身幂等，不使用此键。
      requestId: ID.optional(),
      data: z.object({
        version: z.string().max(40),
        project: projectIn.omit({ id: true }),
        competitors: z.array(competitorIn.omit({ id: true, projectId: true })).max(500).default([]),
        tools: z.array(toolIn.omit({ id: true, projectId: true })).max(500).default([]),
        experiments: z.array(experimentBase.omit({ id: true, projectId: true })).max(500).default([]),
        contacts: z.array(contactIn.omit({ id: true, projectId: true })).max(1000).default([]),
        weekly: z.array(weeklyIn.omit({ id: true, projectId: true })).max(500).default([]),
        // P2 v2 新增；v1 文件没有这些字段，默认空数组向后兼容
        bizTemplates: z.array(bizTemplateIn.omit({ id: true, projectId: true })).max(500).default([]),
        bizActions: z.array(bizActionIn.omit({ id: true, projectId: true })).max(1000).default([]),
        bizReports: z.array(bizReportIn.omit({ id: true, projectId: true })).max(240).default([]),
        automationChecks: z.array(automationCheckIn.omit({ projectId: true })).max(200).default([]),
      }),
    }),
    response: z.object({ projectId: z.string(), counts: z.record(z.string(), z.number()) }),
    async handler(ctx, args) {
      if (!/^biz-workspace\/[12](\b|$)/.test(args.data.version)) {
        throw new Error(`不支持的导出格式版本：${args.data.version || "（空）"}，需要 biz-workspace/1 或 biz-workspace/2`);
      }
      const d = args.data;
      // P0-1：总条数上限与各数组 max 合计（4940）相容，超限在任何写入前拒绝；
      // 实际写入是分片多值 insert 的原子批，最坏情况也是一次提交，不逐条往返。
      const total = d.competitors.length + d.tools.length + d.experiments.length
        + d.contacts.length + d.weekly.length + d.bizTemplates.length
        + d.bizActions.length + d.bizReports.length + d.automationChecks.length;
      if (total > 4940) {
        throw new Error(`导入条数过多（${total} 条，上限 4940 条），请检查导出文件后重试`);
      }
      const db = ctx.db<typeof schema>();
      const now = new Date();
      const idemKey = args.mode === "new" ? args.requestId : undefined;
      if (idemKey) {
        const seen = await db.select().from(schema.processedRequests)
          .where(eq(schema.processedRequests.requestId, idemKey)).limit(1);
        if (seen[0]?.kind === "import" && seen[0].responseJson) {
          return JSON.parse(seen[0].responseJson) as
            { projectId: string; counts: Record<string, number> };
        }
      }
      let projectId: string;
      const stmts: Stmt[] = [];
      if (args.mode === "overwrite") {
        if (!args.targetProjectId) throw new Error("覆盖导入需要选择目标项目");
        await requireProject(ctx, args.targetProjectId);
        projectId = args.targetProjectId;
        // 删旧 + 更新项目 + 插新全部进同一原子批：中途失败整批回滚，
        // 原数据原样保留（P0-1），不再先删光再逐条插入。
        stmts.push(
          db.delete(schema.bizCompetitors).where(eq(schema.bizCompetitors.projectId, projectId)),
          db.delete(schema.bizTools).where(eq(schema.bizTools.projectId, projectId)),
          db.delete(schema.bizExperiments).where(eq(schema.bizExperiments.projectId, projectId)),
          db.delete(schema.bizContacts).where(eq(schema.bizContacts.projectId, projectId)),
          db.delete(schema.bizWeekly).where(eq(schema.bizWeekly.projectId, projectId)),
          db.delete(schema.bizTemplates).where(eq(schema.bizTemplates.projectId, projectId)),
          db.delete(schema.bizActions).where(eq(schema.bizActions.projectId, projectId)),
          db.delete(schema.bizReports).where(eq(schema.bizReports.projectId, projectId)),
          db.delete(schema.bizAutomationChecks).where(eq(schema.bizAutomationChecks.projectId, projectId)),
          db.update(schema.bizProjects)
            .set({ ...d.project, archived: d.project.archived ? 1 : 0, updatedAt: now } as never)
            .where(eq(schema.bizProjects.id, projectId)),
        );
      } else {
        projectId = newId();
        stmts.push(db.insert(schema.bizProjects).values({
          ...d.project, id: projectId, archived: d.project.archived ? 1 : 0,
          createdAt: now, updatedAt: now,
        } as never));
      }
      const mk = <T extends object>(rows: T[], extra?: (r: T) => Record<string, unknown>) =>
        rows.map((r) => ({ ...r, ...(extra ? extra(r) : {}),
          id: newId(), projectId, createdAt: now, updatedAt: now }));
      const dedupe = <T,>(rows: T[], key: (r: T) => string): T[] => {
        const seen = new Set<string>();
        return rows.filter((r) => {
          const k = key(r);
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      };
      const weekly = dedupe(d.weekly, (w) => w.weekStart);
      const reports = dedupe(d.bizReports, (r) => r.month);
      const checks = dedupe(d.automationChecks, (c) => c.checkId);
      stmts.push(
        ...insertStmts(ctx, schema.bizCompetitors as never, mk(d.competitors)),
        ...insertStmts(ctx, schema.bizTools as never, mk(d.tools)),
        ...insertStmts(ctx, schema.bizExperiments as never, mk(d.experiments)),
        ...insertStmts(ctx, schema.bizContacts as never, mk(d.contacts)),
        ...insertStmts(ctx, schema.bizWeekly as never, mk(weekly)),
        ...insertStmts(ctx, schema.bizTemplates as never,
          mk(d.bizTemplates, (t) => ({ favorite: t.favorite ? 1 : 0 }))),
        ...insertStmts(ctx, schema.bizActions as never, mk(d.bizActions)),
        ...insertStmts(ctx, schema.bizReports as never, mk(reports)),
        ...insertStmts(ctx, schema.bizAutomationChecks as never,
          mk(checks, (c) => ({ done: c.done ? 1 : 0 }))),
      );
      const result = { projectId, counts: {
        competitors: d.competitors.length, tools: d.tools.length,
        experiments: d.experiments.length, contacts: d.contacts.length,
        weekly: weekly.length, bizTemplates: d.bizTemplates.length,
        bizActions: d.bizActions.length, bizReports: reports.length,
        automationChecks: checks.length,
      } };
      if (idemKey) {
        // 幂等记录与导入同批提交：并行同键重试只有一个批成功，
        // 落败批整体回滚（不留重复项目），随后返回已存结果。
        stmts.push(db.insert(schema.processedRequests).values({
          requestId: idemKey, kind: "import",
          responseJson: JSON.stringify(result), createdAt: now,
        }) as unknown as Stmt);
      }
      try {
        await runBatch(ctx, stmts);
      } catch (e) {
        if (idemKey) {
          const seen = await db.select().from(schema.processedRequests)
            .where(eq(schema.processedRequests.requestId, idemKey)).limit(1);
          if (seen[0]?.kind === "import" && seen[0].responseJson) {
            return JSON.parse(seen[0].responseJson) as typeof result;
          }
        }
        throw e;
      }
      ctx.invalidateQueries();
      return result;
    },
  }),

  clearWorkspace: defineAction({
    description: "Clears all business workspace data (all projects and their records). Does not touch learning progress.",
    request: z.object({}),
    response: z.object({ cleared: z.number() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // P1-3：10 张表一批清空；cleared 用 delete returning 的实际删除行数。
      const results = await runBatch(ctx, [
        db.delete(schema.bizCompetitors),
        db.delete(schema.bizTools),
        db.delete(schema.bizExperiments),
        db.delete(schema.bizContacts),
        db.delete(schema.bizWeekly),
        db.delete(schema.bizTemplates),
        db.delete(schema.bizActions),
        db.delete(schema.bizReports),
        db.delete(schema.bizAutomationChecks),
        db.delete(schema.bizProjects).returning({ id: schema.bizProjects.id }),
      ] as unknown as Stmt[]);
      const deletedProjects = results[results.length - 1] as { id: string }[] | undefined;
      ctx.invalidateQueries();
      return { cleared: deletedProjects?.length ?? 0 };
    },
  }),
};
