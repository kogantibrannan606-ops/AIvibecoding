// 互链层（P1 治理瘦身）：三轴八步架构已被指南主体（阶段 0–9）取代，
// 八步归属仅保留为详情互链的相关性信号（同组加权），不再对外呈现；
// 对外只导出 displayTitle 与 relationsOf。条目 id 不变，标记不受影响。
import { ALL_ITEMS, ITEM_BY_ID, TOPIC_BUNDLES, type Item, type Level } from "./data";

// ---- 互链分组信号：条目归组（仅供 relationsOf 相关性加权，不进界面） ----
const OVERRIDES: Record<string, number> = {
  // 认识：范式、方法、工具全景、学习与判断
  "d3-k1": 1, "d3-k2": 1, "d3-k3": 1, "d3-k4": 1, "d3-k5": 1, "d3-k8": 1,
  "d4-k1": 1, "d4-k4": 1, "d4-k7": 1, "d4-k8": 1,
  "d12-k1": 1, "d12-k5": 1, "q-k-judge-tutorials": 1, "q-k-official-resources": 1,
  "mig-k-paradigms": 1, "mig-k-career-map": 8, "mig-k-tool-forms": 1, "mig-k-lang-framework": 3,
  "deep-k-project-combos": 1, "deep-k-tool-capabilities": 1, "deep-k-lifecycle-scenarios": 4,
  "deep-k-roles-map": 8, "deep-k-nondev-architect": 8, "deep-k-language-layers": 3,
  "deep-k-framework-map": 3, "deep-k-scenario-decisions": 3, "deep-k-work-modes": 1, "deep-k-ai-tutor": 1,
  "q-k-exit-migration": 1, "q-k-selfhost-vs-cloud": 3, "deep-k-quality-gates": 5,
  // 准备：环境与基础
  "d2-k5": 5, "sys-arch-layers": 3, "sys-arch-request": 3, "sys-arch-baas-vs-self": 3,
  "sys-dir-tree": 4, "sys-dir-files": 4, "sys-dir-generated": 4,
  "sys-run-local": 4, "sys-run-build-deploy": 5, "sys-run-data-ai": 4, "sys-run-logs": 4,
  // 设计：选题、规格、界面、形态
  "d4-k2": 3, "d4-k3": 3, "d3-k6": 3, "d3-k7": 4,
  "d5-k3": 3, "d5-k4": 3, "d5-k5": 3, "d5-k8": 3, "d5-k6": 7,
  "d10-k1": 3, "d10-k2": 3, "d10-k11": 3,
  "d11-k1": 3, "d11-k6": 3, "q-k-pwa": 3,
  "mig-k-doc-layers": 3, "mig-k-ai-doc-writing": 3,
  // 开发
  "d8-k3": 4, "q-k-refactor-legacy": 4, "d4-k5": 4, "d4-k6": 4,
  "mig-k-agent-permissions": 4, "deep-k-error-sink": 4, "deep-k-skill-craft": 4,
  "d6-k5": 6, "q-k-token-billing": 6, "q-k-content-moderation": 5,
  // 上线：工程化、部署、安全、形态上架
  "d11-k2": 5, "d11-k3": 5, "d11-k4": 5, "d11-k5": 5,
  "q-k-extension-dev": 5, "q-k-desktop-packaging": 5, "q-k-store-aso": 7,
  "d9-k4": 8, "d9-k5": 8, "q-k-data-portability": 8, "q-k-license-copyright": 8,
  // 收费 / 获客 / 运营
  "d10-k3": 6, "d10-k4": 6, "q-k-privacy-terms": 6, "q-k-refund-reconciliation": 6,
  "d10-k5": 7, "d10-k6": 7, "d12-k2": 7,
  "d10-k7": 8, "d10-k8": 8, "d10-k9": 8, "d10-k10": 8,
  "q-k-community": 8, "q-k-support-helpcenter": 8, "q-k-personal-handbook": 8,
  "q-k-shutdown": 8, "d12-k4": 8, "deep-k-progress-system": 8, "d12-k3": 4,
  // 2026 更新层归属
  "u26-k-four-piece": 1, "u26-k-agents-md": 1, "u26-k-agent-skills": 1,
  "u26-k-spec-driven": 3, "u26-k-context-ops": 1, "u26-k-three-paths": 1,
  "u26-k-permission-sandbox": 2, "u26-k-owasp-agentic": 5,
  "u26-k-private-eval": 4, "u26-k-benchmark": 1, "u26-k-cost-metering": 8,
  "u26-k-dual-stack": 6, "u26-k-cn-compliance": 6,
  "u26-k-zero-code-graduation": 4, "u26-k-cloud-agent-pr": 4,
};

