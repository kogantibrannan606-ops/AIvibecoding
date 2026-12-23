import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// 约束口径（第 2 批 P1-4）：marks.item_id / learning_checks.check_id /
// quiz_attempts.quiz_id 均为单列主键，天然唯一（marks 按 item_id 唯一、
// kind 只是属性，不做 (item_id,kind) 复合唯一，与现有语义一致）。
// 子表 project_id 不加外键：SQLite 加 FK 需整表重建且强制执行取决于连接的
// PRAGMA foreign_keys（平台未承诺开启），重建 9 表的风险大于收益；归属由
// requireProject + 第 1 批归属校验 + 原子级联删除保证，唯一约束与索引兜底重复行。
// One row per content item the user has marked (favorite / mastered / in learning list).
export const marks = sqliteTable("marks", {
  itemId: text("item_id").primaryKey(),
  kind: text("kind").notNull(),
  favorite: integer("favorite").notNull().default(0),
  mastered: integer("mastered").notNull().default(0),
  inList: integer("in_list").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// P2 学习产品化：清单/自测打卡持久化（原文清单、阶段清单、融合清单、自测自评）
export const learningChecks = sqliteTable("learning_checks", {
  checkId: text("check_id").primaryKey(),
  stageNo: integer("stage_no").notNull().default(-1),
  done: integer("done").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// P2：测验作答记录——首次对错、尝试次数、错题次数、连对 streak、复习到期 dueAt
export const quizAttempts = sqliteTable("quiz_attempts", {
  quizId: text("quiz_id").primaryKey(),
  stageNo: integer("stage_no").notNull().default(-1),
  attempts: integer("attempts").notNull().default(0),
  wrongCount: integer("wrong_count").notNull().default(0),
  firstCorrect: integer("first_correct"),
  lastCorrect: integer("last_correct").notNull().default(0),
  lastChosen: integer("last_chosen").notNull().default(-1),
  streak: integer("streak").notNull().default(0),
  dueAt: integer("due_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// P0 出海经营：模式诊断结果（与入学诊断分开），单行 id=1
export const opsProfile = sqliteTable("ops_profile", {
  id: integer("id").primaryKey(),
  mode: text("mode").notNull(),
  tier: text("tier").notNull(),
  answersJson: text("answers_json").notNull().default("[]"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// P2：入学诊断画像（零基础 / 会一点 / 产品型 / 工程型），单行 id=1
export const learnerProfile = sqliteTable("learner_profile", {
  id: integer("id").primaryKey(),
  profile: text("profile").notNull(),
  answersJson: text("answers_json").notNull().default("[]"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// P1 经营工作台：用户自己的经营项目数据，与学习数据分表。
// clearLearning 只清学习表，绝不触碰以下 biz_* 表；经营数据另有 clearWorkspace。
const ts = (name: string) => integer(name, { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());
export const bizProjects = sqliteTable("biz_projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  mode: text("mode").notNull().default("mixed"),
  tier: text("tier").notNull().default("lean"),
  positioning: text("positioning").notNull().default(""),
  targetCustomer: text("target_customer").notNull().default(""),
  targetMarket: text("target_market").notNull().default(""),
  productForm: text("product_form").notNull().default(""),
  stage: text("stage").notNull().default("idea"),
  pricingModel: text("pricing_model").notNull().default(""),
  priceAmount: real("price_amount"),
  priceCurrency: text("price_currency").notNull().default("USD"),
  websiteUrl: text("website_url").notNull().default(""),
  paymentRoute: text("payment_route").notNull().default("undecided"),
  monthlyGoal: text("monthly_goal").notNull().default(""),
  monthlyBudgetCap: real("monthly_budget_cap"),
  notes: text("notes").notNull().default(""),
  archived: integer("archived").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});
export const bizCompetitors = sqliteTable("biz_competitors", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  name: text("name").notNull(), url: text("url").notNull().default(""),
  positioning: text("positioning").notNull().default(""),
  targetCustomer: text("target_customer").notNull().default(""),
  pricing: text("pricing").notNull().default(""),
  channels: text("channels").notNull().default(""),
  strengths: text("strengths").notNull().default(""),
  weaknesses: text("weaknesses").notNull().default(""),
  takeaways: text("takeaways").notNull().default(""),
  threat: text("threat").notNull().default("medium"),
  lastChecked: text("last_checked").notNull().default(""),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [index("biz_competitors_project").on(t.projectId)]);
export const bizTools = sqliteTable("biz_tools", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  name: text("name").notNull(), area: text("area").notNull().default(""),
  tier: text("tier").notNull().default("lean"),
  cost: real("cost").notNull().default(0),
  currency: text("currency").notNull().default("USD"),
  cycle: text("cycle").notNull().default("monthly"),
  renewalDate: text("renewal_date").notNull().default(""),
  necessity: text("necessity").notNull().default("common"),
  alternative: text("alternative").notNull().default(""),
  status: text("status").notNull().default("active"),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [index("biz_tools_project").on(t.projectId)]);
export const bizExperiments = sqliteTable("biz_experiments", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  name: text("name").notNull(), channel: text("channel").notNull().default(""),
  hypothesis: text("hypothesis").notNull().default(""),
  audience: text("audience").notNull().default(""),
  link: text("link").notNull().default(""),
  startDate: text("start_date").notNull().default(""),
  endDate: text("end_date").notNull().default(""),
  budget: real("budget").notNull().default(0),
  spend: real("spend").notNull().default(0),
  currency: text("currency").notNull().default("USD"),
  impressions: integer("impressions").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  signups: integer("signups").notNull().default(0),
  paid: integer("paid").notNull().default(0),
  revenue: real("revenue").notNull().default(0),
  status: text("status").notNull().default("planned"),
  conclusion: text("conclusion").notNull().default(""),
  nextStep: text("next_step").notNull().default(""),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [index("biz_experiments_project").on(t.projectId)]);
export const bizContacts = sqliteTable("biz_contacts", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  name: text("name").notNull(), company: text("company").notNull().default(""),
  type: text("type").notNull().default("lead"),
  source: text("source").notNull().default(""),
  country: text("country").notNull().default(""),
  stage: text("stage").notNull().default("new"),
  amount: real("amount"),
  currency: text("currency").notNull().default("USD"),
  nextFollowUp: text("next_follow_up").notNull().default(""),
  lastContact: text("last_contact").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [index("biz_contacts_project").on(t.projectId)]);
export const bizWeekly = sqliteTable("biz_weekly", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  weekStart: text("week_start").notNull(),
  visits: integer("visits").notNull().default(0),
  signups: integer("signups").notNull().default(0),
  paidUsers: integer("paid_users").notNull().default(0),
  revenue: real("revenue").notNull().default(0),
  expenses: real("expenses").notNull().default(0),
  currency: text("currency").notNull().default("USD"),
  tickets: integer("tickets").notNull().default(0),
  posts: integer("posts").notNull().default(0),
  doneText: text("done_text").notNull().default(""),
  problems: text("problems").notNull().default(""),
  nextFocus: text("next_focus").notNull().default(""),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [
  // 0005 迁移已有 UNIQUE(project_id, week_start) 表约束，此处补声明消除漂移；
  // 0007 另建同名唯一索引使 onConflict 目标与 schema 一致。
  uniqueIndex("biz_weekly_project_week").on(t.projectId, t.weekStart),
  index("biz_weekly_project").on(t.projectId),
]);

// P2 模板与自动化：我的模板 / 行动清单 / 月度报告 / 自动化成熟度打卡。
// 与学习数据分表；clearLearning 绝不触碰，clearWorkspace 一并清理。
export const bizTemplates = sqliteTable("biz_templates", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  sourceTemplateId: text("source_template_id").notNull().default(""),
  title: text("title").notNull(), category: text("category").notNull().default(""),
  body: text("body").notNull().default(""),
  favorite: integer("favorite").notNull().default(0),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [index("biz_templates_project").on(t.projectId)]);
export const bizActions = sqliteTable("biz_actions", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  source: text("source").notNull().default("manual"),
  sourceKey: text("source_key").notNull().default(""),
  title: text("title").notNull(),
  priority: text("priority").notNull().default("medium"),
  dueDate: text("due_date").notNull().default(""),
  status: text("status").notNull().default("todo"),
  module: text("module").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [index("biz_actions_project").on(t.projectId)]);
export const bizReports = sqliteTable("biz_reports", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  month: text("month").notNull(),
  doneText: text("done_text").notNull().default(""),
  problems: text("problems").notNull().default(""),
  nextFocus: text("next_focus").notNull().default(""),
  snapshot: text("snapshot").notNull().default(""),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [
  uniqueIndex("biz_reports_project_month").on(t.projectId, t.month),
  index("biz_reports_project").on(t.projectId),
]);
export const bizAutomationChecks = sqliteTable("biz_automation_checks", {
  id: text("id").primaryKey(), projectId: text("project_id").notNull(),
  checkId: text("check_id").notNull(),
  done: integer("done").notNull().default(0),
  createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => [
  uniqueIndex("biz_automation_checks_project_check").on(t.projectId, t.checkId),
  index("biz_automation_checks_project").on(t.projectId),
]);

// 第 2 批 P1-7 请求级幂等：客户端生成 requestId，服务端记录已处理请求及
// 其响应 JSON；同 requestId 重试直接返回上次结果，不重复计数/建项目。
// kind 区分用途（quiz / import），为第 3 批判题改造留兼容（键与响应解耦）。
export const processedRequests = sqliteTable("processed_requests", {
  requestId: text("request_id").primaryKey(),
  kind: text("kind").notNull(),
  responseJson: text("response_json").notNull().default(""),
  createdAt: ts("created_at"),
});
