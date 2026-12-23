// 内容完整性门禁（P0 治理）：十余层条目拼接后，重复 id 会被 Map 静默覆盖、
// 失效引用会被 filter(Boolean) 静默丢弃——加内容断链不报错是最大隐患。
// 第 4 批 P1-9 起真实接入：package.json build 前置串联、client/build.mjs
// 平台构建路径同样执行、CI（.github/workflows/ci.yml）执行；失败退出码 1。
// 覆盖：条目 id 唯一、全部引用 id 存在、checkId 唯一与口径、quiz 题库与
// 服务端答案键一致、产品 19 步/76 打卡、原文 56/52/56/30 计数、
// 已删工具不回主线（标题黑名单）、阶段元数据与原文一致。
import { readFileSync } from "node:fs";
import {
  ALL_ITEMS, FOUR_PIECE_IDS, ITEM_BY_ID, PRUNED_ITEMS, SAFETY_FRONT_IDS, STARTER_PATHS,
} from "../client/src/data";
import { GUIDE_ESSENTIAL, GUIDE_HOT_SCENARIOS, GUIDE_STAGES, STAGE_SAMPLES } from "../client/src/guide";
import { CANONICAL_TOPICS, GATE_CHECK_IDS } from "../client/src/governance";
import { DEEP_STAGE_NOS, QUIZ_BANK, STAGE_META } from "../client/src/learning-data";
import { PRODUCT_CHECK_IDS, PRODUCT_STEPS, productCheckIds } from "../client/src/product-flow-data";
import {
  BIZ_ALL_CHECK_IDS, BIZ_ITEMS, BIZ_MODES, BIZ_SEARCH_ENTRIES, BIZ_SYSTEMS,
  BIZ_TIERS, BIZ_TOOLS, PLAN90, PLAN90_CHECK_IDS, diagnoseBizMode, payAdvice,
} from "../client/src/biz-ops-data";
import {
  AUTOMATION_WORKFLOWS, BIZ_TEMPLATES, MATURITY_CHECKS, TEMPLATE_CATEGORIES,
  maturityLevel,
} from "../client/src/biz-templates-data";
import {
  SOCIAL_CHECK_IDS, SOCIAL_ITEMS, SOCIAL_SEARCH_ENTRIES, SOCIAL_TOPICS,
} from "../client/src/social-data";

const errors: string[] = [];
const fail = (msg: string) => errors.push(msg);

// 1) 条目 id 唯一（Map 静默覆盖防线）
const seen = new Map<string, number>();
for (const item of ALL_ITEMS) seen.set(item.id, (seen.get(item.id) ?? 0) + 1);
for (const [id, n] of seen) if (n > 1) fail(`条目 id 重复 ${n} 次：${id}`);
if (ITEM_BY_ID.size !== ALL_ITEMS.length) {
  fail(`ITEM_BY_ID ${ITEM_BY_ID.size} ≠ ALL_ITEMS ${ALL_ITEMS.length}（有重复 id 被覆盖）`);
}

// 2) 全部引用 id 存在
const checkRefs = (label: string, ids: Iterable<string>) => {
  for (const id of ids) if (!ITEM_BY_ID.has(id)) fail(`${label} 引用了不存在的条目：${id}`);
};
for (const item of ALL_ITEMS) {
  checkRefs(`条目 ${item.id}.related`, item.related ?? []);
  const rel = item.related ?? [];
  if (new Set(rel).size !== rel.length) fail(`条目 ${item.id}.related 有重复互链`);
  if (rel.includes(item.id)) fail(`条目 ${item.id}.related 指向自己`);
}
checkRefs("GUIDE_ESSENTIAL", GUIDE_ESSENTIAL);
checkRefs("GUIDE_HOT_SCENARIOS", GUIDE_HOT_SCENARIOS);
checkRefs("FOUR_PIECE_IDS", FOUR_PIECE_IDS);
checkRefs("SAFETY_FRONT_IDS", SAFETY_FRONT_IDS);
for (const p of STARTER_PATHS) checkRefs(`STARTER_PATHS.${p.id}`, p.itemIds);
for (const [no, sample] of Object.entries(STAGE_SAMPLES)) {
  checkRefs(`STAGE_SAMPLES[${no}].toolIds`, sample.toolIds);
  checkRefs(`STAGE_SAMPLES[${no}].scenarioIds`, sample.scenarioIds);
  for (const sec of sample.sections) checkRefs(`STAGE_SAMPLES[${no}] 小节`, sec.itemIds);
}
for (const meta of STAGE_META) checkRefs(`STAGE_META[${meta.no}].deepItemIds`, meta.deepItemIds);
for (const topic of CANONICAL_TOPICS) {
  checkRefs(`CANONICAL ${topic.key} 主条目`, [topic.mainId]);
  checkRefs(`CANONICAL ${topic.key} 分工`, topic.related.map((r) => r.id));
}
for (const step of PRODUCT_STEPS) {
  checkRefs(`产品步 ${step.no} ${step.title}`, step.itemIds);
  for (const no of step.stageNos) {
    if (!GUIDE_STAGES.some((st) => st.no === no)) fail(`产品步 ${step.no} 引用不存在的阶段：${no}`);
  }
}