const CATEGORY_STEP: Record<string, number> = {
  "AI 编程认知与范式": 1,
  "计算机与编程必备基础": 2,
  "AI 编程工具全景": 1,
  "提示、上下文与规格工程": 1,
  "前端与产品界面": 4,
  "后端、API 与数据库": 4,
  "AI 应用开发": 4,
  "工程化、质量与安全": 5,
  "部署、运维与成本": 5,
  "产品、商业与一人公司": 8,
  "产品形态与多端": 5,
  "资源、案例与排错百科": 1,
  // 工具按在生命周期中的位置归属
  "零代码建站": 4, "AI 编辑器": 2, "CLI 智能体": 2, "模型与聊天": 1,
  "设计原型": 3, "BaaS 后端": 4, "部署域名": 5, "支付商业": 6,
  "获客数据": 7, "自动化扩展": 8, "开发框架与基础设施": 4,
};

const TOOL_OVERRIDES: Record<string, number> = {
  "tool-33": 4, "tool-37": 2, "tool-39": 5, "tool-40": 4,
  "tool-42": 5, "tool-45": 5, "mig-tool-ghactions": 5, "mig-tool-gitleaks": 5,
  "mig-tool-ragas": 4, "mig-tool-terraform": 5, "mig-tool-k8s": 5, "q-tool-search": 4,
};

const SCENARIO_STEP: Record<string, number> = {
  "sc-site": 4, "sc-aitool": 4, "sc-paid": 6, "sc-kb": 4, "sc-app": 5, "sc-mini": 5,
  "sc-freelance": 8, "sc-global": 6, "sc-growth": 7, "sc-cost": 8, "sc-auto": 8,
  "sc-content": 7, "mig-sc-spec-guardrail": 3, "mig-sc-agent-react": 4,
  "mig-sc-rag-isolation": 4, "mig-sc-state-machine": 4, "mig-sc-fullstack-blueprint": 4,
  "q-sc-team-kb": 4, "q-sc-report-service": 8, "q-sc-crisis": 8,
};

function keywordStep(item: Item): number {
  const t = item.title;
  if (/支付|收款|定价|退款|对账|发票|订阅到期/.test(t)) return 6;
  if (/SEO|获客|内容渠道|站长|ASO|上架|案例/.test(t)) return 7;
  if (/成本|账单|复盘|接单|报价|合同|访谈|客服|运营|关停|职业/.test(t)) return 8;
  if (/部署|域名|证书|备案|白屏|构建失败|上线|安全体检|备份|迁移演练/.test(t)) return 5;
  if (/规格|SPEC|需求|选题|提示词|AGENTS|权限审批|权限分级/.test(t)) return 3;
  if (/环境|终端|命令|搭建|端口|文件找不到|command not found/.test(t)) return 2;
  if (/幻觉|额度|账号/.test(t)) return 1;
  return 4;
}

const CONCEPT_STEP: Record<string, number> = {
  "concept-2": 1, "concept-3": 1, "concept-4": 1, "concept-5": 1, "concept-7": 1,
  "concept-10": 1, "concept-11": 3, "concept-12": 1, "concept-13": 3, "concept-16": 2,
  "concept-17": 5, "concept-18": 5, "concept-19": 2, "concept-20": 2, "concept-21": 6,
  "concept-22": 3, "concept-23": 7, "concept-24": 7, "concept-29": 5, "concept-30": 5,
  "concept-31": 1, "concept-36": 5, "concept-37": 5, "q-c-quota": 1,
  "q-c-vendor-lockin": 1, "q-c-data-migration": 8, "q-c-license": 8, "q-c-moderation": 5,
  "deep-c-worktree": 2, "deep-c-repo-wiki": 1, "deep-c-guardrail": 4,
};

