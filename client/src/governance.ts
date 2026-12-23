// P0 治理层（2026-12-20）：四层时效台账、双口径合并（唯一主条目 + 时代注脚）、
// 项目螺旋（先验证再开发关口 + 每阶段 AI 任务卡与最小门禁）。
// 只做治理与重排：不新增条目、不改条目 id，收藏 / 清单 / 已掌握不受影响。
import type { Item } from "./data";

export const GOVERNANCE_DATE = "2026-12-20";

// ---------- 1. 四层时效台账 ----------
export type FreshLayer = "常青" | "演进" | "易变" | "产品";

export interface LayerInfo {
  cycleMonths: number;
  cycleLabel: string;
  scope: string;
  rule: string;
}

export const LAYER_INFO: Record<FreshLayer, LayerInfo> = {
  "常青": {
    cycleMonths: 24, cycleLabel: "2 年复核",
    scope: "原理、概念、方法论：HTTP、Git 模型、规格与验证、数据建模思想",
    rule: "结论可长期引用；复核时只查表述是否仍准确，不追新名词。",
  },
  "演进": {
    cycleMonths: 6, cycleLabel: "半年复核",
    scope: "框架与工程实践：前端/后端做法、Agent 工程、部署与可观测、命令口径",
    rule: "做法会随版本演进；照做前核对所用版本，旧口径加时代注脚指向现行做法。",
  },
  "易变": {
    cycleMonths: 1, cycleLabel: "月度复核",
    scope: "工具、模型、价格、额度、平台规则、国内可用性",
    rule: "只给选型方法与官方入口提示，不写死结论；价格/额度/规则一律以官网当日页面为准，过期自动降权。",
  },
  "产品": {
    cycleMonths: 3, cycleLabel: "季度复核样本",
    scope: "选题、定价、获客、场景方案与案例打法",
    rule: "标注日期与样本偏差：打法来自特定时间与样本，不承诺收入，套用前用自己的小样本验证。",
  },
};

const VOLATILE_RE = /模型选型|价格|额度|计费|平台规则|备案|收款路径|支付工具|免费额度|订阅套餐/;
const PRODUCT_CAT_RE = /产品、商业|产品形态/;
const EVOLVING_CAT_RE = /前端与产品界面|后端、API|AI 应用开发|提示、上下文|工程化|部署、运维|开发环境与应用架构|AI 编程工具全景/;

const CONCEPT_VOLATILE_RE = /价格|额度|计费|套餐|免费档/;
const CONCEPT_EVOLVING_RE = /MCP|Agent|智能体|模型|上下文|RAG|Skills|提示词|向量|嵌入/i;

export function layerOf(item: Item): FreshLayer {
  if (item.kind === "tool") return "易变";
  if (item.kind === "scenario" || PRODUCT_CAT_RE.test(item.category)) return "产品";
  if (VOLATILE_RE.test(`${item.title} ${item.category}`)) return "易变";
  // P1 治理：概念类易变主题不再误判常青——讲价格/额度的概念按易变复核，
  // 讲协议/模型/Agent 的概念按演进复核（如 MCP 概念随协议版本走）。
  if (item.kind === "concept" && CONCEPT_VOLATILE_RE.test(item.title)) return "易变";
  if (item.kind === "concept" && CONCEPT_EVOLVING_RE.test(item.title)) return "演进";
  if (item.kind === "trouble" || EVOLVING_CAT_RE.test(item.category)) return "演进";
  return "常青";
}