// 2b) 内容精简（2026-12-21）：被删/合并条目不得回流，承接条目必须存在，
// 全站条目数锁定精简后口径（628 → 431），新增条目须先更新登记与日志。
for (const [id, p] of Object.entries(PRUNED_ITEMS)) {
  if (ITEM_BY_ID.has(id)) fail(`精简条目回流：${id}`);
  if (!ITEM_BY_ID.has(p.into)) fail(`精简承接条目不存在：${id} → ${p.into}`);
  if (p.into === id) fail(`精简承接指向自己：${id}`);
}
if (ALL_ITEMS.length !== 431) fail(`全站条目应为精简后 431 条，实际 ${ALL_ITEMS.length}`);
if (BIZ_TEMPLATES.length !== 32) fail(`经营模板应为精简后 32 个，实际 ${BIZ_TEMPLATES.length}`);

// 3) 已删工具不回主线（用户要求：非主流/过时直接删除，不保留查迁移）
const BANNED_TITLE = /扣子|Coze|秒哒|Dify|FastGPT|n8n|Roo Code|Lemon Squeezy|Firebase Studio/i;
for (const item of ALL_ITEMS) {
  if (BANNED_TITLE.test(item.title)) fail(`已删工具回到主线条目：${item.id}「${item.title}」`);
}

// 4) 产品流程：19 步、76 打卡、checkId 唯一
if (PRODUCT_STEPS.length !== 19) fail(`PRODUCT_STEPS 应为 19 步，实际 ${PRODUCT_STEPS.length}`);
if (PRODUCT_CHECK_IDS.length !== 76) fail(`PRODUCT_CHECK_IDS 应为 76，实际 ${PRODUCT_CHECK_IDS.length}`);
if (new Set(PRODUCT_CHECK_IDS).size !== PRODUCT_CHECK_IDS.length) fail("PRODUCT_CHECK_IDS 有重复");
const stepIds = new Set(PRODUCT_STEPS.map((s) => s.id));
if (stepIds.size !== PRODUCT_STEPS.length) fail("PRODUCT_STEPS id 有重复");
PRODUCT_STEPS.forEach((s, i) => {
  if (s.no !== i + 1) fail(`产品步序号错位：下标 ${i} 的 no=${s.no}`);
  if (s.checklist.length !== 4) fail(`产品步 ${s.no} 打卡应为 4 项，实际 ${s.checklist.length}`);
  if (productCheckIds(s).length !== s.checklist.length) fail(`产品步 ${s.no} checkId 生成数不一致`);
});