function stepOf(item: Item): number {
  if (OVERRIDES[item.id]) return OVERRIDES[item.id] as number;
  if (item.kind === "tool" && TOOL_OVERRIDES[item.id]) return TOOL_OVERRIDES[item.id] as number;
  if (item.kind === "scenario") return SCENARIO_STEP[item.id] ?? 4;
  if (item.kind === "concept") return CONCEPT_STEP[item.id] ?? keywordStep(item);
  if (item.kind === "template" || item.kind === "trouble") return keywordStep(item);
  if (item.category.startsWith("开发环境与应用架构")) {
    if (item.category.includes("系统要求") || item.category.includes("环境配置") || item.category.includes("从零搭建")) return 2;
    if (item.category.includes("应用架构")) return 3;
    return 4;
  }
  return CATEGORY_STEP[item.category] ?? 4;
}

// 显示标题：去掉后台口径，保留知识本身（id 不变）
const DISPLAY_TITLE: Record<string, string> = {
  "deep-tpl-stage-checklists": "全栈主题验收清单总表（按主题重组）",
  "deep-tpl-selftest-30": "全栈自测表（问题 → 验收动作）",
};
export const displayTitle = (item: Item): string => DISPLAY_TITLE[item.id] ?? item.title;

const LEVEL_ORDER: Record<Level, number> = { "必备": 0, "常用": 1, "进阶": 2, "选修": 3 };
const byLayerThenTitle = (a: Item, b: Item) =>
  LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.title.localeCompare(b.title, "zh");

const itemsInStep = (no: number, kind?: Item["kind"]): Item[] =>
  ALL_ITEMS.filter((i) => stepOf(i) === no && (!kind || i.kind === kind)).sort(byLayerThenTitle);

const themesInStep = (no: number): Item[] => itemsInStep(no, "knowledge");

// ---- 纵深轴：对象互链（显式关系 + 同主题链 + 同步补齐），按对象类型分组 ----
const BUNDLE_PATHS = TOPIC_BUNDLES.map((b) => b.path);

export interface Relations {
  concepts: Item[]; tools: Item[]; scenarios: Item[];
  templates: Item[]; troubles: Item[]; themes: Item[];
  prev: Item | null; next: Item | null;
}

export function relationsOf(item: Item): Relations {
  const explicit = (item.related ?? [])
    .map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i && i.id !== item.id);
  const seen = new Set<string>([item.id, ...explicit.map((i) => i.id)]);
  const words = new Set((item.title + " " + item.tags.join(" "))
    .split(/[\s/·、，：:（）()]+/).filter((w) => w.length >= 2));
  const computed = ALL_ITEMS.filter((i) => !seen.has(i.id)).map((i) => {
    let score = stepOf(i) === stepOf(item) ? 2 : 0;
    const hay = i.title + " " + i.tags.join(" ") + " " + i.summary;
    for (const w of words) if (hay.includes(w)) score += 2;
    if (i.kind !== item.kind) score += 0.5;
    return { i, score };
  }).filter((x) => x.score >= 4).sort((a, b) => b.score - a.score).map((x) => x.i);
  const all = [...explicit, ...computed];
  const pick = (kind: Item["kind"], n: number) => all.filter((i) => i.kind === kind).slice(0, n);

  // 前置 / 下一步：优先同主题学习链，其次同一步的主题顺序
  let prev: Item | null = null;
  let next: Item | null = null;
  for (const path of BUNDLE_PATHS) {
    const idx = path.indexOf(item.id);
    if (idx >= 0) {
      prev = (idx > 0 ? ITEM_BY_ID.get(path[idx - 1] as string) : undefined) ?? null;
      next = ITEM_BY_ID.get(path[idx + 1] ?? "") ?? null;
      break;
    }
  }
  if (!prev && !next && item.kind === "knowledge") {
    const themes = themesInStep(stepOf(item));
    const idx = themes.findIndex((t) => t.id === item.id);
    if (idx >= 0) {
      prev = themes[idx - 1] ?? null;
      next = themes[idx + 1] ?? null;
    }
  }
  return {
    concepts: pick("concept", 5), tools: pick("tool", 5), scenarios: pick("scenario", 4),
    templates: pick("template", 4), troubles: pick("trouble", 4), themes: pick("knowledge", 6),
    prev, next,
  };
}