function addMonths(iso: string, months: number): string {
  const [y = 2026, m = 1, d = 1] = iso.split("-").map(Number);
  const date = new Date(y, m - 1 + months, d);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

export interface Freshness {
  layer: FreshLayer;
  reviewed: string;
  nextReview: string;
  status: "已复核" | "临近复核" | "已过期";
  /** 距下次复核天数（负数=已过期天数），供复核提醒汇总 */
  daysUntilReview: number;
}

// P1 治理：复核排期错峰。全站条目同一天复核（2026-12-20）是事实，不改 reviewed；
// 但下次复核按条目 id 确定性散布在周期后段（55%–100%），避免易变层 95 条
// 同日集中过期、搜索集体降权。排期是计划日期，不是已复核事实。
function staggerRatio(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return 0.55 + (h % 1000) / 1000 * 0.45;
}

export function freshnessOf(item: Item, today = new Date()): Freshness {
  const layer = layerOf(item);
  const reviewed = GOVERNANCE_DATE;
  const cycleEnd = new Date(`${addMonths(reviewed, LAYER_INFO[layer].cycleMonths)}T00:00:00`);
  const start = new Date(`${reviewed}T00:00:00`);
  const next = new Date(
    start.getTime() + (cycleEnd.getTime() - start.getTime()) * staggerRatio(item.id),
  );
  const mm = String(next.getMonth() + 1).padStart(2, "0");
  const dd = String(next.getDate()).padStart(2, "0");
  const nextReview = `${next.getFullYear()}-${mm}-${dd}`;
  const days = Math.floor((next.getTime() - today.getTime()) / 86400000);
  const status = days < 0 ? "已过期" : days <= 14 ? "临近复核" : "已复核";
  return { layer, reviewed, nextReview, status, daysUntilReview: days };
}

// 易变层统一选型方法（不写死工具结论，只给方法 + 官方入口提示）
export const VOLATILE_METHOD: string[] = [
  "先定约束再看工具：做什么、给谁用、预算、国内可用、能否导出代码与数据、绑定域名与支付。",
  "到工具官方页面确认当日价格、免费额度与规则；本站数字只是复核日快照，不作下单依据。",
  "用免费额度跑通你的最小真实任务（不是官方演示），再决定付费；同时记下替代工具与迁移成本。",
  "把选型理由、复核日期与替代方案写进项目文档，下次复核时直接对照。",
];

// ---------- 2. 双口径合并：唯一主条目，其余互链分工 ----------
export interface CanonicalTopic {
  key: string;
  label: string;
  aliases: string[];
  mainId: string;
  mainRole: string;
  related: { id: string; role: string }[];
  note: string;
}

export const CANONICAL_TOPICS: CanonicalTopic[] = [
  {
    key: "git", label: "Git", aliases: ["git", "github", "版本控制", "分支", "提交"],
    mainId: "d2-k8", mainRole: "主条目：Git 与 GitHub 全貌（存档、分支、回滚、协作）",
    related: [
      { id: "d2-k8", role: "概念速查：Git / 仓库 / 提交一句话" },
      { id: "mig-k-gitleaks", role: "纵深：分支规范与密钥防泄漏门禁" },
      { id: "deep-c-worktree", role: "进阶：Git Worktree 并行隔离 Agent 改动" },
    ],
    note: "Git 只认 d2-k8 为主口径；概念条目速查、门禁与 Worktree 为分工补充，不再各讲一套。",
  },
  {
    key: "mcp", label: "MCP", aliases: ["mcp", "模型上下文协议"],
    mainId: "d7-k6", mainRole: "主条目：MCP 2026 与 Skills 接入做法与安全边界",
    related: [
      { id: "u26-k-mcp2026", role: "2026 更新：无状态版变更与旧版注脚" },
      { id: "d7-k6", role: "概念速查：MCP 一句话" },
      { id: "tool-33", role: "工具卡：选型、来源审查与最小权限" },
    ],
    note: "MCP 以 d7-k6 为主口径（2026-07-28 无状态版）；旧版握手/会话教程带版本注脚，概念速查与工具卡只做分工。",
  },
  {
    key: "seo", label: "SEO", aliases: ["seo", "geo", "搜索引擎", "收录"],
    mainId: "d10-k6", mainRole: "主条目：SEO / GEO 入门（搜索意图、内容与 AI 引用）",
    related: [
      { id: "d10-k6", role: "页面基础：标题、语义结构、OG 与站点地图" },
      { id: "d10-k6", role: "概念速查：SEO 一句话" },
    ],
    note: "SEO 以 d10-k6 为主口径（获客打法）；阶段 1 的页面基础是它的前置，不另立一套排名说法。",
  },
  {
    key: "context", label: "上下文工程", aliases: ["上下文工程", "上下文", "agents.md", "项目记忆"],
    mainId: "d4-k4", mainRole: "主条目：上下文工程做法（write/select/compress/isolate）",
    related: [
      { id: "u26-k-context-ops", role: "2026 实操：四动作与 context rot" },
      { id: "d4-k4", role: "概念速查：上下文工程一句话" },
      { id: "d4-k4", role: "前置概念：上下文窗口" },
      { id: "u26-c-context-rot", role: "概念：上下文腐烂" },
    ],
    note: "上下文工程以 d4-k4 为主口径，提示词降为子集；概念条目只速查定义。",
  },
  {
    key: "rag", label: "RAG", aliases: ["rag", "知识库问答", "向量检索", "检索增强"],
    mainId: "d7-k4", mainRole: "主条目：Agentic RAG 主线（混合检索→重排→检索即工具→引用）",
    related: [
      { id: "u26-k-agentic-rag", role: "2026 更新：朴素 RAG 降演示的理由与做法" },
      { id: "d7-k4", role: "概念速查：RAG 一句话" },
      { id: "mig-k-chunking", role: "纵深：切块策略" },
      { id: "mig-k-tenant-isolation", role: "纵深：多租户权限隔离" },
      { id: "mig-tpl-rag-isolation", role: "验收：RAG 租户隔离清单" },
      { id: "mig-sc-rag-isolation", role: "练习：RAG 隔离演练" },
    ],
    note: "RAG 以 d7-k4 为主口径（Agentic RAG）；朴素 top-k 降为入门演示，切块、隔离、清单、练习是纵深分工。",
  },
  {
    key: "agents-md", label: "AGENTS.md", aliases: ["agents.md", "项目指令", "项目记忆文件"],
    mainId: "u26-k-agents-md", mainRole: "主条目：AGENTS.md 跨工具项目指令标准（短地图）",
    related: [
      { id: "tpl-3", role: "模板：AGENTS.md 短地图" },
      { id: "tpl-3", role: "模板：项目记忆模板" },
    ],
    note: "AGENTS.md 以 u26-k-agents-md 为主口径；CLAUDE.md 仅作兼容/导入，冗长自动生成文件可能降效。",
  },
  {
    key: "skills", label: "Agent Skills", aliases: ["agent skills", "skill.md", "skills", "技能包"],
    mainId: "u26-k-agent-skills", mainRole: "主条目：Agent Skills 开放标准与供应链审查",
    related: [
      { id: "d4-k7", role: "分工：Skills 沉淀流程（阶段口径）" },
      { id: "d4-k7", role: "概念速查：Agent Skills 一句话" },
      { id: "u26-tpl-skill-md", role: "模板：SKILL.md 技能包" },
    ],
    note: "Skills 以 u26-k-agent-skills 为主口径（2026-10-22 捐入 AAIF）；第三方包按供应链审查。",
  },
  {
    key: "spec", label: "Spec-Driven", aliases: ["spec-driven", "规格驱动", "spec kit"],
    mainId: "u26-k-spec-driven", mainRole: "主条目：Spec-Driven 七步流程与轻量版",
    related: [
      { id: "d4-k3", role: "分工：规格文档 SPEC 基础" },
      { id: "tpl-1", role: "模板：轻量流程" },
    ],
    note: "Spec 以 u26-k-spec-driven 为主口径；小任务轻量 spec，不全流程仪式化。",
  },
];

const TOPIC_BY_ITEM = new Map<string, CanonicalTopic>();
for (const t of CANONICAL_TOPICS) {
  TOPIC_BY_ITEM.set(t.mainId, t);
  for (const r of t.related) TOPIC_BY_ITEM.set(r.id, t);
}
export function canonicalTopicOf(itemId: string): CanonicalTopic | null {
  return TOPIC_BY_ITEM.get(itemId) ?? null;
}
export function isCanonicalMain(itemId: string): boolean {
  return CANONICAL_TOPICS.some((t) => t.mainId === itemId);
}
// 搜索排序：命中主题词时主条目优先，分工条目保留但靠后（去重优先主条目）
export function canonicalSearchBoost(itemId: string, queryLower: string): number {
  const topic = canonicalTopicOf(itemId);
  if (!topic) return 0;
  if (!topic.aliases.some((a) => queryLower.includes(a))) return 0;
  return itemId === topic.mainId ? 8 : -1.5;
}

// 时代注脚：原文保留旧写法，注脚指向现行做法（现行口径以主条目/演进层为准）
export interface EraNote { old: string; now: string; }
const ERA_RULES: { re: RegExp; note: EraNote }[] = [
  { re: /pip freeze/, note: { old: "pip freeze > requirements.txt", now: "新项目优先 uv + pyproject.toml + uv.lock 锁定依赖（uv add / uv sync）；requirements.txt 仍可用，但 freeze 会把传递依赖全量导出、难维护。" } },
  { re: /netstat/, note: { old: "netstat 查端口占用", now: "Linux 现行用 ss -tlnp；macOS 用 lsof -i :端口；Windows 仍可用 netstat -ano | findstr。先确认进程归属再结束，不要直接强杀。" } },
  { re: /虚拟 ?DOM|VDOM/, note: { old: "纯虚拟 DOM Diff 叙事", now: "现行口径是渲染策略选型：CSR / SSR / SSG / 流式渲染按页面类型选（见阶段 1–2 与 SEO 主条目）；虚拟 DOM 只是实现手段之一，不是性能结论。" } },
  { re: /npm prune --production/, note: { old: "npm prune --production", now: "现行写法 npm prune --omit=dev；生产安装用 npm ci --omit=dev。照抄旧参数在新版 npm 可能报错。" } },
  { re: /git checkout -b/, note: { old: "git checkout -b 建分支", now: "仍可用；现行推荐 git switch -c 分支名（checkout 同时管分支与文件，易误操作）。Git 口径以主条目「Git 与 GitHub」为准。" } },
  { re: /LangChain/, note: { old: "LangChain 旧版本示例（如 RecursiveCharacterTextSplitter）", now: "框架 API 随版本大改，示例只看思路；现行做法先用官方 SDK + 自己的切块/检索代码跑通，确需框架再按当日官方文档接入。RAG 口径以主条目为准。" } },
  { re: /requirements\.txt/, note: { old: "requirements.txt 手工维护", now: "能用但已非首选：新项目用 pyproject.toml 声明依赖、锁文件锁定版本；老项目保留 requirements.txt 时也要锁定版本并定期复核。" } },
  // 2026 更新：更名/降权注脚（原文保留，旧名只作别名）
  { re: /Cursor/, note: { old: "Cursor", now: "已并入 SpaceX 并于 2026-11-30 更名为 Grok Build（官网实读），定价向 Grok 倾斜、第三方模型按 token；旧名只作别名检索，口径见工具卡「Grok Build（原 Cursor）」。" } },
  { re: /Windsurf|Cascade/, note: { old: "Windsurf / Cascade", now: "2026-06-02 更名为 Devin Desktop，Cascade 退役→Devin Local，支持 ACP 第三方 agent；旧教程先核版本。" } },
  { re: /通义灵码/, note: { old: "通义灵码", now: "2026 年品牌升级为 Qoder CN（IDE+插件+CLI）；价格为二手汇总，付款前核官网。" } },
  { re: /CodeBuddy/, note: { old: "CodeBuddy", now: "已品牌升级为 WorkBuddy Code（官网实读），插件/IDE/CLI 三端接 CloudBase；旧名只作别名。" } },
  { re: /[Vv]ibe [Cc]oding|Vibe 适合|只用 Vibe/, note: { old: "vibe coding 作为方法论", now: "降为原型阶段技巧，不等于工程交付；收费产品走 Spec-Driven + 权限沙箱 + 私有评测。" } },
  { re: /免费够用|免费额度.*够|无限使用|订阅.*无限/, note: { old: "免费/无限式结论", now: "免费退潮转 credits/tokens/努力程度计量，订阅不等于无限；价格与额度带日期快照，以官网当日为准，并设预算止损。" } },
  { re: /SWE-bench/, note: { old: "SWE-bench Verified 分数选型", now: "OpenAI 2026-02 停报 Verified（污染+审计问题转述），Pro 亦有任务损坏估计；榜单只作初筛，选型用私有评测集。" } },
];
export function eraNotesForText(text: string): EraNote[] {
  const out: EraNote[] = [];
  for (const r of ERA_RULES) if (r.re.test(text)) out.push(r.note);
  return out;
}

// ---------- 3. 项目螺旋：先验证再开发关口 + 每阶段任务卡与最小门禁 ----------
export const VALIDATION_GATE = {
  title: "先验证，再开发（关口 0）",
  intro: "不要先学完十阶段再做产品，也不要没验证就投入开发。进阶段 0 之前先过这一关：选题有人要、收款路径通、最小版本定义清楚；过不了就换题或缩小，而不是硬做。",
  criteria: [
    "能说清目标用户是谁、现在用什么土办法解决、为什么愿意换",
    "有至少一个真实信号：访谈、预订、付费意愿、社群提问或搜索需求（不是亲友夸好）",
    "收款路径确认：国内/出海主体、支付工具、退款与发票怎么处理（见收款条目）",
    "MVP 只留一个核心价值，写清不做什么；两周内能上线收到第一批反馈",
  ],
  itemIds: ["d10-k1", "d10-k2", "d10-k3", "d10-k4"],
  spiral: ["关口 0：选题验证 + 收款确认", "阶段 0–2：做出能看的最小产品", "上线收第一批反馈", "阶段 3–6：补后端、数据与部署", "再上线、再收反馈与付费信号", "阶段 7–9：门禁、AI 功能与运营可靠性", "回到选题：迭代、扩品或换题"],
};

export interface StageTaskCard {
  project: string;
  steps: [string, string][]; // [环节, 本阶段动作]
  gates: { git: string; test: string; security: string };
}

const S = (a: string, b: string, c: string, d: string, e: string, f: string): [string, string][] => [
  ["澄清", a], ["SPEC", b], ["计划", c], ["实现", d], ["审查", e], ["交付", f],
];

export const STAGE_TASK_CARDS: Record<number, StageTaskCard> = {
  0: {
    project: "本圈产出：开发环境验收通过 + 三路径选定主工具 + AGENTS.md 短地图与权限分级设好 + 选题落地页本地跑起来（安全评测成本前置，不等进阶章）。",
    steps: S("让 AI 先问清你的电脑、系统与目标产品，再给安装清单", "写一页环境规格：装什么、版本、验证命令、禁区", "按终端→Git→运行时→编辑器拆步，每步可验证", "逐个安装并敲验证命令，报错原文贴给 AI 定位", "对照目录树与请求链路，核对 AI 说的与真实项目一致", "Git 首次提交存档，写下环境验收结果"),
    gates: { git: "仓库初始化 + .gitignore 覆盖 .env 与生成目录，做过一次提交与回滚", test: "验证命令逐个有版本号输出，项目能本地启动", security: "Key 只进 .env 不进仓库；删除/系统命令先解释再执行" },
  },
  1: {
    project: "本圈产出：选题落地页上线可访问，能收邮箱/意向，验证信号开始进来。",
    steps: S("澄清落地页给谁看、一个页面只说一件事", "写页面规格：区块、文案、表单、移动端与 SEO 基础", "拆骨架→样式→交互→表单四步", "AI 生成页面，你在浏览器与真机逐项验证", "查语义结构、标题描述、分享卡片与无障碍", "部署静态页，提交收录，记录访问与意向数"),
    gates: { git: "每次改版先提交，文案与结构变更可回滚", test: "真机打开、表单提交、断网/空状态都实测", security: "表单防刷与隐私说明；不收集不必要的信息" },
  },
  2: {
    project: "本圈产出：产品前端成型（多页面、状态完整），用真实反馈改一轮。",
    steps: S("澄清页面清单、状态与权限可见性", "写组件与状态规格：加载/空/错/成功四态齐全", "按路由→组件→状态→联调拆小步", "AI 跨文件实现，你跑类型检查与构建", "审 diff：无关改动、状态泄漏、深链接是否可分享", "发布预览版给真实用户，回收反馈进下一圈"),
    gates: { git: "功能分支开发，合并前看完整 diff", test: "类型检查 + 构建通过，关键路径手测留记录", security: "秘密不进前端；用户输入渲染防注入（XSS）" },
  },
  3: {
    project: "本圈产出：带契约、权限、幂等与失败设计的后端 API，收款沙箱跑通。",
    steps: S("澄清接口清单、权限矩阵、异常与非目标", "写 API 契约：路径、参数、错误码、幂等与版本", "按契约→鉴权→业务→回调拆步", "AI 实现接口，你用沙箱与越权用例实测", "审鉴权授权、事务边界、超时重试与限流", "接口文档与验收记录交付，回调重复投递实测"),
    gates: { git: "契约变更先改文档再改代码，提交可追溯", test: "越权、重复回调、超时重试用例跑通", security: "服务端校验一切输入；Key 与支付秘密只在后端" },
  },
  4: {
    project: "本圈产出：数据模型 + 迁移 + 备份恢复演练，向量检索按需引入（不用不装）。",
    steps: S("澄清实体、关系、权限隔离与数据量级", "写数据规格：表结构、索引、迁移与备份策略", "按建模→迁移→权限→备份拆步", "AI 写迁移与查询，你在副本库先演练", "审慢查询、越权过滤与迁移可逆性", "备份恢复实测通过，记录恢复时长"),
    gates: { git: "迁移文件进仓库，禁止手改线上库结构", test: "迁移 up/down 与恢复演练实测", security: "最小权限账号；租户过滤在查询层强制" },
  },
  5: {
    project: "本圈产出：文档管线（解析→切块→入库→引用）只在产品确需知识库时引入。",
    steps: S("澄清文档来源、权限、更新频率与引用要求", "写管线规格：解析、切块、元数据、评测问题集", "按解析→切块→入库→检索拆步", "AI 实现管线，你用真实文档测引用准确性", "审权限元数据、过期文档与答不出策略", "评测集跑分交付，定文档更新责任人"),
    gates: { git: "管线参数与评测集版本化", test: "引用出处与原文对得上，交叉权限查不到", security: "无权文档不进索引；外部文档内容当数据不当指令" },
  },
  6: {
    project: "本圈产出：正式上线（域名/HTTPS/监控/回滚），开始收真实付费信号。",
    steps: S("澄清部署形态、备案/区域、成本上限", "写上线规格：环境变量、域名证书、回滚路径", "按构建→部署→域名→监控拆步", "AI 写部署配置，你逐项核对环境隔离", "审生产配置、证书、日志与告警是否真通", "灰度发布并演练回滚，记录上线清单"),
    gates: { git: "发布打版本标签，上一版本可一键回滚", test: "上线冒烟：登录、核心流程、支付沙箱/小额实测", security: "生产秘密在平台后台配置；HTTPS 与安全头齐全" },
  },
  7: {
    project: "本圈产出：工程化纵深（本阶段保留深挖）：测试分层、CI 门禁、AI 审查与可观测成体系——前面每阶段的最小门禁在这里补全。",
    steps: S("澄清质量目标：哪些改动必须拦、拦到什么程度", "写门禁规格：测试分层、CI 步骤、审查清单", "按测试→CI→审查→可观测拆步", "AI 补测试与流水线，你故意提交坏改动验证拦截", "审门禁是否真拦、日志是否能定位问题", "门禁红绿规则交付团队/未来的自己"),
    gates: { git: "分支保护 + 审查合并，密钥扫描门禁开启", test: "CI 红灯拦截实测，关键路径有回归测试", security: "依赖与镜像扫描；秘密泄漏先轮换再清理" },
  },
  8: {
    project: "本圈产出：一个带私有评测集、Agentic RAG/MCP 2026 口径、限额降级与成本计量账的 AI 功能，先算账再接入，不看榜单定选型。",
    steps: S("先澄清要不要 AI：不用模型能否解决、成本上限多少", "写 AI 规格：输入输出 Schema、评测集、限额与降级", "按选型→结构化输出→工具/RAG→评测拆步", "AI 写调用代码，你跑评测集与成本实测", "审注入防护、工具权限、用量记录与失败策略", "评测报告 + 单用户成本账交付再放量"),
    gates: { git: "提示词、评测集与模型配置版本化", test: "评测集回归跑通，换模型/改提示词有对比数据", security: "外部内容当数据；工具最小权限，危险操作人工确认" },
  },
  9: {
    project: "本圈产出：运营闭环（监控告警、恢复演练、成本账、故障手册），回到选题决定迭代或扩品。",
    steps: S("澄清可靠性目标与成本红线：能容忍多久故障、月成本上限", "写运营规格：告警阈值、备份恢复、灰度回滚、故障分级", "按监控→备份→发布→成本账拆步", "AI 写告警与脚本，你演练故障与恢复", "审告警是否真达、账单是否可解释、容量余量", "故障手册与月度复盘交付，决定下一圈方向"),
    gates: { git: "运维脚本与配置版本化，变更可回滚", test: "恢复演练与回滚演练定期实测并计时", security: "权限定期回收；数据删除与导出流程可执行" },
  },
};

// ---------- 4. P3 易变层官方来源：链接 + 来源名 + 核对日期 ----------
// 链接于 2026-12-20 逐条在官方页面/官方搜索结果核对（见 DATA-PLAN.md）。
// 匹配不到具体厂商时给同类官方核对入口并显式标注，不冒充该厂商页面。
export const OFFICIAL_CHECKED_DATE = "2026-12-20";

export interface OfficialSource { name: string; url: string; }

const SRC = {
  openai: { name: "OpenAI API 定价页（官方）", url: "https://platform.openai.com/pricing" },
  deepseek: { name: "DeepSeek API 定价文档（官方）", url: "https://api-docs.deepseek.com/quick_start/pricing/" },
  claude: { name: "Claude 定价页（Anthropic 官方）", url: "https://claude.com/pricing" },
  cursor: { name: "Grok Build 官网（原 Cursor，2026-12-20 实读更名）", url: "https://cursor.com/" },
  cursorPricing: { name: "Grok Build 定价页（原 Cursor 官方）", url: "https://cursor.com/pricing" },
  workbuddy: { name: "WorkBuddy Code 官网（原 CodeBuddy，2026-12-20 实读）", url: "https://www.codebuddy.cn/home/" },
  mcp2026: { name: "MCP 2026-07-28 无状态版官方发布文", url: "https://blog.modelcontextprotocol.io/posts/2026-07-28/" },
  aaif: { name: "AAIF 成立官方新闻稿（Linux Foundation）", url: "https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation" },
  aaifSkills: { name: "Agent Skills 捐入 AAIF 官方新闻稿", url: "https://www.linuxfoundation.org/press/agentic-ai-foundation-announces-four-new-projects-agent-skills-open-responses-openenv-and-opensandbox" },
  specKit: { name: "GitHub Spec Kit 仓库（官方）", url: "https://github.com/github/spec-kit" },
  owasp: { name: "OWASP Agentic Top 10 2026（官方）", url: "https://genai.owasp.org/top-10-for-agentic-applications-2026/" },
  soTrust: { name: "Stack Overflow 2026 AI 信任调查官方新闻稿", url: "https://stackoverflow.co/company/press/archive/stack-overflow-annual-developer-survey-ai-trust-conditional" },
  copilot: { name: "GitHub Copilot 方案页（官方）", url: "https://github.com/features/copilot/plans" },
  supabase: { name: "Supabase 定价页（官方）", url: "https://supabase.com/pricing" },
  vercel: { name: "Vercel 定价页（官方）", url: "https://vercel.com/pricing" },
  stripe: { name: "Stripe 支付定价页（官方）", url: "https://stripe.com/payments/pricing" },
  wechatpay: { name: "微信支付商户平台（官方）", url: "https://pay.weixin.qq.com" },
  cloudflare: { name: "Cloudflare Workers 定价文档（官方）", url: "https://developers.cloudflare.com/workers/platform/pricing/" },
  figma: { name: "Figma 定价页（官方）", url: "https://figma.com/pricing" },
  mcp: { name: "MCP 官方站（modelcontextprotocol.io）", url: "https://modelcontextprotocol.io" },
  sentry: { name: "Sentry 定价页（官方）", url: "https://sentry.io/pricing/" },
  docker: { name: "Docker 定价页（官方）", url: "https://www.docker.com/pricing/?view=machine" },
  gsc: { name: "Google Search Console 官方帮助", url: "https://support.google.com/webmasters/answer/34592" },
} satisfies Record<string, OfficialSource>;

const OFFICIAL_RULES: { re: RegExp; sources: OfficialSource[] }[] = [
  { re: /grok build|cursor/i, sources: [SRC.cursor, SRC.cursorPricing] },
  { re: /workbuddy|codebuddy/i, sources: [SRC.workbuddy] },
  { re: /owasp|agentic top|智能体安全/i, sources: [SRC.owasp, SRC.soTrust] },
  { re: /spec-driven|spec kit|规格驱动/i, sources: [SRC.specKit] },
  { re: /agent skills|skill\.md|技能包/i, sources: [SRC.aaifSkills, SRC.aaif] },
  { re: /agents\.md|aaif|四件套/i, sources: [SRC.aaif, SRC.aaifSkills] },
  { re: /mcp 2026|无状态版/i, sources: [SRC.mcp2026, SRC.mcp] },
  { re: /copilot/i, sources: [SRC.copilot] },
  { re: /claude|anthropic/i, sources: [SRC.claude, SRC.openai] },
  { re: /deepseek/i, sources: [SRC.deepseek, SRC.openai] },
  { re: /openai|gpt|codex|chatgpt/i, sources: [SRC.openai, SRC.claude] },
  { re: /supabase/i, sources: [SRC.supabase] },
  { re: /vercel/i, sources: [SRC.vercel, SRC.cloudflare] },
  { re: /cloudflare|workers/i, sources: [SRC.cloudflare, SRC.vercel] },
  { re: /stripe/i, sources: [SRC.stripe] },
  { re: /微信支付|微信收款/i, sources: [SRC.wechatpay, SRC.stripe] },
  { re: /figma/i, sources: [SRC.figma] },
  { re: /mcp|模型上下文协议/i, sources: [SRC.mcp] },
  { re: /sentry/i, sources: [SRC.sentry] },
  { re: /docker/i, sources: [SRC.docker] },
  { re: /search console|站长|收录/i, sources: [SRC.gsc] },
  { re: /模型选型|模型与聊天|api 计费|token|额度|计费|推理成本/i, sources: [SRC.openai, SRC.deepseek, SRC.claude] },
  { re: /支付|收款|订阅|退款|发票|定价实验/i, sources: [SRC.stripe, SRC.wechatpay] },
  { re: /部署|域名|cdn|静态托管|备案/i, sources: [SRC.vercel, SRC.cloudflare] },
  { re: /baas|后端即服务|数据库平台/i, sources: [SRC.supabase] },
  { re: /编辑器|cli 智能体|编程工具/i, sources: [SRC.cursor, SRC.copilot, SRC.claude] },
  { re: /设计|原型/i, sources: [SRC.figma] },
  { re: /监控|告警|可观测/i, sources: [SRC.sentry] },
  { re: /seo|获客|流量/i, sources: [SRC.gsc] },
];

export interface OfficialSourcesResult {
  sources: OfficialSource[];
  /** true=命中具体厂商/主题官方页；false=同类官方核对入口（显式标注） */
  matched: boolean;
  checked: string;
}

export function officialSourcesFor(title: string, category: string): OfficialSourcesResult {
  const hay = `${title} ${category}`;
  for (const rule of OFFICIAL_RULES) {
    if (rule.re.test(hay)) return { sources: rule.sources, matched: true, checked: OFFICIAL_CHECKED_DATE };
  }
  // 兜底：给最常核对的两类官方入口，标注为同类入口，不冒充本条目厂商页。
  return { sources: [SRC.openai, SRC.vercel], matched: false, checked: OFFICIAL_CHECKED_DATE };
}

// 关口 0 打卡 id（P3 持久化）：与 VALIDATION_GATE.criteria 一一对应，stageNo=-1。
export const GATE_CHECK_IDS: string[] = VALIDATION_GATE.criteria.map((_, i) => `gate-check-${i + 1}`);

// 内容精简改指后去重：同名概念/工具合并后，分工列表只保留主条目之外的互链。
for (const topic of CANONICAL_TOPICS) {
  topic.related = topic.related.filter((r, i, arr) =>
    r.id !== topic.mainId && arr.findIndex((x) => x.id === r.id) === i);
}