// 5) 清单 checkId 口径（与 App.tsx stageCheckIds/KNOWN_CHECK_IDS 同构）
function stageCheckIds(stageNo: number): string[] {
  const meta = STAGE_META[stageNo];
  const sample = STAGE_SAMPLES[stageNo];
  const ids: string[] = [];
  for (let i = 1; i <= (meta?.checks ?? 0); i++) ids.push(`orig-check-c${stageNo}-${i}`);
  if (DEEP_STAGE_NOS.includes(stageNo)) {
    for (let i = 1; i <= (meta?.deepChecklist ?? 0); i++) ids.push(`deep-check-${stageNo}-${i}`);
    for (let i = 1; i <= (meta?.deepSelfTest ?? 0); i++) ids.push(`deep-self-${stageNo}-${i}`);
  } else if (sample) {
    sample.checklist.forEach((_, i) => ids.push(`stage-check-${stageNo}-${i + 1}`));
    sample.selfTest.forEach((_, i) => ids.push(`stage-self-${stageNo}-${i + 1}`));
  }
  return ids;
}
const knownCheckIds = [...GATE_CHECK_IDS, ...GUIDE_STAGES.flatMap((st) => stageCheckIds(st.no))];
if (new Set(knownCheckIds).size !== knownCheckIds.length) fail("已知清单 checkId 有重复");
const overlap = knownCheckIds.filter((id) => PRODUCT_CHECK_IDS.includes(id));
if (overlap.length) fail(`阶段清单与产品打卡 checkId 重叠：${overlap.join(", ")}`);
// 产品关口逐项确认 id（pf-gate-*，独立于 76 项分母）
const gateCheckIds = PRODUCT_STEPS.flatMap((s) =>
  s.gate.map((_, i) => `pf-gate-${s.id}-${i + 1}`));
if (new Set(gateCheckIds).size !== gateCheckIds.length) fail("产品关口 checkId 有重复");
const gateOverlap = gateCheckIds.filter(
  (id) => knownCheckIds.includes(id) || PRODUCT_CHECK_IDS.includes(id));
if (gateOverlap.length) fail(`产品关口 checkId 与其他清单重叠：${gateOverlap.join(", ")}`);

// 5b) 出海经营系统 P0：十系统/三档/90 天/checkId 唯一且不与既有口径重叠、
// 互链条目与阶段存在、工具官方链接干净（无 utm）、诊断与决策树两条路径可走通
if (BIZ_SYSTEMS.length !== 10) fail(`BIZ_SYSTEMS 应为 10 系统，实际 ${BIZ_SYSTEMS.length}`);
if (BIZ_MODES.length !== 6) fail(`BIZ_MODES 应为 6 模式，实际 ${BIZ_MODES.length}`);
if (BIZ_TIERS.length !== 3) fail(`BIZ_TIERS 应为 3 档，实际 ${BIZ_TIERS.length}`);
if (PLAN90.length !== 4 || PLAN90_CHECK_IDS.length !== 24) {
  fail(`90 天计划应为 4 阶段 24 打卡，实际 ${PLAN90.length} 阶段 ${PLAN90_CHECK_IDS.length} 打卡`);
}
if (new Set(BIZ_ALL_CHECK_IDS).size !== BIZ_ALL_CHECK_IDS.length) fail("出海经营 checkId 有重复");
const bizOverlap = BIZ_ALL_CHECK_IDS.filter(
  (id) => knownCheckIds.includes(id) || PRODUCT_CHECK_IDS.includes(id) || gateCheckIds.includes(id));
if (bizOverlap.length) fail(`出海经营 checkId 与既有口径重叠：${bizOverlap.join(",")}`);
for (const sys of BIZ_SYSTEMS) {
  checkRefs(`出海系统 ${sys.no} ${sys.name}`, sys.itemIds);
  for (const no of sys.stageNos) {
    if (!GUIDE_STAGES.some((st) => st.no === no)) fail(`出海系统 ${sys.name} 引用不存在的阶段：${no}`);
  }
  for (const no of sys.productSteps) {
    if (no < 1 || no > 19) fail(`出海系统 ${sys.name} 引用不存在的产品步：${no}`);
  }
  if (sys.checklist.length !== 3) fail(`出海系统 ${sys.name} 打卡应为 3 项，实际 ${sys.checklist.length}`);
}
for (const item of BIZ_ITEMS) checkRefs(`出海条目 ${item.id}.related`, item.related ?? []);
for (const tool of BIZ_TOOLS) {
  if (!tool.url.startsWith("https://") || tool.url.includes("utm_")) {
    fail(`工具 ${tool.name} 官方链接不干净：${tool.url}`);
  }
  if (/n8n|Zapier|Make|Dify|Lemon Squeezy/i.test(tool.name)) {
    fail(`已删/停更工具回到工具组合推荐：${tool.name}`);
  }
}
const bizSearchIds = new Set(BIZ_SEARCH_ENTRIES.map((e) => e.id));
if (bizSearchIds.size !== BIZ_SEARCH_ENTRIES.length) fail("出海经营搜索入口 id 有重复");
const diagSaas = diagnoseBizMode([0, 0, 1, 0, 0, 1]);
if (diagSaas.mode.key !== "saas") fail(`模式诊断 SaaS 路径异常：${diagSaas.mode.key}`);
const payCn = payAdvice([0, 1, 2, 0, 0, 0]);
if (!payCn.title.includes("MoR")) fail(`收款决策大陆数字产品路径异常：${payCn.title}`);
const payOverseas = payAdvice([2, 0, 2, 2, 1, 1]);
if (!payOverseas.route.includes("3.5%")) fail("收款决策海外 SaaS 路径未含 Managed Payments 费率核对");

