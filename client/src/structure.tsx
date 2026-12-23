// 结构优化层（2026-12-21）：系统图谱（知识地图）/ 体系分工 / 产品页边界卡 /
// 社会与商业通识视图 / 学习+经营统一「下一步建议」。
// 定版修正（2026-12-21）：主体是《AI 编程全栈学习指南》——阶段 0–9 骨架、
// AI 方法论贯穿、工具生态支撑、产品与一人公司只是扩展篇；六大能力域降为
// 扩展篇内部小图，不再作全站总地图。不新增条目，深链接锚点不变。
// 不新增一级导航：图谱与分工在蓝图页，通识是产品页标签，
// 下一步建议同时出现在我的进度与工作台总览（同一规则引擎，学习弱项优先）。
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import type { Item } from "./data";
import { GUIDE_STAGES } from "./guide";
import { DEEP_STAGE_NOS, QUIZ_BANK, STAGE_META } from "./learning-data";
import { STAGE_SAMPLES } from "./guide";
import { CheckProgress, CheckRow, isDue, isWrongBook, useLearning } from "./learning";
import { PRODUCT_CHECK_IDS, PRODUCT_STEPS, productCheckIds } from "./product-flow-data";
import { BIZ_SYSTEM_CHECK_IDS, PLAN90, PLAN90_CHECK_IDS } from "./biz-ops-data";
import { maturityLevel } from "./biz-templates-data";
import { SOCIAL_CHECK_IDS, SOCIAL_ITEMS, SOCIAL_TOPICS } from "./social-data";

type Workspace = ApiResponse<typeof api, "getWorkspace">;

// 与 App.tsx stageCheckIds / scripts/check-content.ts 同构（实际渲染清单口径）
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
const ALL_STAGE_CHECK_IDS = GUIDE_STAGES.flatMap((st) => stageCheckIds(st.no));

export const STRUCTURE_SEARCH_ENTRIES = [
  { id: "knowledge-map", title: "AI 编程全栈学习指南 · 系统图谱（知识地图）", hash: "#/blueprint/knowledge-map",
    text: "知识地图 系统图谱 总地图 AI编程全栈学习指南 阶段0-9 主体骨架 贯穿层 AI方法论 支撑层 工具生态 扩展篇 产品与一人公司 辅助层 百科进度 六大能力域 技术生产力 产品创造力 市场经营力 社会与商业通识 个人运营系统 反馈修正系统 能力地图 一人公司能力系统" },
  { id: "how-to-use", title: "怎么用这套体系（阶段是主路径，其余贯穿/支撑/扩展/速查）", hash: "#/blueprint/how-to-use",
    text: "怎么用 体系分工 阶段是主路径 其余贯穿支撑扩展速查 知识域是地图 导航是入口 百科速查 工作台实践 模板自动化标准化 工具认识选择管理" },
  { id: "next-steps", title: "下一步建议（学习弱项优先，经营逾期置顶）", hash: "#/mine",
    text: "下一步建议 下一步 学习弱项优先 经营异常 经营逾期置顶 统一建议 转行动清单 补学阶段" },
  { id: "boundary", title: "产品 19 步与出海十系统边界", hash: "#/product",
    text: "边界 19步 十系统 区别 项目流程 经营系统 90天时间表 工作台真实数据 模板自动化标准化" },
];