// 5c) P2 模板与自动化：模板覆盖八类且字段完整、变量占位符存在、
// 六工作流字段齐全、成熟度分级逻辑、搜索入口含 tpl-*
{
  const tplIds = new Set(BIZ_TEMPLATES.map((t) => t.id));
  if (tplIds.size !== BIZ_TEMPLATES.length) fail("经营模板 id 有重复");
  if (BIZ_TEMPLATES.length < 32) fail(`经营模板应至少 32 个，实际 ${BIZ_TEMPLATES.length}`);
  for (const cat of TEMPLATE_CATEGORIES) {
    if (!BIZ_TEMPLATES.some((t) => t.category === cat)) fail(`模板类别缺失：${cat}`);
  }
  for (const t of BIZ_TEMPLATES) {
    if (!t.purpose || !t.instructions || !t.notes || t.body.length < 80) {
      fail(`模板 ${t.id} 字段不完整（用途/说明/正文/注意事项）`);
    }
    if (!/\{\{[^{}]+\}\}/.test(t.body)) fail(`模板 ${t.id} 无变量占位符`);
    if (t.modes.length === 0) fail(`模板 ${t.id} 无适用模式`);
    if (/n8n|Zapier|Dify|Lemon Squeezy/i.test(t.body)) fail(`模板 ${t.id} 含已删工具推荐`);
  }
  const bilingual = ["tpl-welcome-sequence", "tpl-cold-email-b2b", "tpl-refund-reply"];
  for (const id of bilingual) {
    const t = BIZ_TEMPLATES.find((x) => x.id === id);
    if (!t || !t.body.includes("中文对照")) fail(`双语模板缺中文对照：${id}`);
  }
  const legal = BIZ_TEMPLATES.find((t) => t.id === "tpl-privacy-terms-points");
  if (!legal || !legal.notes.includes("非法律意见")) fail("隐私/条款模板缺非法律意见标注");
  if (AUTOMATION_WORKFLOWS.length !== 6) fail(`自动化工作流应为 6 条，实际 ${AUTOMATION_WORKFLOWS.length}`);
  for (const w of AUTOMATION_WORKFLOWS) {
    if (!w.trigger || !w.minimal || !w.advanced
      || w.inputs.length === 0 || w.steps.length === 0 || w.outputs.length === 0
      || w.approvals.length === 0 || w.failures.length === 0
      || w.boundaries.length === 0 || w.acceptance.length === 0) {
      fail(`自动化工作流 ${w.id} 字段不完整`);
    }
  }
  const matIds = new Set(MATURITY_CHECKS.map((c) => c.id));
  if (matIds.size !== MATURITY_CHECKS.length) fail("成熟度打卡 id 有重复");
  for (const l of [1, 2, 3]) {
    if (!MATURITY_CHECKS.some((c) => c.level === l)) fail(`成熟度 L${l} 无打卡项`);
  }
  if (maturityLevel(new Set()) !== 0) fail("成熟度空打卡应为 L0");
  if (maturityLevel(new Set(MATURITY_CHECKS.map((c) => c.id))) !== 3) {
    fail("成熟度全打卡应为 L3");
  }
  for (const id of ["tpl-templates", "tpl-automation", "tpl-actions", "tpl-report"]) {
    if (!bizSearchIds.has(id)) fail(`P2 搜索入口缺失：${id}`);
  }
}

// 5d) 结构优化：社会与商业通识八主题/32 条/24 打卡（独立口径，不污染
// 清单 162/产品 76/出海经营 60/测验 72 分母）、互链无断链、搜索入口齐全
{
  if (SOCIAL_TOPICS.length !== 8) fail(`社会通识应为 8 主题，实际 ${SOCIAL_TOPICS.length}`);
  if (SOCIAL_ITEMS.length !== 32) fail(`社会通识条目应为 32 条，实际 ${SOCIAL_ITEMS.length}`);
  if (SOCIAL_CHECK_IDS.length !== 24) {
    fail(`社会通识打卡应为 24 项，实际 ${SOCIAL_CHECK_IDS.length}`);
  }
  if (new Set(SOCIAL_CHECK_IDS).size !== SOCIAL_CHECK_IDS.length) {
    fail("社会通识 checkId 有重复");
  }
  const socOverlap = SOCIAL_CHECK_IDS.filter((id) =>
    knownCheckIds.includes(id) || PRODUCT_CHECK_IDS.includes(id)
    || BIZ_ALL_CHECK_IDS.includes(id));
  if (socOverlap.length) fail(`社会通识 checkId 与既有口径重叠：${socOverlap.join(",")}`);
  // 原有分母不变（结构优化不推翻既有口径）
  if (knownCheckIds.length !== 162) fail(`关口+阶段清单分母应为 162，实际 ${knownCheckIds.length}`);
  if (BIZ_ALL_CHECK_IDS.length !== 60) fail(`出海经营打卡分母应为 60，实际 ${BIZ_ALL_CHECK_IDS.length}`);
  for (const t of SOCIAL_TOPICS) {
    if (!t.question || !t.intro || t.framework.length < 3 || t.checklist.length !== 3) {
      fail(`社会通识主题 ${t.id} 字段不完整（问题/导语/框架/行动清单）`);
    }
    if (t.links.length === 0) fail(`社会通识主题 ${t.id} 无互链`);
    for (const l of t.links) {
      if (!l.hash.startsWith("#/")) fail(`社会通识主题 ${t.id} 互链 hash 异常：${l.hash}`);
    }
  }
  for (const item of SOCIAL_ITEMS) {
    if (!ITEM_BY_ID.has(item.id)) fail(`社会通识条目未入全站条目库：${item.id}`);
    if (item.points.length < 2 || item.pitfalls.length === 0 || !item.practice) {
      fail(`社会通识条目 ${item.id} 字段不完整（要点/误区/应用）`);
    }
    checkRefs(`社会通识条目 ${item.id}.related`, item.related ?? []);
  }
  const socSearchIds = new Set(SOCIAL_SEARCH_ENTRIES.map((e) => e.id));
  if (socSearchIds.size !== SOCIAL_SEARCH_ENTRIES.length) fail("社会通识搜索入口 id 有重复");
  for (const t of SOCIAL_TOPICS) {
    if (!socSearchIds.has(`soc-${t.id}`)) fail(`社会通识搜索入口缺失：soc-${t.id}`);
  }
  const lawItems = SOCIAL_ITEMS.filter((i) => i.id.startsWith("soc-law-"));
  if (!lawItems.every((i) => i.summary.includes("非") && i.summary.includes("意见"))) {
    fail("法律与制度常识条目缺非专业意见标注");
  }
}

// 6) 测验可信判分口径（第 3 批 P1-5）：客户端题库无答案字段；
// 服务端答案键与题库 id/阶段/选项数一致，解析与选项反馈齐全。
const answers = JSON.parse(
  readFileSync(new URL("../server/src/content/quiz-answers.json", import.meta.url), "utf8"),
) as Record<string, {
  correctIndex: number; stageNo: number; optionCount: number;
  explanation?: string; feedbacks?: (string | null)[];
}>;
if (Object.keys(answers).length !== QUIZ_BANK.size) {
  fail(`quiz-answers ${Object.keys(answers).length} 题 ≠ 题库 ${QUIZ_BANK.size} 题`);
}
for (const quiz of QUIZ_BANK.values()) {
  const raw = quiz as unknown as Record<string, unknown>;
  if ("correctIndex" in raw || "explanation" in raw) {
    fail(`客户端题库含答案字段：${quiz.id}`);
  }
  for (const opt of quiz.options) {
    if ("feedback" in (opt as unknown as Record<string, unknown>)) {
      fail(`客户端题库选项含 feedback：${quiz.id}`);
    }
  }
  const key = answers[quiz.id];
  if (!key) { fail(`答案键缺题：${quiz.id}`); continue; }
  if (key.stageNo !== quiz.stageNo) fail(`答案键阶段不一致：${quiz.id}`);
  if (key.optionCount !== quiz.options.length) fail(`答案键选项数不一致：${quiz.id}`);
  if (key.correctIndex < 0 || key.correctIndex >= quiz.options.length) {
    fail(`服务端正确答案越界：${quiz.id}`);
  }
  if (!key.explanation?.trim()) fail(`服务端解析缺失：${quiz.id}`);
  if (!Array.isArray(key.feedbacks) || key.feedbacks.length !== quiz.options.length) {
    fail(`服务端选项反馈不齐：${quiz.id}`);
  }
}
for (const id of Object.keys(answers)) {
  if (!QUIZ_BANK.has(id)) fail(`答案键多出题库没有的题：${id}`);
}