// ---------- 1) 系统图谱（知识地图）：主体 0–9 + 贯穿 + 支撑 + 扩展篇 + 辅助 ----------
// 六大能力域只作扩展篇内部小图（domains 数据），不再与主体并列等重。
interface Domain {
  name: string; solves: string;
  modules: { label: string; hash: string }[];
  io: string; progress: string;
}
export function KnowledgeMap() {
  const { checks, quizzes, navigateHash } = useLearning();
  const ws = useQuery({ queryKey: ["workspace"], queryFn: () => api.getWorkspace({}) });
  const doneOf = (ids: string[]) => ids.filter((id) => checks.get(id)).length;
  const knownQuizzes = [...quizzes.values()].filter((r) => QUIZ_BANK.has(r.quizId));
  const due = knownQuizzes.filter(isDue).length;
  const wrong = knownQuizzes.filter(isWrongBook).length;
  const projects = (ws.data?.projects ?? []).filter((p) => !p.archived);
  const project = projects[0];
  const maturity = project
    ? maturityLevel(new Set((ws.data?.automationChecks ?? [])
        .filter((c) => c.projectId === project.id && c.done).map((c) => c.checkId)))
    : null;
  const domains: Domain[] = [
    {
      name: "技术生产力", solves: "会不会做：从计算机地基到 AI 产品工程",
      modules: [
        { label: "阶段 0–9 学习路线", hash: "#/stage/0" },
        { label: "AI 方法论（贯穿）", hash: "#/method" },
        { label: "工具生态（认识工具）", hash: "#/tools" },
      ],
      io: "输入：入学诊断与验证关口 → 输出：能独立做出的产品能力，交给产品创造力",
      progress: `阶段清单 ${doneOf(ALL_STAGE_CHECK_IDS)}/${ALL_STAGE_CHECK_IDS.length}`,
    },
    {
      name: "产品创造力", solves: "做得对不对：单个产品从想法到上线收费",
      modules: [
        { label: "产品生产 19 步", hash: "#/product" },
        { label: "场景方案与商业模板", hash: "#/product" },
        { label: "经营模板库", hash: "#/product/tpl-templates" },
      ],
      io: "输入：技术能力与验证信号 → 输出：上线可收费的产品，交给市场经营力",
      progress: `19 步打卡 ${doneOf(PRODUCT_CHECK_IDS)}/${PRODUCT_CHECK_IDS.length}`,
    },
    {
      name: "市场经营力", solves: "能不能长期经营：获客、转化、收款、客服的系统",
      modules: [
        { label: "出海经营十系统", hash: "#/product/ops-mode" },
        { label: "三档工具组合（选择工具）", hash: "#/product/ops-tools" },
        { label: "全球收款决策树", hash: "#/product/ops-pay" },
        { label: "获客实验 / CRM", hash: "#/product/ws-experiments" },
      ],
      io: "输入：已上线产品 → 输出：持续收入与客户数据，反哺定位与定价",
      progress: `十系统打卡 ${doneOf(BIZ_SYSTEM_CHECK_IDS)}/${BIZ_SYSTEM_CHECK_IDS.length}`,
    },
    {
      name: "社会与商业通识", solves: "判断对不对：单位经济、心理、法律、财务、平台规则",
      modules: SOCIAL_TOPICS.slice(0, 4).map((t) => ({
        label: t.name, hash: `#/product/soc-${t.id}`,
      })).concat([{ label: "全部八主题 →", hash: "#/product/soc-unit-economics" }]),
      io: "贯穿判断层：为产品定价、获客投放、合同财务与平台依赖提供判断框架",
      progress: `通识行动打卡 ${doneOf(SOCIAL_CHECK_IDS)}/${SOCIAL_CHECK_IDS.length}（独立口径）`,
    },
    {
      name: "个人运营系统", solves: "跑不跑得动：时间表、真实数据与重复动作标准化",
      modules: [
        { label: "90 天计划", hash: "#/product/ops-plan90" },
        { label: "我的经营工作台（管理工具与数据）", hash: "#/product/ws-overview" },
        { label: "周复盘 / 月度报告", hash: "#/product/ws-weekly" },
        { label: "模板与自动化", hash: "#/product/tpl-automation" },
      ],
      io: "输入：经营目标 → 输出：周/月数据与行动清单，交给反馈修正",
      progress: `90 天 ${doneOf(PLAN90_CHECK_IDS)}/${PLAN90_CHECK_IDS.length}`
        + (maturity !== null ? ` · 自动化成熟度 L${maturity}` : " · 未建经营项目"),
    },
    {
      name: "反馈修正系统", solves: "下一步改什么：测验、错题与经营数据合并成建议",
      modules: [
        { label: "我的进度（复习/错题）", hash: "#/mine" },
        { label: "统一「下一步建议」", hash: "#/mine" },
        { label: "行动清单", hash: "#/product/tpl-actions" },
      ],
      io: "输入：学习弱项 + 经营异常 → 输出：排序后的下一步，回到学习与经营",
      progress: due > 0 || wrong > 0 ? `复习到期 ${due} 题 · 错题本 ${wrong} 题` : "暂无到期复习，错题本为空",
    },
  ];
  const stageDone = doneOf(ALL_STAGE_CHECK_IDS);
  const layers: { tag: string; name: string; solves: string;
    modules: { label: string; hash: string }[]; progress: string }[] = [
    {
      tag: "贯穿层", name: "AI 方法论",
      solves: "怎样与 AI 协作才做得对：提示与上下文、规格与验收、审查与调试、人机分工。不是独立学科，是每个阶段共用的工作方式。",
      modules: [{ label: "AI 方法论（贯穿每个阶段）", hash: "#/method" }],
      progress: "随阶段学习反复使用，不单独计进度",
    },
    {
      tag: "支撑层", name: "工具生态",
      solves: "用什么杠杆做：工具是杠杆，不是目的。认识 → 选择 → 管理，限量、标复核、讲替代。",
      modules: [
        { label: "工具生态（认识）", hash: "#/tools" },
        { label: "三档工具组合（选择）", hash: "#/product/ops-tools" },
        { label: "我的工具栈（管理）", hash: "#/product/ws-tools" },
      ],
      progress: "工具层只查不用背，用到哪一步查哪一步",
    },
  ];
  return (
    <section id="knowledge-map" aria-label="AI 编程全栈学习指南系统图谱（知识地图）"
      className="mt-8 scroll-mt-32 lg:scroll-mt-40 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-6">
      <p className="font-mono2 text-xs text-[var(--dim)]">系统图谱 · 知识地图</p>
      <h3 className="font-display mt-1 text-xl font-bold lg:text-2xl">AI 编程全栈学习指南</h3>
      <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        阶段建能力，方法放大产能，工具提供杠杆，扩展篇完成变现，百科保驾，进度修正。
        主体是阶段 0–9 学习路线，AI 方法论贯穿每个阶段，工具生态在旁支撑；
        产品与一人公司是学成之后的变现出口（扩展篇），百科与进度负责速查和反馈修正。
      </p>
      <p aria-label="系统图谱层级" className="mt-3 flex flex-wrap items-center gap-1.5 text-sm font-semibold">
        {["主体 · 阶段 0–9", "贯穿层 · AI 方法论", "支撑层 · 工具生态", "扩展篇 · 产品与一人公司", "辅助层 · 百科与进度"].map((n, i) => (
          <span key={n} className={i === 0
            ? "rounded-full bg-[var(--accent)] px-3 py-1 text-[var(--on-accent)]"
            : "rounded-full bg-[var(--accent-soft)] px-3 py-1"}>{n}</span>
        ))}
      </p>

      {/* 主体：阶段 0–9，视觉中心 */}
      <div className="mt-4 rounded-2xl border-2 border-[var(--accent)] bg-[var(--bg)] p-4 lg:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-display text-lg font-bold lg:text-xl">主体骨架 · 阶段 0–9 学习路线</h4>
          <p role="status" className="text-sm font-semibold">
            阶段清单 {stageDone}/{ALL_STAGE_CHECK_IDS.length}
            {due > 0 || wrong > 0 ? ` · 复习到期 ${due} 题 · 错题本 ${wrong} 题` : ""}
          </p>
        </div>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          会不会做，看这里：环境与基础 → 网页 → 前端 → 后端与数据 → 检索 → 文档处理 →
          部署 → 工程与 AI 产品 → 运营可靠性。每阶段统一闭环：目标 → 小节 → 清单打卡 →
          测验 → 错题复习 → 阶段产出。点任一阶段直达。
        </p>
        <ol className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
          {GUIDE_STAGES.map((st) => {
            const ids = stageCheckIds(st.no);
            const done = doneOf(ids);
            return (
              <li key={st.no}>
                <button type="button" onClick={() => navigateHash(`#/stage/${st.no}`)}
                  aria-label={`系统图谱主体：进入阶段 ${st.no} ${st.title}，清单 ${done}/${ids.length}`}
                  className="block h-full w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left hover:border-[var(--accent)]">
                  <span className="flex items-center gap-2">
                    <span className="font-mono2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]">{st.no}</span>
                    <span className="font-mono2 ml-auto text-xs text-[var(--dim)]">{done}/{ids.length}</span>
                  </span>
                  <span className="mt-1.5 block text-sm font-semibold leading-snug">{st.title}</span>
                  <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[var(--surface2)]">
                    <span className="block h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${ids.length ? Math.round((done / ids.length) * 100) : 0}%` }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* 贯穿层 + 支撑层 */}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {layers.map((l) => (
          <article key={l.name} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="font-mono2 text-xs text-[var(--dim)]">{l.tag}</p>
            <h4 className="font-display mt-0.5 text-lg font-bold">{l.name}</h4>
            <p className="mt-1 text-sm leading-6">{l.solves}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {l.modules.map((m) => (
                <button key={m.label} type="button" onClick={() => navigateHash(m.hash)}
                  aria-label={`系统图谱${l.tag}：进入${m.label}`}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-medium hover:border-[var(--accent)]">
                  {m.label} →
                </button>
              ))}
            </div>
            <p role="status" className="mt-2 text-[13px] font-semibold">{l.progress}</p>
          </article>
        ))}
      </div>

      {/* 扩展篇：产品与一人公司，六大能力域降为内部小图 */}
      <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <p className="font-mono2 text-xs text-[var(--dim)]">扩展篇 · 能力学成之后的变现出口</p>
        <h4 className="font-display mt-0.5 text-lg font-bold">产品与一人公司</h4>
        <p className="mt-1 max-w-4xl text-sm leading-6">
          做出来之后怎样变成收入：产品生产 19 步、出海经营十系统、社会与商业通识、
          我的经营工作台、模板与自动化。价值链（问题 → 价值 → 构建 → 触达 → 信任 →
          交换 → 交付 → 反馈 → 标准化 → 资产）只在扩展篇内部成立，不与阶段主线并列。
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            { label: "产品生产 19 步", hash: "#/product" },
            { label: "出海经营十系统", hash: "#/product/ops-mode" },
            { label: "社会与商业通识", hash: "#/product/soc-unit-economics" },
            { label: "我的经营工作台", hash: "#/product/ws-overview" },
            { label: "模板与自动化", hash: "#/product/tpl-templates" },
          ].map((m) => (
            <button key={m.label} type="button" onClick={() => navigateHash(m.hash)}
              aria-label={`系统图谱扩展篇：进入${m.label}`}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-medium hover:border-[var(--accent)]">
              {m.label} →
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold">扩展篇内部小图 · 六大能力域（只在扩展篇内看分工）</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {domains.map((d) => (
            <article key={d.name} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <h5 className="font-display font-bold">{d.name}</h5>
              <p className="mt-0.5 text-[13px] leading-5 text-[var(--dim)]">{d.solves}</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {d.modules.map((m) => (
                  <button key={m.label} type="button" onClick={() => navigateHash(m.hash)}
                    aria-label={`扩展篇小图 ${d.name}：进入${m.label}`}
                    className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:border-[var(--accent)]">
                    {m.label} →
                  </button>
                ))}
              </div>
              <p role="status" className="mt-1.5 text-xs font-semibold">当前进度：{d.progress}</p>
            </article>
          ))}
        </div>
      </div>

      {/* 辅助层 */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
          <p className="font-mono2 text-xs text-[var(--dim)]">辅助层</p>
          <h4 className="font-display mt-0.5 font-bold">百科与进度</h4>
          <p className="mt-0.5 text-sm leading-6 text-[var(--dim)]">
            概念百科、场景方案、排错手册负责速查（遇到再查，不必通读）；
            我的进度与下一步建议负责反馈修正，学习弱项优先于经营异常。
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => navigateHash("#/encyclopedia")}
            aria-label="系统图谱辅助层：进入百科速查"
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-medium hover:border-[var(--accent)]">
            百科速查 →
          </button>
          <button type="button" onClick={() => navigateHash("#/mine")}
            aria-label="系统图谱辅助层：进入我的进度与下一步建议"
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-medium hover:border-[var(--accent)]">
            我的进度 · 下一步建议 →
          </button>
        </div>
      </div>
    </section>
  );
}

// ---------- 2) 分类分工显性化 ----------
export function HowToUse() {
  const { navigateHash } = useLearning();
  const rows: [string, string, string, string][] = [
    ["阶段 0–9 = 主路径", "按顺序学", "不知道先学什么时从这里走，清单验收再进下一阶段", "#/stage/0"],
    ["12 知识域 = 地图", "看全貌", "条目按学科归域，看自己缺哪一块；同一知识在阶段与知识域出现是分工不是重复", "#/blueprint/knowledge-map"],
    ["主导航 = 入口", "按场景进", "蓝图/全栈/阶段/方法/工具/产品/百科/进度，按你现在要做的事选门", "#/blueprint"],
    ["百科排错 = 速查", "遇到再查", "不懂的词、报错、现成模板，查完就走，不必通读", "#/encyclopedia"],
    ["工作台 = 实践", "用到自己项目", "知识落到你的真实项目：竞品、工具栈、实验、CRM、周复盘", "#/product/ws-overview"],
    ["模板与自动化 = 标准化", "重复动作标准化", "把做过三次的事变成模板、清单与自动流程，生成行动", "#/product/tpl-templates"],
  ];
  return (
    <section id="how-to-use" aria-label="怎么用这套体系"
      className="mt-8 scroll-mt-32 lg:scroll-mt-40 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
      <h3 className="font-display text-xl font-bold lg:text-2xl">怎么用这套体系：三套分类，各管一件事</h3>
      <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        阶段是主路径，其余皆为贯穿、支撑、扩展或速查。
        阶段按学习顺序、知识域按学科、导航按使用场景——三套分类同时存在是因为问题不同。
        记住分工就不会迷路：
      </p>
      <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(([title, how, desc, hash]) => (
          <button key={title} type="button" onClick={() => navigateHash(hash)}
            aria-label={`${title}：${how}`}
            className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-left hover:border-[var(--accent)]">
            <span className="font-display block font-bold">{title}</span>
            <span className="mt-0.5 block text-sm font-semibold text-[var(--accent)]">{how}</span>
            <span className="mt-1 block text-sm leading-6 text-[var(--dim)]">{desc}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-[15px] leading-7">
        工具内容分三层，别看成三份名单：
        <button type="button" onClick={() => navigateHash("#/tools")}
          aria-label="工具生态：认识工具" className="mx-1 font-semibold text-[var(--accent)] underline">
          工具生态 = 认识</button>→
        <button type="button" onClick={() => navigateHash("#/product/ops-tools")}
          aria-label="三档工具组合：选择工具" className="mx-1 font-semibold text-[var(--accent)] underline">
          三档工具组合 = 选择</button>→
        <button type="button" onClick={() => navigateHash("#/product/ws-tools")}
          aria-label="我的工具栈：管理工具" className="mx-1 font-semibold text-[var(--accent)] underline">
          我的工具栈 = 管理</button>
        （订阅、成本与续费）。
      </p>
    </section>
  );
}

// ---------- 3) 产品页边界卡 + 跨层交叉引用 ----------
export type ProductBoundaryTab =
  | "flow" | "ops" | "tools" | "pay" | "plan90" | "workspace" | "templates" | "social";
const BOUNDARY: Record<ProductBoundaryTab, { title: string; body: string }> = {
  flow: { title: "边界：19 步 = 单个产品的项目流程",
    body: "回答「这个产品从想法到上线收费，每一步做什么、产出什么」。它是一次性的项目流水线；产品上线后长期怎么经营，看出海经营十系统。" },
  ops: { title: "边界：十系统 = 公司长期经营系统",
    body: "回答「这家公司长期靠什么运转」：市场、产品、获客、转化、收款、客服、自动化、财务合规缺哪补哪。单个产品怎么做出来，看产品生产 19 步。" },
  tools: { title: "边界：工具组合 = 选型推荐（选择层）",
    body: "按经营阶段推荐组合与预算带。认识工具全景去工具生态；你实际订阅的成本与续费在工作台「工具栈与预算」管理。" },
  pay: { title: "边界：全球收款决策树 = 收款路径选择",
    body: "按主体/产品/客户国家选网关、MoR、多币种账户或平台代收。跑通收款是 19 步第 13 步，长期对账与合规在十系统「财务与合规」。" },
  plan90: { title: "边界：90 天计划 = 十系统的时间表",
    body: "把十系统落到 90 天四阶段打卡：先基础设施、再产品与交易、再获客、最后自动化。它不是新知识，是排期与验收。" },
  workspace: { title: "边界：工作台 = 你的真实数据记录",
    body: "这里存你自己的项目、竞品、工具栈、实验、CRM 与周复盘，与学习进度分开保存。知识在 19 步与十系统，数据在这里，行动在模板与自动化生成。" },
  templates: { title: "边界：模板与自动化 = 标准化与生成行动",
    body: "把重复动作变成可复用模板与自动流程，并从经营数据生成行动清单与月度报告。先有工作台数据，这里产出的行动才有依据。" },
  social: { title: "边界：社会与商业通识 = 判断层",
    body: "单位经济、消费者心理、沟通谈判、法律制度、财务、组织外包、平台规则、个人经营——不替代 19 步与十系统的操作，而是给每一步操作提供判断框架。" },
};
const CROSS_REFS: { theme: string; project: string; projectHash: string; ops: string; opsHash: string }[] = [
  { theme: "市场", project: "19 步第 2–3 步：访谈验证与竞品定位（这个产品有人要吗）",
    projectHash: "#/product/pf-step-interview", ops: "十系统 1 市场研究（持续跟踪市场与竞品变化）",
    opsHash: "#/product/ops-sys-research" },
  { theme: "获客", project: "19 步第 14 步：上线冷启动获客（第一批用户从哪来）",
    projectHash: "#/product/pf-step-growth", ops: "十系统 5 海外获客（长期渠道组合与成本控制）",
    opsHash: "#/product/ops-sys-acquisition" },
  { theme: "支付", project: "19 步第 13 步：跑通支付收款（能收第一笔钱）",
    projectHash: "#/product/pf-step-payment", ops: "十系统 7 支付与交付（权益、续费、退款的长期运营）",
    opsHash: "#/product/ops-sys-payment" },
  { theme: "客服", project: "19 步第 17 步：客服与退款 SOP（上线即能处理问题）",
    projectHash: "#/product/pf-step-support", ops: "十系统 8 客户服务（三级体系与知识库沉淀）",
    opsHash: "#/product/ops-sys-support" },
  { theme: "财务", project: "19 步第 18 步：财务法务（定价、记账、合规起步）",
    projectHash: "#/product/pf-step-finance-legal", ops: "十系统 10 财务与合规（月度对账与长期合规）",
    opsHash: "#/product/ops-sys-finance" },
];
export function BoundaryCard({ tab }: { tab: ProductBoundaryTab }) {
  const { navigateHash } = useLearning();
  const b = BOUNDARY[tab];
  return (
    <div aria-label={b.title} className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4">
      <p className="font-display font-bold">{b.title}</p>
      <p className="mt-1 max-w-4xl text-sm leading-6">{b.body}</p>
      {(tab === "flow" || tab === "ops") && (
        <div className="mt-3">
          <p className="text-sm font-semibold">重叠主题在两层的不同问法（点开对照）：</p>
          <ul className="mt-1.5 space-y-1.5">
            {CROSS_REFS.map((r) => (
              <li key={r.theme} className="flex flex-wrap items-center gap-1.5 text-sm leading-6">
                <span className="font-semibold">{r.theme}：</span>
                <button type="button" onClick={() => navigateHash(r.projectHash)}
                  aria-label={`交叉引用 ${r.theme} 项目层：${r.project}`}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-left hover:border-[var(--accent)]">
                  {r.project} →
                </button>
                <span aria-hidden="true" className="text-[var(--dim)]">↔</span>
                <button type="button" onClick={() => navigateHash(r.opsHash)}
                  aria-label={`交叉引用 ${r.theme} 经营层：${r.ops}`}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-left hover:border-[var(--accent)]">
                  {r.ops} →
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ---------- 4) 社会与商业通识视图 ----------
const TOPIC_PREFIX: Record<string, string> = {
  "unit-economics": "soc-unit-", "consumer-psychology": "soc-psych-",
  communication: "soc-comm-", "law-institutions": "soc-law-",
  "finance-basics": "soc-fin-", "org-outsourcing": "soc-org-",
  "platform-rules": "soc-plat-", "personal-ops": "soc-personal-",
};
export function SocialView(props: {
  anchor: string | null;
  renderItems: (items: Item[]) => ReactNode;
}) {
  const { checks, navigateHash } = useLearning();
  const activeId = props.anchor?.startsWith("soc-")
    ? props.anchor.slice(4) : SOCIAL_TOPICS[0]?.id;
  const done = SOCIAL_CHECK_IDS.filter((id) => checks.get(id)).length;
  return (
    <div className="mt-6">
      <p className="max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        一人公司的判断层：八个主题，每主题核心概念、判断框架、常见误区、应用与行动清单。
        条目可收藏、加入清单、标记掌握；行动打卡服务端保存，单独统计
        （已打卡 {done}/{SOCIAL_CHECK_IDS.length}），不并入阶段/产品/经营进度分母。
        法律与税务内容为通识，非专业意见。
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="社会与商业通识主题">
        {SOCIAL_TOPICS.map((t) => (
          <button key={t.id} type="button" aria-pressed={activeId === t.id}
            aria-label={`社会与商业通识主题：${t.name}`}
            onClick={() => navigateHash(`#/product/soc-${t.id}`)}
            className={`rounded-full px-3.5 py-2 text-sm ${activeId === t.id
              ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
              : "border border-[var(--border)] bg-[var(--surface)]"}`}>
            {t.name}
          </button>
        ))}
      </div>
      {SOCIAL_TOPICS.filter((t) => t.id === activeId).map((t) => {
        const items = SOCIAL_ITEMS.filter((i) => i.id.startsWith(TOPIC_PREFIX[t.id] ?? "soc-"));
        const checkIds = t.checklist.map((_, i) => `soc-check-${t.id}-${i + 1}`);
        return (
          <section key={t.id} id={`soc-${t.id}`} aria-label={`社会与商业通识：${t.name}`}
            className="mt-5 scroll-mt-32 lg:scroll-mt-40">
            <h3 className="font-display text-2xl font-bold">{t.name}</h3>
            <p className="mt-1 text-[15px] font-semibold">{t.question}</p>
            <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{t.intro}</p>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="font-display font-bold">判断框架</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-7">
                  {t.framework.map((f) => <li key={f}>{f}</li>)}
                </ol>
                <p className="mt-3 text-sm font-semibold">与现有模块互链：</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {t.links.map((l) => (
                    <button key={l.hash + l.label} type="button" onClick={() => navigateHash(l.hash)}
                      aria-label={`通识互链：${l.label}`}
                      className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-semibold">
                      {l.label} →
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="font-display font-bold">行动清单（打卡保存）</p>
                <div className="mt-2 space-y-1.5">
                  {t.checklist.map((c, i) => (
                    <CheckRow key={c} checkId={checkIds[i] as string} stageNo={-1}
                      title={c} badge="通识行动" />
                  ))}
                </div>
                <CheckProgress ids={checkIds} label={`${t.name}已打卡`} />
              </div>
            </div>
            <h4 className="font-display mt-6 text-xl font-bold">{t.name}条目（{items.length} 条）</h4>
            {props.renderItems(items)}
          </section>
        );
      })}
    </div>
  );
}

// ---------- 5) 统一「下一步建议」：学习 + 经营 ----------
interface NextStep {
  key: string; title: string; basis: string; hash: string; goLabel: string;
  actionTitle: string; source: "manual" | "crm" | "renewal" | "experiment"
    | "weekly" | "automation" | "plan90" | "budget" | "competitor";
  module: string; priority: "high" | "medium" | "low";
}
function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function buildNextSteps(args: {
  checks: Map<string, boolean>;
  quizzes: Map<string, { quizId: string; stageNo: number; wrongCount: number; streak: number; dueAt: number | null }>;
  profile: { profile: string } | null;
  ws: Workspace | undefined;
  projectId?: string;
}): { steps: NextStep[]; projectId: string | null } {
  const { checks, quizzes, profile, ws } = args;
  const steps: NextStep[] = [];
  const projects = (ws?.projects ?? []).filter((p) => !p.archived);
  const project = projects.find((p) => p.id === args.projectId) ?? projects[0] ?? null;
  const mine = <T extends { projectId: string }>(rows: T[] | undefined) =>
    project ? (rows ?? []).filter((r) => r.projectId === project.id) : [];
  const today = todayStr();

  // 学习信号
  const known = [...quizzes.values()].filter((r) => QUIZ_BANK.has(r.quizId));
  const due = known.filter((r) => r.dueAt !== null && r.dueAt <= Date.now());
  const wrong = known.filter((r) => r.wrongCount > 0 && r.streak < 2);
  if (due.length > 0) steps.push({
    key: "learn-review", title: `先复习：${due.length} 题已到期`,
    basis: "间隔复习到期不答，错题会反复错；正式作答才计连对与移出错题本。",
    hash: "#/mine", goLabel: "去复习队列", actionTitle: `复习 ${due.length} 道到期题`,
    source: "manual", module: "learning", priority: "high",
  });
  const wrongByStage = new Map<number, number>();
  for (const r of wrong) wrongByStage.set(r.stageNo, (wrongByStage.get(r.stageNo) ?? 0) + 1);
  const topWrong = [...wrongByStage.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topWrong && topWrong[1] >= 2) {
    const st = GUIDE_STAGES[topWrong[0]];
    steps.push({
      key: `learn-wrong-${topWrong[0]}`,
      title: `补学阶段 ${topWrong[0]}${st ? ` · ${st.title}` : ""}（错题集中 ${topWrong[1]} 题）`,
      basis: "错题集中在同一阶段，说明该阶段概念没打通，补小节比刷题有效。",
      hash: `#/stage/${topWrong[0]}`, goLabel: "去补学", actionTitle: `补学阶段 ${topWrong[0]} 并重答错题`,
      source: "manual", module: "learning", priority: "high",
    });
  }

  // 经营信号（逾期优先）
  const openActions = mine(ws?.bizActions).filter((a) => a.status !== "done");
  const overdueActions = openActions.filter((a) => a.dueDate && a.dueDate < today);
  if (overdueActions.length > 0) steps.push({
    key: "biz-actions-overdue", title: `行动清单 ${overdueActions.length} 条已逾期，先清逾期`,
    basis: `如「${overdueActions[0]?.title ?? ""}」；已逾期，故置顶于学习建议之前——逾期行动不清，新建议只会堆积。`,
    hash: "#/product/tpl-actions", goLabel: "去行动清单",
    actionTitle: "清理逾期行动清单", source: "manual", module: "actions", priority: "high",
  });
  const contacts = mine(ws?.contacts);
  const overdue = contacts.filter((c) =>
    c.nextFollowUp && c.nextFollowUp < today && c.stage !== "won" && c.stage !== "lost");
  if (overdue.length > 0) steps.push({
    key: "biz-crm-overdue", title: `处理 ${overdue.length} 个逾期 CRM 跟进`,
    basis: `最久的 ${overdue[0]?.name ?? ""} 原定 ${overdue[0]?.nextFollowUp ?? ""}，已逾期，故置顶于学习建议之前——逾期越久线索越凉。`,
    hash: "#/product/ws-crm", goLabel: "去 CRM", actionTitle: `跟进 ${overdue.length} 个逾期客户`,
    source: "crm", module: "crm", priority: "high",
  });
  const tools = mine(ws?.tools);
  const renewals = tools.filter((t) => t.status !== "stopped" && t.renewalDate
    && t.renewalDate >= today
    && (Date.parse(t.renewalDate) - Date.parse(today)) / 86400000 <= 14);
  if (renewals.length > 0) steps.push({
    key: "biz-renewal", title: `${renewals.length} 个工具 14 天内续费，先确认还在用`,
    basis: `最近 ${renewals[0]?.name ?? ""} ${renewals[0]?.renewalDate ?? ""} 续费；僵尸订阅直接吃掉毛利。`,
    hash: "#/product/ws-tools", goLabel: "看工具栈", actionTitle: "核对临近续费工具是否保留",
    source: "renewal", module: "tools", priority: "medium",
  });
  const usdMonthly = tools.filter((t) => t.currency === "USD" && t.status !== "stopped")
    .reduce((n, t) => n + (t.cycle === "yearly" ? t.cost / 12 : t.cycle === "monthly" ? t.cost : 0), 0);
  const cap = project?.monthlyBudgetCap ?? null;
  if (project && cap !== null && usdMonthly > cap) steps.push({
    key: "biz-budget", title: `工具月成本 USD ${usdMonthly.toFixed(0)} 已超预算上限 USD ${cap}`,
    basis: "超支先砍停用与重复订阅，再谈新增工具；预算是给未来的自己划的红线。",
    hash: "#/product/ws-tools", goLabel: "看工具栈", actionTitle: "砍停用/重复工具回到预算内",
    source: "budget", module: "tools", priority: "high",
  });
  const experiments = mine(ws?.experiments);
  const noConclusion = experiments.filter((e) =>
    (e.status === "done" || e.status === "stopped") && !e.conclusion);
  if (noConclusion.length > 0) steps.push({
    key: "biz-exp-conclusion", title: `${noConclusion.length} 个已结束实验还没写结论`,
    basis: `如「${noConclusion[0]?.name ?? ""}」：没结论的实验等于白花钱，补结论决定继续还是砍掉。`,
    hash: "#/product/ws-experiments", goLabel: "补实验结论", actionTitle: "给已结束实验补结论",
    source: "experiment", module: "experiments", priority: "medium",
  });
  const price = project?.priceAmount ?? null;
  const cacBad = price !== null && price > 0
    ? experiments.find((e) => e.paid > 0 && e.spend / e.paid > price) : undefined;
  if (cacBad && price !== null) steps.push({
    key: "biz-cac", title: `实验「${cacBad.name}」CAC 高于售价，先停投放修单位经济`,
    basis: `CAC 约 ${(cacBad.spend / cacBad.paid).toFixed(0)} > 售价 ${price}，单客毛利必为负；先修留存/定价/落地页，见社会通识「单位经济」。`,
    hash: "#/product/soc-unit-economics", goLabel: "看单位经济", actionTitle: `复盘实验「${cacBad.name}」CAC 过高原因`,
    source: "experiment", module: "experiments", priority: "high",
  });
  const weekly = mine(ws?.weekly).sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  const lastWeek = weekly[weekly.length - 1];
  if (project && (!lastWeek
    || (Date.parse(today) - Date.parse(lastWeek.weekStart)) / 86400000 > 7)) steps.push({
    key: "biz-weekly", title: lastWeek ? `周复盘停在 ${lastWeek.weekStart}，补上本周` : "填第一周运营复盘",
    basis: "没有周数据，月报与下一步建议都失去依据；数据为 0 也记完成与问题。",
    hash: "#/product/ws-weekly", goLabel: "填周复盘", actionTitle: "补本周运营复盘",
    source: "weekly", module: "weekly", priority: "medium",
  });
  const maturity = project
    ? maturityLevel(new Set(mine(ws?.automationChecks)
        .filter((c) => c.done).map((c) => c.checkId))) : null;
  const hasBizData = experiments.length + contacts.length + weekly.length > 0;
  if (project && maturity === 0 && hasBizData) steps.push({
    key: "biz-automation", title: "自动化成熟度 L0：先把一件重复事模板化",
    basis: "已有经营数据却全靠手工：从 FAQ、CRM 提醒、周报汇总里挑一件做成模板/自动流程。",
    hash: "#/product/tpl-automation", goLabel: "看自动化清单", actionTitle: "完成一项自动化成熟度打卡",
    source: "automation", module: "automation", priority: "low",
  });
  const plan90Next = PLAN90.find((ph) =>
    ph.tasks.some((_, i) => !checks.get(`ops90-${ph.id}-${i + 1}`)));
  const plan90Done = PLAN90_CHECK_IDS.filter((id) => checks.get(id)).length;
  if (plan90Next && plan90Done > 0) steps.push({
    key: "biz-plan90", title: `90 天计划下一项：${plan90Next.days}「${plan90Next.name}」`,
    basis: `已打卡 ${plan90Done}/${PLAN90_CHECK_IDS.length}；本阶段目标：${plan90Next.goal}`,
    hash: `#/product/ops90-${plan90Next.id}`, goLabel: "去 90 天计划",
    actionTitle: `推进 90 天计划 ${plan90Next.days} ${plan90Next.name}`,
    source: "plan90", module: "plan90", priority: "medium",
  });

  // 学习推进（清单未完）
  const incomplete = GUIDE_STAGES
    .map((st) => ({ st, ids: stageCheckIds(st.no) }))
    .map((x) => ({ ...x, done: x.ids.filter((id) => checks.get(id)).length }))
    .filter((x) => x.done < x.ids.length);
  const nextStage = incomplete.find((x) => x.done > 0) ?? incomplete[0];
  const pfNext = PRODUCT_STEPS.find((s) => productCheckIds(s).some((id) => !checks.get(id)));
  const pfDone = PRODUCT_CHECK_IDS.filter((id) => checks.get(id)).length;
  if (pfNext && pfDone > 0 && pfDone < PRODUCT_CHECK_IDS.length) steps.push({
    key: "learn-product", title: `继续产品 19 步第 ${pfNext.no} 步 · ${pfNext.title}`,
    basis: `产品打卡 ${pfDone}/${PRODUCT_CHECK_IDS.length}；本步目标：${pfNext.goal}`,
    hash: `#/product/pf-step-${pfNext.id}`, goLabel: "继续 19 步",
    actionTitle: `推进产品流程第 ${pfNext.no} 步 ${pfNext.title}`,
    source: "manual", module: "product", priority: "medium",
  });
  if (nextStage) steps.push({
    key: `learn-stage-${nextStage.st.no}`,
    title: `继续阶段 ${nextStage.st.no} · ${nextStage.st.title}（清单 ${nextStage.done}/${nextStage.ids.length}）`,
    basis: "阶段是主路径：清单全过再进下一阶段，弱项会在测验里暴露。",
    hash: `#/stage/${nextStage.st.no}`, goLabel: "去阶段学习",
    actionTitle: `推进阶段 ${nextStage.st.no} 清单`,
    source: "manual", module: "learning", priority: "low",
  });

  // 起步建议（无数据时）
  if (!profile) steps.push({
    key: "start-diagnosis", title: "先做入学诊断，定你的起始阶段",
    basis: "还没做诊断：4 题分流零基础/会一点/产品型/工程型，避免从错的地方学起。",
    hash: "#/blueprint/blueprint-diagnosis", goLabel: "做入学诊断",
    actionTitle: "完成入学诊断", source: "manual", module: "learning", priority: "medium",
  });
  if (!project) steps.push({
    key: "start-project", title: "建你的第一个经营项目",
    basis: "工作台还没有项目：建项目后，工具预算、实验、CRM 与周复盘的建议才会按你的真实数据生成。",
    hash: "#/product/ws-project", goLabel: "建经营项目",
    actionTitle: "创建第一个经营项目", source: "manual", module: "workspace", priority: "medium",
  });
  // 定版排序：主体优先——学习弱项（错题、复习到期、阶段未完成、入学诊断）
  // 默认排在经营异常之前；经营项已逾期（逾期行动/CRM）例外置顶，依据里写明原因。
  const laneOf = (s: NextStep) =>
    s.key === "biz-actions-overdue" || s.key === "biz-crm-overdue" ? 0
      : s.key.startsWith("learn-") || s.key === "start-diagnosis" ? 1 : 2;
  const prio = { high: 0, medium: 1, low: 2 } as const;
  steps.sort((a, b) => laneOf(a) - laneOf(b) || prio[a.priority] - prio[b.priority]);
  return { steps: steps.slice(0, 6), projectId: project?.id ?? null };
}

export function NextSteps(props: { projectId?: string; compact?: boolean }) {
  const { checks, quizzes, profile, navigateHash } = useLearning();
  const qc = useQueryClient();
  const ws = useQuery({ queryKey: ["workspace"], queryFn: () => api.getWorkspace({}) });
  const [notice, setNotice] = useState("");
  const [added, setAdded] = useState<Set<string>>(new Set());
  const { steps, projectId } = buildNextSteps({
    checks, quizzes, profile, ws: ws.data, projectId: props.projectId,
  });
  const toActions = useMutation({
    mutationFn: (list: NextStep[]) => api.addBizActions({
      projectId: projectId ?? "",
      actions: list.map((s) => ({
        source: s.source, sourceKey: `nextstep-${s.key}`, title: s.actionTitle,
        priority: s.priority, dueDate: "", status: "todo" as const,
        module: s.module, notes: `来自统一「下一步建议」：${s.basis}`,
      })),
    }),
    onSuccess: (r, list) => {
      setAdded((prev) => new Set([...prev, ...list.map((s) => s.key)]));
      setNotice(r.added > 0
        ? `已转入行动清单 ${r.added} 条${r.skipped ? `，${r.skipped} 条已存在跳过（去重）` : ""}。`
        : "这些建议已在行动清单里（去重跳过）。");
      qc.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "转行动失败，请重试。"),
  });
  return (
    <section aria-label="下一步建议（学习与经营统一）"
      className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold">下一步建议（学习 + 经营统一）</h3>
        {projectId && steps.length > 0 && (
          <button type="button" disabled={toActions.isPending}
            onClick={() => toActions.mutate(steps)}
            aria-label="把全部下一步建议转入行动清单（自动去重）"
            className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60">
            全部转行动清单（去重）
          </button>
        )}
      </div>
      <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
        学习弱项（复习到期、错题集中、阶段清单未完）默认优先于经营异常
        （工具超支、实验无结论/CAC 过高、周复盘缺失、自动化低成熟度、90 天下一项）；
        经营项已逾期（逾期行动、逾期 CRM 跟进）例外置顶并在依据中写明。
        每条写明依据；{projectId ? "可一键转行动清单（服务端按来源去重）" : "建经营项目后可一键转行动清单"}。
      </p>
      {ws.isError && (
        <p role="alert" className="mt-2 text-sm text-[var(--coral)]">
          经营数据加载失败，下方只含学习建议。
          <button type="button" onClick={() => ws.refetch()} className="ml-2 underline">重试</button>
        </p>
      )}
      <ol className="mt-3 space-y-2">
        {steps.map((s, i) => (
          <li key={s.key} className="rounded-xl border border-[var(--border)] p-3">
            <span className="flex items-start gap-2">
              <span className={`font-mono2 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                s.priority === "high"
                  ? "bg-[var(--coral)] text-[var(--on-coral)]"
                  : "bg-[var(--accent)] text-[var(--on-accent)]"}`}>{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-6">{s.title}</span>
                <span className="block text-sm leading-6 text-[var(--dim)]">依据：{s.basis}</span>
              </span>
            </span>
            <span className="mt-2 flex flex-wrap gap-1.5 pl-8">
              <button type="button" onClick={() => navigateHash(s.hash)}
                aria-label={`${s.goLabel}：${s.title}`}
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
                {s.goLabel} →
              </button>
              {projectId && (
                <button type="button" disabled={toActions.isPending || added.has(s.key)}
                  onClick={() => toActions.mutate([s])}
                  aria-label={`把建议转入行动清单：${s.actionTitle}`}
                  className="rounded-lg border border-[var(--accent)] px-3 py-1.5 text-sm font-semibold disabled:opacity-60">
                  {added.has(s.key) ? "已转行动 ✓" : "转行动"}
                </button>
              )}
            </span>
          </li>
        ))}
      </ol>
      {notice && <p role="status" className="mt-2 text-sm font-medium">{notice}</p>}
    </section>
  );
}