// 7) 原文厚度计数与阶段元数据一致（56 小节 / 52 代码 / 56 清单 / 30 测验）
interface OrigStage {
  id: number;
  sections: { id: string; codeExamples?: unknown[] }[];
  checklists?: unknown[];
  quizzes?: Record<string, unknown>[];
}
const original = JSON.parse(
  readFileSync(new URL("../server/src/content/original.json", import.meta.url), "utf8"),
) as { stages: OrigStage[] };
const totals = {
  sections: original.stages.reduce((n, s) => n + s.sections.length, 0),
  codes: original.stages.reduce(
    (n, s) => n + s.sections.reduce((m, sec) => m + (sec.codeExamples?.length ?? 0), 0), 0),
  checklists: original.stages.reduce((n, s) => n + (s.checklists?.length ?? 0), 0),
  quizzes: original.stages.reduce((n, s) => n + (s.quizzes?.length ?? 0), 0),
};
const expected = { sections: 56, codes: 52, checklists: 56, quizzes: 30 };
for (const [k, v] of Object.entries(expected)) {
  if (totals[k as keyof typeof totals] !== v) {
    fail(`原文 ${k} 应为 ${v}，实际 ${totals[k as keyof typeof totals]}`);
  }
}
for (const stage of original.stages) {
  for (const q of stage.quizzes ?? []) {
    if ("correctIndex" in q || "explanation" in q) {
      fail(`原文包测验含答案字段（getContent 会下发）：阶段 ${stage.id}`);
    }
  }
}
for (const meta of STAGE_META) {
  const stage = original.stages.find((s) => s.id === meta.no);
  if (!stage) { fail(`原文缺阶段 ${meta.no}`); continue; }
  if (stage.sections.length !== meta.sections) {
    fail(`阶段 ${meta.no} 小节数：原文 ${stage.sections.length} ≠ STAGE_META ${meta.sections}`);
  }
  if ((stage.checklists?.length ?? 0) !== meta.checks) {
    fail(`阶段 ${meta.no} 清单数：原文 ${stage.checklists?.length ?? 0} ≠ STAGE_META ${meta.checks}`);
  }
  if ((stage.quizzes?.length ?? 0) !== meta.quizzes) {
    fail(`阶段 ${meta.no} 测验数：原文 ${stage.quizzes?.length ?? 0} ≠ STAGE_META ${meta.quizzes}`);
  }
}

if (errors.length > 0) {
  console.error(`✗ 内容完整性检查失败（${errors.length} 项）：`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `✓ 内容完整性通过：${ALL_ITEMS.length} 条目 id 唯一、引用无断链、` +
  `清单 ${knownCheckIds.length} + 产品 ${PRODUCT_CHECK_IDS.length} + 出海经营 ${BIZ_ALL_CHECK_IDS.length} checkId 唯一、` +
  `测验 ${QUIZ_BANK.size} 题与答案键一致、原文 56/52/56/30、已删工具未回主线、` +
  `P2 模板 ${BIZ_TEMPLATES.length} 个/工作流 ${AUTOMATION_WORKFLOWS.length} 条/成熟度 ${MATURITY_CHECKS.length} 项完整、` +
  `社会通识 ${SOCIAL_TOPICS.length} 主题/${SOCIAL_ITEMS.length} 条/${SOCIAL_CHECK_IDS.length} 打卡独立口径、` +
  `精简登记 ${Object.keys(PRUNED_ITEMS).length} 条未回流且承接存在。`,
);
