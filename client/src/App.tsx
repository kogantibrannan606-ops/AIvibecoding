import {
Component, useCallback, useEffect, useMemo, useRef, useState,
type ComponentType, type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api } from "./api";
import {
ALL_ITEMS, DUAL_STACK_ROWS, FOUR_PIECE_IDS, HARNESS_CAVEATS, HARNESS_DATE,
HOT_CASES, ITEM_BY_ID, KIND_LABEL,
RENAMES, REVIEW_DATE, SAFETY_FRONT_IDS, THREE_PATHS, TOOL_CATS, UPDATE2026_DATE, resolveItemId,
UPDATE_CAVEATS, UPDATE_MAINLINES, SEARCH_MATCH_THRESHOLD, scoreTextMatch, searchTerms,
type Item, type Kind, type Level,
} from "./data";
import { displayTitle, relationsOf } from "./architecture";
import {
GUIDE_ESSENTIAL, GUIDE_HOT_SCENARIOS, GUIDE_STAGES, STAGE_SAMPLES, stageSampleItemIds,
type GuideStage,
} from "./guide";
import type { DeepStage } from "@space/server/content/types";
import type { P1Section } from "@space/server/content/types";
import {
DEEP_STAGE_NOS, ITEM_EXERCISES, P1_SECTION_COUNT, QUIZ_BANK, QUIZ_TOTAL,
STAGE_EXERCISES, STAGE_META, durationLabel,
} from "./learning-data";
import {
CheckProgress, CheckRow, Diagnosis, LearningProvider, PROFILE_PLANS, QuizList, SelfTestList,
formatDue, isDue, isWrongBook, registerNavigation, scrollToAnchor, useLearning,
type LearningState, type ProfileKey, type QuizRecord,
} from "./learning";
import type { SearchExtras } from "./search-extras";
import { loadBundle, type DeepBundle, type P1Bundle } from "./content-store";
// 产品流程视图懒加载（P1 性能）：首屏不打入 19 步展开视图代码，
// 条目数据仍在 ALL_ITEMS 内供搜索与互链（见 DATA-PLAN 包体说明）。
import { PRODUCT_CHECK_IDS, PRODUCT_STEPS, productCheckIds } from "./product-flow-data";
import { BIZ_SEARCH_ENTRIES, PLAN90, PLAN90_CHECK_IDS } from "./biz-ops-data";
import { SOCIAL_CHECK_IDS, SOCIAL_SEARCH_ENTRIES } from "./social-data";
import {
  BoundaryCard, HowToUse, KnowledgeMap, NextSteps, STRUCTURE_SEARCH_ENTRIES, SocialView,
  type ProductBoundaryTab,
} from "./structure";
import type { BizSection } from "./biz-ops";
import {
CANONICAL_TOPICS, GATE_CHECK_IDS, GOVERNANCE_DATE, LAYER_INFO, OFFICIAL_CHECKED_DATE,
STAGE_TASK_CARDS, VALIDATION_GATE, VOLATILE_METHOD, canonicalSearchBoost,
canonicalTopicOf, eraNotesForText, freshnessOf, isCanonicalMain, layerOf,
officialSourcesFor, type FreshLayer,
} from "./governance";

// P2 代码分包：原文大包（正文/资料库/模拟器）懒加载，首屏只打蓝图与条目库；
// 阶段融合/纵深数据在进入阶段页时 dynamic import，搜索索引在首次搜索时加载。
// P3：分包加载失败显式报错并可重试（断网恢复后点重试重新拉取分包），不再白屏/无限等待。
function lazyView<P extends object>(
  factory: () => Promise<{ default: (props: P) => ReactNode }>, label: string,
): (props: P) => ReactNode {
  let cached: ((props: P) => ReactNode) | null = null;
  return function LazyView(props: P) {
    // 注意：cached 是组件函数，必须用初始化器形式，否则 React 会把它当 initializer 调用
    const [Comp, setComp] = useState<((props: P) => ReactNode) | null>(() => cached);
    const [error, setError] = useState(false);
    const [nonce, setNonce] = useState(0);
    useEffect(() => {
      if (Comp) return;
      let cancelled = false;
      setError(false);
      factory()
        .then((m) => { cached = m.default; if (!cancelled) setComp(() => m.default); })
        .catch(() => { if (!cancelled) setError(true); });
      return () => { cancelled = true; };
    }, [Comp, nonce]);
    if (error) {
      return (
        <div role="alert" className="mt-6 rounded-2xl border border-dashed border-[var(--coral)] p-6 text-center">
          <p className="text-sm font-semibold">{label}加载失败</p>
          <p className="mt-1 text-sm text-[var(--dim)]">可能是网络中断。检查网络后点重试，不必刷新整页。</p>
          <button type="button" onClick={() => setNonce((n) => n + 1)}
            aria-label={`重试加载${label}`}
            className="mt-3 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
            重试加载
          </button>
        </div>
      );
    }
    if (!Comp) {
      return (
        <p role="status" className="mt-6 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--dim)]">
          正在加载{label}…
        </p>
      );
    }
    const Loaded = Comp as ComponentType<P>;
    return <Loaded {...props} />;
  };
}
const OriginalStageFull = lazyView<{ stageNo: number }>(() => import("./original-guide").then((m) => ({ default: m.OriginalStageFull })), "原文全文");
const OriginalChecklistQuiz = lazyView<{ stageNo: number }>(() => import("./original-guide").then((m) => ({ default: m.OriginalChecklistQuiz })), "原文清单与测验");
const OriginalSectionById = lazyView<{ stageNo: number; secId: string }>(() => import("./original-guide").then((m) => ({ default: m.OriginalSectionById })), "原文小节");
const BlueprintOriginal = lazyView<{ goStage: (no: number) => void }>(() => import("./original-guide").then((m) => ({ default: m.BlueprintOriginal })), "智能图书馆解构与 10 阶自测");
const LibraryByKind = lazyView<{ kind: "ai-coding" | "ecosystem"; heading: string }>(() => import("./original-guide").then((m) => ({ default: m.LibraryByKind })), "原文资料库");
const WorkflowOriginal = lazyView<Record<string, never>>(() => import("./original-guide").then((m) => ({ default: m.WorkflowOriginal })), "AI 工作流原文");
const SimulatorsOriginal = lazyView<Record<string, never>>(() => import("./original-guide").then((m) => ({ default: m.SimulatorsOriginal })), "互动模拟器");
const TutorReviewerOriginal = lazyView<Record<string, never>>(() => import("./original-guide").then((m) => ({ default: m.TutorReviewerOriginal })), "导师与审查原文");
const Markdown = lazyView<{ text: string }>(() => import("./original-guide").then((m) => ({ default: m.Markdown })), "正文");
const CopyCode = lazyView<{ title: string; language: string; code: string; explanation?: string }>(() => import("./original-guide").then((m) => ({ default: m.CopyCode })), "代码示例");
const EraNotes = lazyView<{ text: string }>(() => import("./original-guide").then((m) => ({ default: m.EraNotes })), "时代注脚");
const ProductFlow = lazyView<{ onOpen: (i: Item) => void; goStage: (no: number) => void; anchor: string | null }>(
  () => import("./product-flow").then((m) => ({ default: m.ProductFlow })), "产品生产流程");
const BizOps = lazyView<{
  section: BizSection; onOpen: (i: Item) => void; goStage: (no: number) => void;
  anchor: string | null; goSection: (s: BizSection) => void;
}>(() => import("./biz-ops").then((m) => ({ default: m.BizOps })), "出海经营系统");
const BizWorkspace = lazyView<{
  anchor: string | null; goSection: (s: BizSection) => void;
}>(() => import("./biz-workspace").then((m) => ({ default: m.BizWorkspace })), "经营工作台");
const BizTemplatesAutomation = lazyView<{ anchor: string | null }>(
  () => import("./biz-automation").then((m) => ({ default: m.BizTemplatesAutomation })), "模板与自动化");
// 全栈总页懒加载：五问框架 + 智答云示例产品的图形化总览，不打进首屏
const FullstackView = lazyView<{ anchor: string | null }>(
  () => import("./fullstack").then((m) => ({ default: m.FullstackView })), "全栈总页");

// 懒组件自带加载/失败重试状态，Lazy 仅保留原有包裹写法
function Lazy({ children }: { children: ReactNode; label?: string }) {
  return <>{children}</>;
}

// P3 错误边界：任何区块渲染失败都显式报错并可重试，不整页白屏。
class ViewErrorBoundary extends Component<
  { children: ReactNode }, { error: Error | null }
> {
  override state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  override render() {
    if (this.state.error) {
      return (
        <div role="alert" className="mt-6 rounded-2xl border border-dashed border-[var(--coral)] p-6 text-center">
          <p className="text-sm font-semibold">这一页加载失败</p>
          <p className="mt-1 text-sm text-[var(--dim)]">
            可能是网络中断或内容分包未拉到。检查网络后重试，学习记录不会丢。
          </p>
          <p className="mt-1 break-all text-xs text-[var(--dim)]">{this.state.error.message}</p>
          <button type="button" onClick={() => this.setState({ error: null })}
            aria-label="重试加载这一页"
            className="mt-3 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
            重试加载
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// 进入视口才加载的懒区块（蓝图下半部原文区，首屏不抢带宽）
function LazyOnVisible({ children, label }: { children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setVisible(true); },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);
  return (
    <div ref={ref}>
      {visible ? <Lazy label={label}>{children}</Lazy> : (
        <p role="status" className="mt-8 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--dim)]">
          向下滚动加载{label ?? "内容"}…
        </p>
      )}
    </div>
  );
}

// 主体：《AI 编程全栈学习指南》——学习蓝图 + 阶段 0–9 为骨架，
// AI 方法论贯穿，工具生态 / 产品与一人公司 / 百科排错为扩展篇。
type View = "blueprint" | "fullstack" | "stages" | "method" | "tools" | "product" | "encyclopedia" | "mine";
type MarkField = "favorite" | "mastered" | "inList";
interface Mark { favorite: boolean; mastered: boolean; inList: boolean }
const EMPTY_MARK: Mark = { favorite: false, mastered: false, inList: false };

const LEVEL_STYLE: Record<Level, string> = {
  "必备": "bg-[var(--coral)] text-[var(--on-coral)]",
  "常用": "bg-[var(--accent)] text-[var(--on-accent)]",
  "进阶": "bg-[var(--surface2)] text-[var(--text)] border border-[var(--border)]",
  "选修": "bg-transparent text-[var(--dim)] border border-[var(--border)]",
};

const NAV: [View, string, string][] = [
  ["blueprint", "学习蓝图", "蓝图"], ["fullstack", "全栈总页", "全栈"], ["stages", "阶段学习", "阶段"], ["method", "AI 方法论", "方法"],
  ["tools", "工具生态", "工具"], ["product", "产品与一人公司", "产品"],
  ["encyclopedia", "百科排错", "百科"], ["mine", "我的进度", "进度"],
];

// ---------- P2 hash 深链接：#/stage/3/orig-sec-3-1、#/item/<id>、#/search?q=… ----------
interface Route {
  view: View; stageNo: number; detailId: string | null;
  query: string; anchor: string | null; mineTab: string | null;
}
const VIEW_HASH: Record<View, string> = {
  blueprint: "#/blueprint", fullstack: "#/fullstack", stages: "#/stage/0", method: "#/method",
  tools: "#/tools", product: "#/product", encyclopedia: "#/encyclopedia", mine: "#/mine",
};
function parseHash(hash: string): Route {
  const base: Route = { view: "blueprint", stageNo: 0, detailId: null, query: "", anchor: null, mineTab: null };
  const raw = hash.replace(/^#\/?/, "");
  if (!raw) return base;
  const [pathPart, queryPart] = raw.split("?");
  const segs = (pathPart ?? "").split("/").filter(Boolean).map((x) => {
    try { return decodeURIComponent(x); } catch { return x; }
  });
  const params = new URLSearchParams(queryPart ?? "");
  const head = segs[0] ?? "";
  if (head === "search") return { ...base, query: params.get("q") ?? "" };
  if (head === "item" && segs[1]) return { ...base, detailId: resolveItemId(segs[1]) }; // 精简合并条目的旧深链接落到承接条目
  if (head === "stage" || head === "stages") {
    const no = Math.min(9, Math.max(0, Number(segs[1] ?? 0) || 0));
    return { ...base, view: "stages", stageNo: no, anchor: segs[2] ?? null };
  }
  if (head === "mine") return { ...base, view: "mine", mineTab: params.get("tab") };
  const viewMap: Record<string, View> = {
    blueprint: "blueprint", fullstack: "fullstack", method: "method", tools: "tools",
    product: "product", encyclopedia: "encyclopedia",
  };
  const view = viewMap[head];
  if (view) return { ...base, view, anchor: segs[1] ?? null };
  return base;
}

// 返回导航修复：路由状态是唯一真相，hash 只是深链接记录。
// 外壳拦截 hash 变化时 location.hash 可能为空或停留在初始蓝图，
// 旧实现打开详情时读它记来源，记不到就 history.back 回蓝图——
// 在其他导航页打开下级页、最终返回总落蓝图即由此来。
function hashForRoute(r: Route): string {
  if (r.detailId) return `#/item/${encodeURIComponent(r.detailId)}`;
  if (r.query.trim()) return `#/search?q=${encodeURIComponent(r.query)}`;
  if (r.view === "stages") return `#/stage/${r.stageNo}${r.anchor ? `/${r.anchor}` : ""}`;
  if (r.view === "mine") return r.mineTab ? `#/mine?tab=${encodeURIComponent(r.mineTab)}` : "#/mine";
  return `${VIEW_HASH[r.view]}${r.anchor ? `/${r.anchor}` : ""}`;
}
function routeLabel(r: Route, short = false): string {
  if (r.detailId) return "上一条目";
  if (r.query.trim()) return short ? "搜索" : "搜索结果";
  if (r.view === "stages") return `阶段 ${r.stageNo}`;
  const entry = NAV.find(([v]) => v === r.view);
  return (short ? entry?.[2] : entry?.[1]) ?? "上一页";
}

// 搜索全文索引缓存（模块级，只建一次）：条目与产品步正文/模板/打卡/案例全进索引
const ITEM_SEARCH_TEXT = new Map<string, { title: string; hay: string }>();
function itemSearchText(i: Item): { title: string; hay: string } {
  const cached = ITEM_SEARCH_TEXT.get(i.id);
  if (cached) return cached;
  const title = (i.title + " " + displayTitle(i)).toLowerCase();
  const hay = [title, i.summary, i.category, i.tags.join(" "), i.points.join(" "),
    i.pitfalls.join(" "), i.practice ?? "", i.acceptance ?? "", i.analogy ?? "",
    i.body ?? "", (i.codes ?? []).map((c) => `${c.title} ${c.code} ${c.note}`).join(" "),
    (i.selfCheck ?? []).join(" "),
    (i.steps ?? []).join(" "), (i.extra ?? []).map((e) => e.join(" ")).join(" ")].join(" ").toLowerCase();
  const entry = { title, hay };
  ITEM_SEARCH_TEXT.set(i.id, entry);
  return entry;
}
const PF_SEARCH_TEXT = new Map<string, string>();
function productStepSearchText(s: (typeof PRODUCT_STEPS)[number]): string {
  const cached = PF_SEARCH_TEXT.get(s.id);
  if (cached) return cached;
  const hay = [
    `产品生产流程 第${s.no}步`, s.title, s.short, s.question, s.goal, s.role, s.duration,
    s.inputs.join(" "), s.outputs.join(" "), s.body.join(" "), s.actions.join(" "),
    s.tools.join(" "), s.templateTitle, s.template, s.checklist.join(" "),
    s.gate.join(" "), s.pitfalls.join(" "), s.caseDo, s.caseArtifact, s.caseDecision,
  ].join(" ").toLowerCase();
  PF_SEARCH_TEXT.set(s.id, hay);
  return hay;
}

export function App() {
  const queryClient = useQueryClient();
  // P2 深链接：初始路由从 hash 解析，刷新/后退/分享链接都可达
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const view = route.view;
  const stageNo = route.stageNo;
  const detailId = route.detailId;
  const [query, setQueryState] = useState(route.query);
  const [mineTab, setMineTab] = useState<MarkField>("inList");
  const [notice, setNotice] = useState("");
  const navCountRef = useRef(0);
  // 应用内返回栈：不依赖外壳 history/hash，下级页返回必回来源页
  const [navStack, setNavStack] = useState<string[]>([]);
  const routeRef = useRef(route);
  routeRef.current = route;
  const [recent, setRecent] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("recent-items") ?? "[]") as string[]; } catch { return []; }
  });

  // 导航不依赖 hashchange 事件：点击时直接更新路由状态，hash 只作深链接记录。
  // 外壳拦截 hash 变化、或搜索 replaceState 让 hash 与界面脱同步时，
  // 只改 location.hash 会出现「点了没反应」（仅 scrollTo 生效）。
  const navigateHash = useCallback((hash: string, opts?: { pushStack?: boolean }) => {
    const curHash = hashForRoute(routeRef.current);
    if (opts?.pushStack !== false && curHash !== hash) {
      setNavStack((prev) => (prev[prev.length - 1] === curHash
        ? prev : [...prev.slice(-49), curHash]));
    }
    const next = parseHash(hash);
    routeRef.current = next;
    setRoute(next);
    setQueryState(next.query);
    if (window.location.hash !== hash) {
      navCountRef.current += 1;
      try {
        window.history.pushState(null, "", hash);
      } catch {
        try { window.location.hash = hash; } catch { /* 路由状态已更新，hash 只是记录 */ }
      }
    }
  }, []);

  // 把当前路由同步给锚点跳转（scrollToAnchor 不再读 location.hash）
  useEffect(() => {
    registerNavigation(navigateHash, hashForRoute(route));
  }, [route, navigateHash]);

  const goBack = useCallback(() => {
    const target = navStack[navStack.length - 1];
    if (!target) return;
    setNavStack((prev) => prev.slice(0, -1));
    navigateHash(target, { pushStack: false });
    window.scrollTo({ top: 0 });
  }, [navStack, navigateHash]);

  useEffect(() => {
    const onHash = () => {
      navCountRef.current += 1;
      const next = parseHash(window.location.hash);
      // 系统后退与应用内返回栈对齐：退到的页若在栈顶，弹出
      const nextHash = hashForRoute(next);
      setNavStack((prev) => (prev[prev.length - 1] === nextHash ? prev.slice(0, -1) : prev));
      routeRef.current = next;
      setRoute(next);
      setQueryState(next.query);
      if (next.mineTab === "review" || next.mineTab === "wrong") setMineTab("inList");
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    };
  }, []);

  // 锚点滚动：懒加载内容到达前元素可能不存在、到达后布局还会推移落点，
  // 持续校正约 3 秒直到目标位置稳定（用户主动滚动则立即停止校正）
  useEffect(() => {
    if (!route.anchor || route.detailId) return;
    let tries = 0;
    let lastTop = -1;
    let stable = 0;
    let userScrolled = false;
    const onUserScroll = () => { userScrolled = true; };
    window.addEventListener("touchmove", onUserScroll, { passive: true });
    window.addEventListener("wheel", onUserScroll, { passive: true });
    const timer = window.setInterval(() => {
      tries += 1;
      const el = document.getElementById(route.anchor as string);
      if (el && !userScrolled) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (Math.abs(top - lastTop) < 4) stable += 1; else stable = 0;
        lastTop = top;
        el.scrollIntoView({ behavior: tries > 2 ? "auto" : "smooth", block: "start" });
        if (stable >= 4 && tries > 8) window.clearInterval(timer);
      }
      if (tries > 30 || userScrolled) window.clearInterval(timer);
    }, 120);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("touchmove", onUserScroll);
      window.removeEventListener("wheel", onUserScroll);
    };
  }, [route.anchor, route.view, route.stageNo, route.detailId]);

  // 动态标题：随阶段/条目/搜索变化
  useEffect(() => {
    const detailItem = detailId ? ITEM_BY_ID.get(detailId) : null;
    const stage = GUIDE_STAGES[stageNo];
    document.title = detailItem
      ? `${displayTitle(detailItem)} · AI 编程全栈学习指南`
      : query.trim()
        ? `搜索「${query.trim()}」· AI 编程全栈学习指南`
        : view === "stages" && stage
          ? `阶段 ${stage.no} ${stage.title} · AI 编程全栈学习指南`
          : view === "mine"
            ? "我的进度 · AI 编程全栈学习指南"
            : view === "fullstack"
              ? "全栈总页 · 五问看懂完整产品 · AI 编程全栈学习指南"
              : "AI 编程全栈学习指南";
  }, [detailId, query, view, stageNo]);

  // 搜索输入同步到 hash（replace，不刷历史）；打开结果后后退可回到搜索。
  // P3：开始搜索时记住来源页（阶段/锚点），清空搜索精确回到原阶段，不再丢到蓝图。
  const searchOriginRef = useRef<string | null>(null);
  // P0 治理：开始搜索/点热门词时回顶到结果顶部，不再停留在原页面中段；
  // 逐字输入不反复回顶（避免蓝图搜索框被滚走），热门词显式传 scrollTop。
  const setQuery = useCallback((q: string, opts?: { scrollTop?: boolean }) => {
    if (q.trim() && !query.trim()) {
      // 来源页从路由状态记，不读可能脱同步的 location.hash
      const cur = hashForRoute(routeRef.current);
      searchOriginRef.current = cur.startsWith("#/search")
        ? VIEW_HASH[routeRef.current.view] : cur;
      window.scrollTo({ top: 0 });
    } else if (q.trim() && opts?.scrollTop) {
      window.scrollTo({ top: 0 });
    }
    setQueryState(q);
    if (q.trim()) {
      const target = `#/search?q=${encodeURIComponent(q)}`;
      try { window.history.replaceState(null, "", target); } catch { /* hash 只是记录 */ }
      setRoute((prev) => {
        const next = { ...prev, query: q, detailId: null };
        routeRef.current = next;
        return next;
      });
    } else {
      const target = searchOriginRef.current ?? VIEW_HASH[routeRef.current.view];
      searchOriginRef.current = null;
      try { window.history.replaceState(null, "", target); } catch { /* hash 只是记录 */ }
      const next = parseHash(target);
      routeRef.current = next;
      setRoute(next);
    }
  }, [query]);

  // 记住打开详情前的来源页（阶段/搜索/扩展篇），关闭时直达来源。
  // 来源从路由状态取：location.hash 在外壳里可能为空或停留在蓝图，
  // 旧实现记不到来源就 history.back，在其他导航页打开条目最终总回蓝图。
  // 详情内互链（已在详情里）不覆盖来源，最终返回仍回最初的导航页。
  const detailOriginRef = useRef<string | null>(null);
  const [detailOriginLabel, setDetailOriginLabel] = useState<string | null>(null);
  const openItem = useCallback((id: string) => {
    const cur = routeRef.current;
    if (!cur.detailId) {
      detailOriginRef.current = hashForRoute(cur);
      setDetailOriginLabel(routeLabel(cur));
    }
    setRecent((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8);
      try { localStorage.setItem("recent-items", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    navigateHash(`#/item/${encodeURIComponent(id)}`);
  }, [navigateHash]);

  const closeDetail = useCallback(() => {
    const origin = detailOriginRef.current;
    detailOriginRef.current = null;
    setDetailOriginLabel(null);
    if (origin) {
      // 返回栈截断到来源页之前，详情链不残留，之后按返回不会再进详情
      setNavStack((prev) => {
        const idx = prev.lastIndexOf(origin);
        return idx >= 0 ? prev.slice(0, idx) : prev.filter((h) => !h.startsWith("#/item/"));
      });
      navigateHash(origin, { pushStack: false });
    } else if (navCountRef.current > 0) window.history.back();
    else navigateHash("#/blueprint", { pushStack: false });
  }, [navigateHash]);

  const marksQuery = useQuery({ queryKey: ["marks"], queryFn: () => api.getMarks({}) });
  const marks = useMemo(() => {
    const m = new Map<string, Mark>();
    for (const r of marksQuery.data?.marks ?? []) {
      m.set(r.itemId, { favorite: r.favorite, mastered: r.mastered, inList: r.inList });
    }
    return m;
  }, [marksQuery.data]);
  const markOf = (id: string): Mark => marks.get(id) ?? EMPTY_MARK;

  // P1-8：打卡按 checkId 串行队列——连点勾选→取消按点击顺序落库，
  // 不再两请求乱序导致服务端状态与界面相反。
  const checkQueueRef = useRef<Map<string, Promise<void>>>(new Map());
  // P2 学习进度：清单/测验/诊断服务端持久化
  const learningQuery = useQuery({ queryKey: ["learning"], queryFn: () => api.getLearning({}) });
  const learning = useMemo<LearningState>(() => {
    const checks = new Map<string, boolean>();
    for (const c of learningQuery.data?.checks ?? []) checks.set(c.checkId, c.done);
    const quizzes = new Map<string, QuizRecord>();
    for (const q of learningQuery.data?.quizzes ?? []) quizzes.set(q.quizId, q);
    return {
      loading: learningQuery.isLoading,
      error: learningQuery.isError,
      checks, quizzes,
      profile: learningQuery.data?.profile ?? null,
      toggleCheck: (checkId, stage, done) => {
        queryClient.setQueryData(["learning"], (prev: typeof learningQuery.data) => prev ? {
          ...prev,
          checks: [...prev.checks.filter((c) => c.checkId !== checkId), { checkId, stageNo: stage, done }],
        } : prev);
        const prevTask = checkQueueRef.current.get(checkId) ?? Promise.resolve();
        const task = prevTask.then(async () => {
          try {
            await api.setCheck({ checkId, stageNo: stage, done });
          } catch {
            // 失败回滚：以服务端为准重新拉取，乐观值被覆盖；并就地提示。
            setNotice("打卡保存失败，已恢复服务端状态，请检查网络后重试。");
          } finally {
            await queryClient.invalidateQueries({ queryKey: ["learning"] });
          }
        });
        checkQueueRef.current.set(checkId, task);
        void task.finally(() => {
          if (checkQueueRef.current.get(checkId) === task) {
            checkQueueRef.current.delete(checkId);
          }
        });
      },
      answerQuiz: async (quiz, chosenIndex, mode, requestId) => {
        // P3：只传选项与模式，对错由服务端按答案键判定；练习模式不刷连对/到期。
        // P1-7/P1-8：requestId 幂等键由 QuizCard 生成，失败重提复用同一键；
        // 失败向上抛，由 QuizCard 就地提示可重提（不再只在页眉提示）。
        const r = await api.answerQuiz({ quizId: quiz.id, chosenIndex, mode, requestId });
        await queryClient.invalidateQueries({ queryKey: ["learning"] });
        return { correct: r.correct, mode: r.mode, downgraded: r.downgraded,
          correctIndex: r.correctIndex, explanation: r.explanation,
          feedback: r.feedback };
      },
      saveProfile: (profile: ProfileKey, answers: number[]) => {
        api.saveProfile({ profile, answers })
          .then(() => {
            queryClient.invalidateQueries({ queryKey: ["learning"] });
            setNotice("入学诊断已保存，推荐路径在蓝图与我的进度里。");
          })
          .catch(() => setNotice("诊断保存失败，请检查网络后重试。"));
      },
      navigateHash,
    };
  }, [learningQuery.data, learningQuery.isLoading, learningQuery.isError, queryClient, navigateHash]);

  // P1 治理：标记乐观更新 + 同一字段请求未完成时忽略连点，
  // 避免快速连点发出两次相同 value、界面与服务端不一致。
  const pendingMarksRef = useRef<Set<string>>(new Set());
  const setMark = useMutation({
    mutationFn: (args: { item: Item; field: MarkField; value: boolean }) =>
      api.setMark({
        itemId: args.item.id, kind: args.item.kind, field: args.field, value: args.value,
      }),
    onMutate: (args) => {
      queryClient.setQueryData(["marks"], (prev: typeof marksQuery.data) => {
        if (!prev) return prev;
        const existing = prev.marks.find((m) => m.itemId === args.item.id);
        const next = existing
          ? { ...existing, [args.field]: args.value }
          : {
              itemId: args.item.id, kind: args.item.kind,
              favorite: false, mastered: false, inList: false, [args.field]: args.value,
            };
        return { marks: [...prev.marks.filter((m) => m.itemId !== args.item.id), next] };
      });
    },
    onSettled: (_data, _err, args) => {
      pendingMarksRef.current.delete(`${args.item.id}:${args.field}`);
      queryClient.invalidateQueries({ queryKey: ["marks"] });
    },
    onError: () => setNotice("保存失败，已恢复原状态，请检查网络后重试。"),
  });
  const toggleMark = useCallback((item: Item, field: MarkField) => {
    const key = `${item.id}:${field}`;
    if (pendingMarksRef.current.has(key)) return;
    pendingMarksRef.current.add(key);
    setMark.mutate({ item, field, value: !markOf(item.id)[field] });
    // markOf 读当前 marks 快照；连点已被 pending 拦截
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, setMark]);
  const addManyToList = async (ids: string[]) => {
    const todo = ids.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i && !markOf(i.id).inList);
    let added = 0;
    const failed: string[] = [];
    for (const item of todo) {
      try {
        await api.setMark({ itemId: item.id, kind: item.kind, field: "inList", value: true });
        added += 1;
      } catch { failed.push(displayTitle(item)); }
    }
    await queryClient.invalidateQueries({ queryKey: ["marks"] });
    if (failed.length > 0) {
      setNotice(`已加入 ${added} 条，${failed.length} 条失败（${failed.slice(0, 3).join("、")}${failed.length > 3 ? "…" : ""}），请重试。`);
    } else {
      setNotice(todo.length ? `已把 ${added} 条加入学习清单，去「我的」继续。` : "这些条目已在学习清单里。");
    }
  };
  const clearMarks = useMutation({
    mutationFn: async () => {
      await api.clearMarks({});
      await api.clearLearning({});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marks"] });
      queryClient.invalidateQueries({ queryKey: ["learning"] });
      setNotice("已清空全部标记、关口与清单打卡、测验记录与诊断。经营工作台数据未受影响。");
    },
    onError: () => setNotice("清空失败，请重试。"),
  });

  const searching = query.trim().length > 0;
  const [showAllResults, setShowAllResults] = useState(false);
  useEffect(() => { setShowAllResults(false); }, [query]);
  // P3 搜索：分词 + 中文二字组 + 同义词双向扩展（与跨层索引共用 searchTerms）；
  // 同名跨层条目合并为一条并标注合并数，主条目优先。
  // P0 治理：与跨层共用 scoreTextMatch 强命中门槛（同义词弱沾边不进结果），
  // 全文索引模块级缓存只建一次，逐字输入不再重拼 584 条正文。
  const searchOutcome = useMemo((): {
    items: Item[]; total: number; merged: { title: string; count: number }[];
  } => {
    if (!searching) return { items: [], total: 0, merged: [] };
    const terms = searchTerms(query);
    const scored = ALL_ITEMS.map((i) => {
      const { title, hay } = itemSearchText(i);
      let score = scoreTextMatch(hay, title, terms);
      if (i.level === "必备") score += 0.5;
      // 同义主题主条目优先；已过期条目降权（易变层最重，错峰排期后不再集体过期）
      score += canonicalSearchBoost(i.id, terms.phrase);
      const fresh = freshnessOf(i);
      if (fresh.status === "已过期") score -= fresh.layer === "易变" ? 3 : 1.5;
      return { i, score };
    }).filter((x) => x.score >= SEARCH_MATCH_THRESHOLD).sort((a, b) => b.score - a.score);
    // 跨层合并：同名条目（知识/概念/工具等分工）只保留排序最高的一条，
    // 被合并的条数显式标注，分工条目仍可在详情内互链到达。
    const seen = new Map<string, Item>();
    const mergedCount = new Map<string, { title: string; count: number }>();
    const deduped = scored.filter(({ i }) => {
      const key = displayTitle(i).replace(/（.*?）/g, "").trim().toLowerCase();
      const prev = seen.get(key);
      if (prev && (prev.kind === i.kind || canonicalTopicOf(prev.id) || canonicalTopicOf(i.id))) {
        const entry = mergedCount.get(key) ?? { title: displayTitle(prev), count: 1 };
        entry.count += 1;
        mergedCount.set(key, entry);
        return false;
      }
      if (!prev) seen.set(key, i);
      return true;
    });
    return {
      items: deduped.map((x) => x.i),
      total: deduped.length,
      merged: [...mergedCount.values()].filter((m) => m.count > 1),
    };
  }, [query, searching]);
  const searchResults = showAllResults
    ? searchOutcome.items : searchOutcome.items.slice(0, 60);
  // 阶段与产品步命中（P0：计入空状态判定；产品步全文进索引，不只标题）
  const stageHits = useMemo(() => {
    if (!searching) return [];
    // 「阶段 8」只命中阶段 8，不因标题都含「阶段」二字全命中
    const stageNoMatch = query.match(/阶段\s*([0-9])/);
    if (stageNoMatch) {
      const st = GUIDE_STAGES[Number(stageNoMatch[1])];
      return st ? [st] : [];
    }
    const terms = searchTerms(query);
    return GUIDE_STAGES
      .map((st) => ({
        st,
        score: scoreTextMatch(
          `阶段 ${st.no} ${st.title} ${st.goal} ${st.output} ${st.outline.join(" ")}`.toLowerCase(),
          `阶段 ${st.no} ${st.title}`.toLowerCase(), terms),
      }))
      .filter((x) => x.score >= SEARCH_MATCH_THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.st);
  }, [query, searching]);
  const pfHits = useMemo(() => {
    if (!searching) return [];
    const terms = searchTerms(query);
    return PRODUCT_STEPS
      .map((s) => ({
        s,
        score: scoreTextMatch(productStepSearchText(s),
          `产品生产流程 第${s.no}步 ${s.title} ${s.short}`.toLowerCase(), terms),
      }))
      .filter((x) => x.score >= SEARCH_MATCH_THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.s);
  }, [query, searching]);

  const bizHits = useMemo(() => {
    if (!searching) return [];
    const terms = searchTerms(query);
    // 结构优化：出海经营 + 社会通识 + 知识地图/分工/下一步/边界一起直达
    const entries = [
      ...BIZ_SEARCH_ENTRIES.map((e) => ({ ...e, label: "出海经营" })),
      ...SOCIAL_SEARCH_ENTRIES.map((e) => ({ ...e, label: "社会通识" })),
      ...STRUCTURE_SEARCH_ENTRIES.map((e) => ({ ...e, label: "知识地图" })),
      // 全栈总页搜索入口（锚点与 fullstack.tsx 章节 id 对应）
      ...[
        { id: "fs-overview", title: "全栈总页 · 五问框架（完整产品→五问→知识体系→五大模块）", hash: "#/fullstack",
          text: "全栈总页 五问 一个完整的互联网产品 产品从哪里来 产品由什么构成 产品如何开发 产品如何上线 产品如何持续经营 AIvibecoding知识体系 智答云 AI知识库客服SaaS 全栈图形化" },
        { id: "fs-arch-s", title: "全栈总页 · 产品全景架构图（前端/后端/数据库/AI 七层）", hash: "#/fullstack/fs-arch",
          text: "全栈架构图 前端 后端 数据库 AI 接入层 Nginx FastAPI pgvector 多租户 架构分层 智答云" },
        { id: "fs-chain-s", title: "全栈总页 · 一次请求链路（提问作答 / 文档入库）", hash: "#/fullstack/fs-chain",
          text: "请求链路 提问作答 文档入库 向量检索 流式生成 SSE 鉴权配额 全链路" },
        { id: "fs-data-s", title: "全栈总页 · 数据模型图（11 张核心表）", hash: "#/fullstack/fs-data",
          text: "数据模型 ER图 users tenants documents chunks embeddings subscriptions orders usage_logs 表设计 租户隔离 幂等键" },
        { id: "fs-deploy-s", title: "全栈总页 · 部署与运维拓扑", hash: "#/fullstack/fs-deploy",
          text: "部署拓扑 CI CD Docker Nginx HTTPS 监控告警 备份回滚 dev staging prod 发布流程" },
        { id: "fs-matrix-s", title: "全栈总页 · 知识映射矩阵与掌握度自检", hash: "#/fullstack/fs-matrix",
          text: "知识映射矩阵 全栈自检 掌握度 阶段0-9 前端后端数据AI运维经营" },
      ].map((e) => ({ ...e, label: "全栈总页" })),
    ];
    return entries
      .map((e) => ({ e, score: scoreTextMatch(e.text.toLowerCase(), e.title.toLowerCase(), terms) }))
      .filter((x) => x.score >= SEARCH_MATCH_THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.e);
  }, [query, searching]);

  // 原文/融合/纵深/资料库搜索索引懒加载（首屏不打入大包）
  const [origHits, setOrigHits] = useState<SearchExtras>(
    { sections: [], library: [], deep: [], p1: [], totals: { sections: 0, library: 0, deep: 0, p1: 0 } });
  const [extrasLoading, setExtrasLoading] = useState(false);
  const [extrasError, setExtrasError] = useState(false);
  const [extrasNonce, setExtrasNonce] = useState(0);
  useEffect(() => {
    if (!searching) {
      setOrigHits({ sections: [], library: [], deep: [], p1: [], totals: { sections: 0, library: 0, deep: 0, p1: 0 } });
      setExtrasError(false);
      return;
    }
    let cancelled = false;
    setExtrasLoading(true);
    setExtrasError(false);
    const timer = window.setTimeout(() => {
      import("./search-extras")
        .then((m) => m.searchExtras(query))
        .then((hits) => { if (!cancelled) setOrigHits(hits); })
        .catch(() => { if (!cancelled) setExtrasError(true); })
        .finally(() => { if (!cancelled) setExtrasLoading(false); });
    }, 150);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [query, searching, extrasNonce]);

  const essential = GUIDE_ESSENTIAL.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i);
  const detail = detailId ? ITEM_BY_ID.get(detailId) ?? null : null;
  const go = useCallback((v: View) => {
    navigateHash(v === "stages" ? `#/stage/${stageNo}` : VIEW_HASH[v]);
    window.scrollTo({ top: 0 });
  }, [navigateHash, stageNo]);
  const goStage = useCallback((no: number, anchor?: string) => {
    navigateHash(anchor ? `#/stage/${no}/${anchor}` : `#/stage/${no}`);
    if (!anchor) window.scrollTo({ top: 0 });
  }, [navigateHash]);

  const cardProps = {
    markOf,
    onOpen: (i: Item) => openItem(i.id),
    onMark: toggleMark,
  };

  return (
    <LearningProvider value={learning}>
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      {/* P0 治理瘦身粘性头：热门词单行横滚不再换行占半屏，
          移动端总高约 120px、桌面约 140px（原桌面约 180px、移动近半屏） */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur pt-safe">
        <div className="mx-auto w-[94%] max-w-[1560px] pt-2 pb-1.5 lg:pt-3">
          <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-8">
            <div className="flex shrink-0 items-center gap-3">
              {navStack.length > 0 && !searching && !detail && (
                <button type="button" onClick={goBack}
                  aria-label={`返回${routeLabel(parseHash(navStack[navStack.length - 1] as string))}`}
                  className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-sm font-semibold">
                  ← 返回{routeLabel(parseHash(navStack[navStack.length - 1] as string), true)}
                </button>
              )}
              <p className="font-display text-lg font-bold lg:text-2xl">AI 编程全栈学习指南</p>
              <p className="font-mono2 hidden text-xs text-[var(--dim)] sm:block">阶段 0–9 · AI 方法论 · 工具生态 · 产品与一人公司</p>
            </div>
            <div className="min-w-0 flex-1 lg:max-w-[720px]">
              <label className="sr-only" htmlFor="global-search">搜索主题、工具、概念、场景、问题</label>
              <input
                id="global-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜阶段小节、工具、概念、场景、报错：环境配置 / RAG / 账单暴涨…"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-base outline-none focus:border-[var(--accent)] lg:py-2.5"
              />
            </div>
          </div>
          <nav aria-label="主导航" className="mt-2 hidden items-center gap-1 lg:flex">
            {NAV.map(([v, label]) => (
              <button key={v} type="button" aria-current={view === v && !searching ? "page" : undefined}
                onClick={() => go(v)}
                className={`rounded-lg px-5 py-1.5 text-base ${view === v && !searching ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "font-medium text-[var(--dim)] hover:bg-[var(--surface)] hover:text-[var(--text)]"}`}>
                {label}
              </button>
            ))}
          </nav>
          <div className="mt-1.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1" aria-label="热门搜索词">
            {["Harness 七件套", "四件套", "Grok Build", "Cursor", "MCP 2026", "三路径", "双栈", "怎么收钱", "账单暴涨", "AGENTS.md", "golden tasks", "并行 Agent", "供应链投毒", "服务器运维", "宝塔", "磁盘满", "产品生产流程", "没人付费", "北极星"].map((q) => (
              <button key={q} type="button" onClick={() => setQuery(q, { scrollTop: true })} aria-label={`搜索：${q}`}
                className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--dim)]">{q}</button>
            ))}
            {searching && (
              <button type="button" onClick={() => setQuery("")} aria-label="清空搜索"
                className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--coral)]">清空搜索 ✕</button>
            )}
          </div>
          {marksQuery.isError && (
            <p role="alert" className="mt-1 text-sm text-[var(--coral)]">
              标记数据加载失败，收藏/进度可能不显示。
              <button type="button" onClick={() => marksQuery.refetch()} className="ml-2 underline">重试</button>
            </p>
          )}
          {marksQuery.isLoading && <p role="status" className="mt-1 text-xs text-[var(--dim)]">正在加载你的收藏与进度…</p>}
          {learningQuery.isError && (
            <p role="alert" className="mt-1 text-sm text-[var(--coral)]">
              学习进度加载失败，清单打卡与测验记录可能不显示。
              <button type="button" onClick={() => learningQuery.refetch()} className="ml-2 underline">重试</button>
            </p>
          )}
          {notice && <p role="status" className="mt-1 text-sm font-medium">{notice}</p>}
        </div>
      </header>

      <main className="mx-auto w-[94%] max-w-[1560px] pb-28 pt-2 lg:pb-16 lg:pt-4">
        <ViewErrorBoundary key={`${view}-${stageNo}-${searching ? "search" : "page"}`}>
        {searching ? (
          <section aria-label="搜索结果">
            <h2 className="font-display mt-2 text-xl font-bold">「{query.trim()}」的结果</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              阶段小节、工具、概念、场景、排错、模板一起搜（已做分词与同义词扩展）。点开结果后按后退可回到本次搜索；清空搜索回到你来时的阶段。
              {extrasLoading && " 正在加载原文索引…"}
            </p>
            <p role="status" className="mt-2 flex flex-wrap gap-1.5 text-xs text-[var(--dim)]" aria-label="跨层结果汇总">
              {stageHits.length > 0 && <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">阶段 {stageHits.length} 个</span>}
              {pfHits.length > 0 && <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">产品流程 {pfHits.length} 步</span>}
              {bizHits.length > 0 && <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">经营/通识/地图 {bizHits.length} 项</span>}
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">原文层 {origHits.totals.sections} 小节{origHits.totals.sections > origHits.sections.length ? `（显示前 ${origHits.sections.length}）` : ""}</span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">融合层 {origHits.totals.deep} 小节{origHits.totals.deep > origHits.deep.length ? `（显示前 ${origHits.deep.length}）` : ""}</span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">纵深层 {origHits.totals.p1} 节{origHits.totals.p1 > origHits.p1.length ? `（显示前 ${origHits.p1.length}）` : ""}</span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">资料库层 {origHits.totals.library} 条{origHits.totals.library > origHits.library.length ? `（显示前 ${origHits.library.length}）` : ""}</span>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1">补强层 {searchOutcome.total} 条{searchOutcome.total > searchResults.length ? `（显示前 ${searchResults.length}）` : ""}</span>
              {searchOutcome.merged.length > 0 && (
                <span className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 font-semibold">
                  跨层同名已合并：{searchOutcome.merged.map((m) => `「${m.title}」${m.count} 条合 1`).join("、")}（主条目优先，分工条目在详情内互链）
                </span>
              )}
            </p>
            {extrasError && (
              <div role="alert" className="mt-3 rounded-2xl border border-dashed border-[var(--coral)] p-4">
                <p className="text-sm font-semibold">原文/融合/纵深索引加载失败</p>
                <p className="mt-1 text-sm text-[var(--dim)]">补强条目结果仍可看；检查网络后重试跨层索引。</p>
                <button type="button" onClick={() => setExtrasNonce((n) => n + 1)}
                  aria-label="重试加载跨层搜索索引"
                  className="mt-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">
                  重试加载索引
                </button>
              </div>
            )}
            {stageHits.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label="匹配的阶段">
                {stageHits.map((st) => (
                  <button key={st.no} type="button" onClick={() => goStage(st.no)}
                    aria-label={`进入阶段 ${st.no} ${st.title}`}
                    className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-semibold">
                    阶段 {st.no} · {st.title} →
                  </button>
                ))}
              </div>
            )}
            {pfHits.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="匹配的产品生产流程步骤">
                {pfHits.slice(0, 6).map((s) => (
                  <button key={s.id} type="button"
                    onClick={() => navigateHash(`#/product/pf-step-${s.id}`)}
                    aria-label={`进入产品生产流程第 ${s.no} 步 ${s.title}`}
                    className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-semibold">
                    产品流程 {s.no}/19 · {s.title} →
                  </button>
                ))}
                {pfHits.length > 6 && (
                  <span className="text-sm text-[var(--dim)]">等 {pfHits.length} 步命中（按相关性排序，先显示 6 步）</span>
                )}
              </div>
            )}
            {bizHits.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="匹配的出海经营、社会通识与知识地图内容">
                {bizHits.slice(0, 8).map((e) => (
                  <button key={e.id} type="button"
                    onClick={() => navigateHash(e.hash)}
                    aria-label={`进入${e.label}：${e.title}`}
                    className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-semibold">
                    {e.label} · {e.title} →
                  </button>
                ))}
                {bizHits.length > 8 && (
                  <span className="text-sm text-[var(--dim)]">等 {bizHits.length} 项命中（按相关性排序，先显示 8 项）</span>
                )}
              </div>
            )}
            {origHits.sections.length > 0 && (
              <div className="mt-5">
                <h3 className="font-display text-lg font-bold">指南原文小节（点开直达全文）</h3>
                <div className="mt-2 grid gap-1.5 md:grid-cols-2">
                  {origHits.sections.map((h) => (
                    <button key={h.secId} type="button"
                      onClick={() => goStage(h.stageNo, `orig-sec-${h.secId}`)}
                      aria-label={`打开原文小节 ${h.secId} ${h.title}`}
                      className="rounded-xl border border-[var(--accent)] bg-[var(--surface)] p-3 text-left hover:bg-[var(--accent-soft)]">
                      <span className="font-mono2 text-xs text-[var(--accent)]">原文层 · 阶段 {h.stageNo} · 小节 {h.secId}</span>
                      <span className="block font-semibold">{h.title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{h.summary}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {origHits.deep.length > 0 && (
              <div className="mt-5">
                <h3 className="font-display text-lg font-bold">阶段 3/8/9 融合小节（点开直达）</h3>
                <div className="mt-2 grid gap-1.5 md:grid-cols-2">
                  {origHits.deep.map((h) => (
                    <button key={h.no} type="button"
                      onClick={() => goStage(h.stageNo, `deep-sec-${h.no}`)}
                      aria-label={`打开融合小节 ${h.no} ${h.title}`}
                      className="rounded-xl border border-[var(--accent)] bg-[var(--surface)] p-3 text-left hover:bg-[var(--accent-soft)]">
                      <span className="font-mono2 text-xs text-[var(--accent)]">融合层 · 阶段 {h.stageNo} · 小节 {h.no}</span>
                      <span className="block font-semibold">{h.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {origHits.p1.length > 0 && (
              <div className="mt-5">
                <h3 className="font-display text-lg font-bold">纵深小节（织入阶段与扩展篇，点开直达）</h3>
                <div className="mt-2 grid gap-1.5 md:grid-cols-2">
                  {origHits.p1.map((h) => (
                    <button key={h.id} type="button"
                      onClick={() => { if (h.stage !== undefined) goStage(h.stage, `p1-sec-${h.id}`); else navigateHash(`#/product/p1-sec-${h.id}`); }}
                      aria-label={`打开纵深小节：${h.title}`}
                      className="rounded-xl border border-[var(--accent)] bg-[var(--surface)] p-3 text-left hover:bg-[var(--accent-soft)]">
                      <span className="font-mono2 text-xs text-[var(--accent)]">纵深层 · {h.placeLabel} · {h.layer}层 · 复核 {h.reviewed}</span>
                      <span className="block font-semibold">{h.title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{h.summary}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {origHits.library.length > 0 && (
              <div className="mt-5">
                <h3 className="font-display text-lg font-bold">方法论 / 生态原文条目</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {origHits.library.map((h) => (
                    <button key={h.key} type="button"
                      onClick={() => navigateHash(`#/${h.view}/lib-${h.key}`)}
                      aria-label={`打开原文条目：${h.title}`}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm hover:border-[var(--accent)]">
                      <span className="text-xs text-[var(--dim)]">资料库层 · </span>{h.title} →
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* P0 治理：空状态计入阶段/产品步命中且索引加载中不误报没找到 */}
            {searchOutcome.total === 0 && stageHits.length === 0 && pfHits.length === 0 && bizHits.length === 0
              && origHits.totals.sections === 0 && origHits.totals.library === 0
              && origHits.totals.deep === 0 && origHits.totals.p1 === 0
              ? (extrasLoading
                ? <p role="status" className="mt-6 text-sm text-[var(--dim)]">正在跨层搜索…</p>
                : <Empty text="没找到。换个关键词试试，比如「支付」「部署」「幻觉」。" />)
              : searchOutcome.total > 0 && (
                <div className="mt-6">
                  <h3 className="font-display text-lg font-bold">
                    补强层条目（工具 / 概念 / 场景 / 排错 / 模板）· 共 {searchOutcome.total} 条
                    {searchOutcome.total > searchResults.length && `，先显示相关性最高的 ${searchResults.length} 条`}
                  </h3>
                  <ItemGrid items={searchResults} {...cardProps} />
                  {searchOutcome.total > searchResults.length && (
                    <button type="button" onClick={() => setShowAllResults(true)}
                      aria-label={`展开全部 ${searchOutcome.total} 条补强层结果`}
                      className="mt-4 rounded-xl border border-[var(--accent)] px-5 py-2.5 text-sm font-semibold">
                      展开全部 {searchOutcome.total} 条（还有 {searchOutcome.total - searchResults.length} 条）
                    </button>
                  )}
                </div>
              )}
          </section>
        ) : view === "blueprint" ? (
          <Blueprint
            query={query} setQuery={setQuery}
            recentItems={recent.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i)}
            nextItem={ALL_ITEMS.find((i) => markOf(i.id).inList && !markOf(i.id).mastered)
              ?? essential.find((i) => !markOf(i.id).mastered) ?? null}
            go={go} goStage={goStage} addMany={addManyToList}
            {...cardProps}
          />
        ) : view === "fullstack" ? (
          <FullstackView anchor={route.anchor} />
        ) : view === "stages" ? (
          <StagesView key={stageNo} stageNo={stageNo} setStageNo={goStage} go={go} {...cardProps} />
        ) : view === "method" ? (
          <MethodView {...cardProps} />
        ) : view === "tools" ? (
          <ToolsView {...cardProps} />
        ) : view === "product" ? (
          <ScenariosView {...cardProps} goStage={goStage} anchor={route.anchor} />
        ) : view === "encyclopedia" ? (
          <EncyclopediaView {...cardProps} />
        ) : (
          <Mine
            tab={mineTab} setTab={setMineTab}
            essentialLeft={essential.filter((i) => !markOf(i.id).mastered).slice(0, 8)}
            onClear={() => clearMarks.mutate()} clearing={clearMarks.isPending}
            go={go} goStage={goStage} {...cardProps}
          />
                )}
        </ViewErrorBoundary>
      </main>

      <nav aria-label="移动主导航" className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] pb-safe lg:hidden">
        <div className="mx-auto grid w-[94%] grid-cols-8">
          {NAV.map(([v, label, short]) => (
            <button key={v} type="button" aria-label={label}
              aria-current={view === v && !searching ? "page" : undefined}
              onClick={() => go(v)}
              className={`px-0 py-3 text-[13px] ${view === v && !searching ? "font-bold text-[var(--accent)]" : "text-[var(--dim)]"}`}>
              {short}
            </button>
          ))}
        </div>
      </nav>

      {detail && (
        <Detail item={detail} mark={markOf(detail.id)}
          originLabel={detailOriginLabel}
          onClose={closeDetail}
          onMark={(field) => toggleMark(detail, field)}
          onOpenRelated={(id) => openItem(id)}
          onGoStage={goStage} onGoView={go} />
      )}
    </div>
    </LearningProvider>
  );
}

type CardProps = {
  markOf: (id: string) => Mark;
  onOpen: (i: Item) => void;
  onMark: (item: Item, field: MarkField) => void;
};

// ---------- 学习蓝图：指南定位 + 全景图 + 阶段 0–9 路线 + 必备清单 + 继续学习 + 扩展篇 ----------
function stageProgress(stageNo: number, markOf: (id: string) => Mark): { done: number; total: number } | null {
  const deepIds = STAGE_META[stageNo]?.deepItemIds ?? [];
  const ids = [...new Set([...stageSampleItemIds(stageNo), ...deepIds])];
  if (ids.length === 0) return null;
  return { done: ids.filter((id) => markOf(id).mastered).length, total: ids.length };
}

// ---------- P3 进度口径：只统计实际渲染的已知清单 id ----------
// 分母 = 关口 4 + 各阶段实际渲染的清单/自测（原文清单 + 标准阶段的阶段清单/自测
// 或融合阶段 3/8/9 的融合清单/自测）。融合阶段的样本清单不渲染，不计入分母，
// 否则永远打不满 100%。分子同样只数已知 id，历史遗留 id 不虚增进度。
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
const KNOWN_CHECK_IDS: Set<string> = new Set([
  ...GATE_CHECK_IDS,
  ...GUIDE_STAGES.flatMap((st) => stageCheckIds(st.no)),
]);
function knownCheckStats(checks: Map<string, boolean>, ids: Iterable<string>) {
  const list = [...ids];
  return { done: list.filter((id) => checks.get(id)).length, total: list.length };
}
function gateStats(checks: Map<string, boolean>) {
  const st = knownCheckStats(checks, GATE_CHECK_IDS);
  return { ...st, passed: st.total > 0 && st.done === st.total };
}

// P3 继续学习：综合到期复习、验证关口、入学诊断与阶段清单进度给出下一步。
interface ContinueAction {
  kind: "review" | "gate" | "product" | "stage" | "item" | "mine";
  title: string;
  sub: string;
  hash: string | null;
  item: Item | null;
  signals: string;
}
function continueAction(args: {
  checks: Map<string, boolean>;
  quizzes: Map<string, QuizRecord>;
  profile: { profile: string } | null;
  nextItem: Item | null;
}): ContinueAction {
  const knownQuizzes = [...args.quizzes.values()].filter((r) => QUIZ_BANK.has(r.quizId));
  const due = knownQuizzes.filter(isDue).length;
  const wrong = knownQuizzes.filter(isWrongBook).length;
  const gate = gateStats(args.checks);
  const plan = args.profile && args.profile.profile in PROFILE_PLANS
    ? PROFILE_PLANS[args.profile.profile as ProfileKey] : null;
  // P1 治理：产品流程 76 项打卡纳入继续学习综合判断，不再做到第 13 步还推荐阶段 0
  const pfDone = PRODUCT_CHECK_IDS.filter((id) => args.checks.get(id)).length;
  const pfNext = PRODUCT_STEPS.find((step) =>
    productCheckIds(step).some((id) => !args.checks.get(id))) ?? null;
  const ops90Done = PLAN90_CHECK_IDS.filter((id) => args.checks.get(id)).length;
  const ops90Next = PLAN90.find((ph) =>
    ph.tasks.some((_, i) => !args.checks.get(`ops90-${ph.id}-${i + 1}`))) ?? null;
  const signals = [
    plan ? `诊断：${plan.label}（起始阶段 ${plan.startStage}）` : "尚未做入学诊断",
    gate.passed ? "关口 0 已过关" : `关口 0 ${gate.done}/${gate.total}`,
    `产品流程 ${pfDone}/${PRODUCT_CHECK_IDS.length}`,
    `90 天经营 ${ops90Done}/${PLAN90_CHECK_IDS.length}`,
    due > 0 ? `${due} 题复习到期` : "无到期复习",
    wrong > 0 ? `错题本 ${wrong} 题` : "错题本为空",
  ].join(" · ");
  if (due > 0) {
    return {
      kind: "review", hash: "#/mine", item: null, signals,
      title: `先复习：${due} 题已到期`,
      sub: "到期正式作答才计连对与错题移出；未到期重答只是练习，刷不掉错题。去「我的进度」按到期顺序答。",
    };
  }
  if (!gate.passed) {
    return {
      kind: "gate", hash: "#/blueprint/blueprint-gate", item: null, signals,
      title: `先过验证关口（${gate.done}/${gate.total}）`,
      sub: "选题有人要、收款路径通、MVP 定义清楚，四条逐项打卡过关后再进阶段开发。",
    };
  }
  if (ops90Next && ops90Done > 0 && (!pfNext || pfDone === 0)) {
    return {
      kind: "product", hash: `#/product/ops90-${ops90Next.id}`, item: null, signals,
      title: `继续 90 天出海经营 · ${ops90Next.days} ${ops90Next.name}`,
      sub: `90 天打卡 ${ops90Done}/${PLAN90_CHECK_IDS.length}；本阶段目标：${ops90Next.goal}`,
    };
  }
  if (pfNext && pfDone > 0) {
    return {
      kind: "product", hash: `#/product/pf-step-${pfNext.id}`, item: null, signals,
      title: `继续产品流程第 ${pfNext.no}/19 步 · ${pfNext.title}`,
      sub: `产品打卡 ${pfDone}/${PRODUCT_CHECK_IDS.length}；本步目标：${pfNext.goal} 产出：${pfNext.outputs.join("、")}。`,
    };
  }
  const start = plan?.startStage ?? 0;
  const incomplete = GUIDE_STAGES
    .map((st) => ({ st, stats: knownCheckStats(args.checks, stageCheckIds(st.no)) }))
    .filter((x) => x.stats.done < x.stats.total);
  const nextStage = incomplete.find((x) => x.st.no >= start) ?? incomplete[0];
  if (nextStage) {
    return {
      kind: "stage", hash: `#/stage/${nextStage.st.no}`, item: null, signals,
      title: `继续阶段 ${nextStage.st.no} · ${nextStage.st.title}`,
      sub: `本阶段清单 ${nextStage.stats.done}/${nextStage.stats.total}，时长 ${durationLabel(STAGE_META[nextStage.st.no] as (typeof STAGE_META)[number])}；清单全过再进下一阶段。`,
    };
  }
  if (args.nextItem) {
    return {
      kind: "item", hash: null, item: args.nextItem, signals,
      title: `继续学习：${displayTitle(args.nextItem)}`,
      sub: args.nextItem.summary,
    };
  }
  return {
    kind: "mine", hash: "#/mine", item: null, signals,
    title: "清单已全部打满，去我的进度复盘",
    sub: "关口、十阶段清单与产品流程全部完成；用错题本、复习队列和阶段测验保持手感，再决定扩品或换题。",
  };
}

function navigateContinue(hash: string, props: {
  go: (v: View) => void; goStage: (no: number) => void;
  navigateHash: (hash: string) => void;
}) {
  if (hash === "#/blueprint/blueprint-gate") { scrollToAnchor("blueprint-gate"); return; }
  if (hash === "#/mine") { props.go("mine"); return; }
  if (hash.startsWith("#/product/")) { props.navigateHash(hash); return; }
  const m = hash.match(/^#\/stage\/(\d+)$/);
  if (m) { props.goStage(Number(m[1])); return; }
  props.navigateHash(hash);
}

function Blueprint(props: CardProps & {
  query: string; setQuery: (q: string) => void;
  recentItems: Item[]; nextItem: Item | null;
  go: (v: View) => void; goStage: (no: number) => void; addMany: (ids: string[]) => void;
}) {
  const picks = GUIDE_ESSENTIAL.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i);
  const picksDone = picks.filter((i) => props.markOf(i.id).mastered).length;
  const { checks, quizzes, profile, navigateHash } = useLearning();
  const knownQuizzes = [...quizzes.values()].filter((r) => QUIZ_BANK.has(r.quizId));
  const dueCount = knownQuizzes.filter(isDue).length;
  const wrongCount = knownQuizzes.filter(isWrongBook).length;
  const gate = gateStats(checks);
  const cont = continueAction({ checks, quizzes, profile, nextItem: props.nextItem });
  const extensions: [View, string, string][] = [
    ["tools", "扩展篇 A · 工具全景与选型", "零代码 / AI 编辑器 / CLI 智能体 / 模型 / BaaS / 部署 / 支付：分类、对比与选型向导"],
    ["product", "扩展篇 B · 产品与一人公司（双主线）", "主线一产品生产 19 步：灵感发现→访谈验证→竞品定位→定价→PRD→UX→架构→数据/API→MVP→开发→测试→上线→支付→获客→数据→迭代→客服→财务法务→规模化/关停；主线二出海经营系统：模式诊断、十系统、三档工具组合与预算、全球收款决策树、90 天打卡计划；另有我的经营工作台（项目、竞品、工具栈、获客实验、CRM、周复盘）、模板与自动化（经营模板库、自动化清单、行动清单、月度经营报告）与社会与商业通识（单位经济、消费者心理、沟通谈判、法律制度、财务、组织外包、平台规则、个人经营）"],
    ["encyclopedia", "扩展篇 C · 百科、模板与排错", "概念词条、模板清单、常见报错：查词、拿模板、按症状排错"],
    ["method", "贯穿层 · AI 编程方法论", "规格、上下文、验证、审查：每个阶段都挂着用，先看这里再进阶段"],
  ];
  return (
    <div>
      <section aria-label="指南定位" className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-8">
       <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <div className="min-w-0">
        <p className="font-mono2 text-xs text-[var(--dim)]">AI 编程全栈学习指南 · 学习蓝图</p>
        <h2 className="font-display mt-2 max-w-4xl text-3xl font-bold leading-snug lg:text-4xl">
          从计算机地基到 AI 产品，一本指南走完全栈。
        </h2>
        <p className="mt-3 max-w-4xl text-[15px] leading-7 text-[var(--dim)] lg:text-base lg:leading-8">
          主体是阶段 0–9 学习路线：地基、网页、前端、后端契约、数据库、文档、部署、工程化、AI 产品工程、运营成本与可靠性。
          AI 方法论贯穿每个阶段；工具、产品商业与百科排错作为扩展篇补进指南，学到哪一步就用哪一步的工具、做哪一步的产出。
        </p>
        <div className="mt-4 max-w-3xl">
          <label className="sr-only" htmlFor="blueprint-search">搜索阶段小节、工具或问题</label>
          <input id="blueprint-search" value={props.query} onChange={(e) => props.setQuery(e.target.value)}
            placeholder="你现在卡在哪？搜：环境配置 / RAG / 账单暴涨 / 怎么收钱…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base outline-none focus:border-[var(--accent)]" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => scrollToAnchor("blueprint-gate")}
            aria-label={gate.passed ? "验证关口已过关，查看过关标准" : `先过验证关口：选题与收款前置，已打卡 ${gate.done}/${gate.total}`}
            className="rounded-xl bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]">
            {gate.passed ? "验证关口已过关 ✓" : `先过验证关口（选题 + 收款）${gate.done}/${gate.total}`}
          </button>
          <button type="button" onClick={() => props.goStage(0)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 font-semibold">
            过关后从阶段 0 开始
          </button>
          <button type="button" onClick={() => props.goStage(8)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 font-semibold">
            直达阶段 8 · AI 产品工程
          </button>
          <button type="button" onClick={() => props.go("fullstack")}
            aria-label="进入全栈总页：以智答云为例，五问看懂一个完整产品的前端后端数据库与部署运维"
            className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-5 py-2.5 font-semibold">
            全栈总页 · 五问看懂完整产品 →
          </button>
        </div>
        <button type="button"
          onClick={() => { if (cont.item) props.onOpen(cont.item); else if (cont.hash) navigateContinue(cont.hash, { ...props, navigateHash }); }}
          aria-label={`继续学习：${cont.title}`}
          className="mt-4 block w-full max-w-3xl rounded-xl bg-[var(--accent-soft)] p-3 text-left">
          <span className="text-xs font-semibold">继续学习 · 综合诊断 / 关口 / 产品流程 / 复习 / 阶段进度</span>
          <span className="font-display block font-bold">{cont.title}</span>
          <span className="block text-xs leading-5 text-[var(--dim)]">{cont.sub}</span>
          <span className="mt-1 block text-xs text-[var(--dim)]">{cont.signals}</span>
        </button>
        </div>
        {/* 宽版右侧：阶段路线速览 + 学习状态，不再大面积留白 */}
        <aside aria-label="阶段路线速览" className="mt-6 lg:mt-0">
          <p className="text-sm font-semibold">阶段路线 0–9（点开直达）</p>
          <ol className="mt-2 grid grid-cols-2 gap-1.5 lg:grid-cols-1">
            {GUIDE_STAGES.map((st) => {
              const cs = knownCheckStats(checks, stageCheckIds(st.no));
              return (
                <li key={st.no}>
                  <button type="button" onClick={() => props.goStage(st.no)}
                    aria-label={`阶段 ${st.no} ${st.title}，清单 ${cs.done}/${cs.total}`}
                    className="flex w-full items-center gap-2 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-left text-sm hover:border-[var(--accent)]">
                    <span className="font-mono2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]">{st.no}</span>
                    <span className="min-w-0 flex-1 font-medium leading-snug">{st.title}</span>
                    <span className="font-mono2 shrink-0 text-xs text-[var(--dim)]">{cs.done}/{cs.total}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p role="status" className="mt-3 text-sm leading-6 text-[var(--dim)]">
            {gate.passed ? "关口 0 已过关" : `关口 0 ${gate.done}/${gate.total}`}
            {" · "}{dueCount > 0 ? `${dueCount} 题复习到期` : "无到期复习"}
            {" · "}错题本 {wrongCount} 题
          </p>
        </aside>
       </div>
      </section>

      <section id="blueprint-diagnosis" aria-label="入学诊断与学习路径"
        className="mt-8 scroll-mt-32 lg:scroll-mt-40 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-6">
        <p className="font-mono2 text-xs text-[var(--dim)]">入学诊断 · 分流路径</p>
        <h3 className="font-display mt-1 text-xl font-bold lg:text-2xl">
          {profile ? "你的学习路径" : "先诊断，再决定从哪学起"}
        </h3>
        <div className="mt-3">
          <Diagnosis onAddItems={props.addMany} />
        </div>
        {(dueCount > 0 || wrongCount > 0) && (
          <button type="button" onClick={() => props.go("mine")}
            aria-label={`复习队列：${dueCount} 题到期，错题本 ${wrongCount} 题，去我的进度复习`}
            className="mt-4 block w-full rounded-xl bg-[var(--accent-soft)] p-3 text-left">
            <span className="text-xs font-semibold">复习队列</span>
            <span className="font-display block font-bold">
              {dueCount > 0 ? `${dueCount} 题复习已到期` : "暂无到期复习"}
              {wrongCount > 0 && ` · 错题本 ${wrongCount} 题`}
            </span>
            <span className="block text-xs text-[var(--dim)]">去「我的进度」按到期顺序重答，答对两次移出错题本 →</span>
          </button>
        )}
      </section>

      <KnowledgeMap />
      <HowToUse />

      <section aria-label="全景图" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <h3 className="font-display text-xl font-bold lg:text-2xl">全景图：一本指南的构成</h3>
        <FlowRow label="指南构成" steps={[
          "学习蓝图", "全栈总页（五问）", "阶段 0–9 学习路线", "AI 方法论（贯穿）",
          "工具生态与选型", "产品与一人公司", "百科模板排错", "我的进度",
        ]} />
        <p className="mt-3 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          小白按阶段学，进阶者按搜索查，产品型用户从扩展篇场景进入、再回链阶段补知识。
          每个阶段统一结构：目标 / 前置 / 产出 → 本阶段工具 → 小节正文 → 代码示例 → 常见坑 → 最小实践 → 阶段清单 → 自测 → 互动练习 → 下一步。
        </p>
      </section>

      <section id="blueprint-gate" aria-label="项目螺旋与先验证关口"
        className="mt-8 scroll-mt-32 lg:scroll-mt-40 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-6">
        <p className="font-mono2 text-xs text-[var(--dim)]">路径重排 · 项目螺旋（不再线性学完再做）</p>
        <h3 className="font-display mt-1 text-xl font-bold lg:text-2xl">{VALIDATION_GATE.title}</h3>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{VALIDATION_GATE.intro}</p>
        <FlowRow label="项目螺旋路径" steps={VALIDATION_GATE.spiral} />
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-[var(--accent-soft)] p-4">
            <p className="font-display font-bold">
              过关标准（四条逐项打卡，全满足再进阶段 0）
              <span className="ml-2 text-sm font-normal" role="status">
                {gate.passed ? "已过关 ✓ 可以进阶段 0" : `已打卡 ${gate.done}/${gate.total}，还差 ${gate.total - gate.done} 条`}
              </span>
            </p>
            <div className="mt-2 space-y-1.5">
              {VALIDATION_GATE.criteria.map((c, i) => (
                <CheckRow key={c} checkId={GATE_CHECK_IDS[i] as string} stageNo={-1}
                  title={c} badge="关口打卡" />
              ))}
            </div>
            <CheckProgress ids={GATE_CHECK_IDS} label="关口已打卡" />
            <p className="mt-2 text-sm leading-6 text-[var(--dim)]">
              打卡服务端保存，刷新不丢；四条全勾即过关，继续学习推荐会随之切到阶段进度。
              过不了关的处理：换题、缩小人群或缩小 MVP，而不是先把十阶段学完再说。选题与收款前置，开发跟在验证信号后面。
            </p>
          </div>
          <div>
            <p className="font-display font-bold">关口入口（选题与收款前置）</p>
            <div className="mt-2 space-y-1.5">
              {VALIDATION_GATE.itemIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i).map((item) => (
                <button key={item.id} type="button" onClick={() => props.onOpen(item)}
                  aria-label={`关口条目：${displayTitle(item)}`}
                  className="block w-full rounded-xl border border-[var(--border)] p-3 text-left hover:border-[var(--accent)]">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <LevelBadge level={item.level} />
                    <span className="font-semibold">{displayTitle(item)}</span>
                    <FreshBadge item={item} />
                  </span>
                  <span className="mt-0.5 block text-sm leading-6 text-[var(--dim)]">{item.summary}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => props.go("product")}
                aria-label="进入扩展篇 B 产品生产流程做选题验证与收款"
                className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
                按 19 步流程做选题验证与收款 →
              </button>
              <button type="button" onClick={() => props.goStage(0)}
                aria-label="过关后进入阶段 0"
                className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold">
                过关后进阶段 0
              </button>
            </div>
          </div>
        </div>
        <p className="mt-4 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          螺旋怎么转：每个阶段都回到同一个产品做一圈——阶段页顶部有本阶段 AI 任务卡（澄清 / SPEC / 计划 / 实现 / 审查 / 交付）
          与最小门禁（Git / 测试 / 安全），Git、测试与安全从阶段 0 起每圈都做，阶段 7 保留纵深补全；
          向量与文档管线（阶段 4–5）按产品需要引入，不为学而学。
        </p>
      </section>

      <Update2026Section {...props} />

      <section aria-label="四层时效台账总览" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <p className="font-mono2 text-xs text-[var(--dim)]">内容治理 · {GOVERNANCE_DATE} 起执行</p>
        <h3 className="font-display mt-1 text-xl font-bold lg:text-2xl">四层时效台账：每条内容都知道自己何时过期</h3>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          全站条目按过期速度分四层治理，卡片与详情都标注层级、复核日期与下次复核；过期条目在搜索中自动降权并显式提示。
          同义主题（Git / MCP / SEO / 上下文工程 / RAG / AGENTS.md / Skills / Spec）只认一个主条目，其余分工互链；原文旧写法与旧工具名保留并加时代注脚指向现行做法。
          易变层条目详情附官方来源链接与核对日期（{OFFICIAL_CHECKED_DATE}），价格/额度/规则点开官方页以当日为准。
          纵深小节 {P1_SECTION_COUNT} 节已织入阶段 2/3/7/8/9 与扩展篇 B 对应小节（Agent 工程化、AI 数据工程、现代 Web 与身份、
          安全合规、定价与增长），每节标注时效层级与复核日期，搜索「评测驱动」「Passkeys」「SBOM」可直达。
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(Object.keys(LAYER_INFO) as FreshLayer[]).map((layer) => {
            const count = ALL_ITEMS.filter((i) => layerOf(i) === layer).length;
            const info = LAYER_INFO[layer];
            return (
              <div key={layer} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="flex items-baseline justify-between">
                  <span className="font-display text-lg font-bold">{layer}层</span>
                  <span className="font-mono2 text-sm text-[var(--dim)]">{count} 条 · {info.cycleLabel}</span>
                </p>
                <p className="mt-1.5 text-sm leading-6">{info.scope}</p>
                <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{info.rule}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-4">
          <p className="text-sm font-semibold">唯一主条目（点开读主口径，分工条目在详情内互链）</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CANONICAL_TOPICS.map((t) => {
              const main = ITEM_BY_ID.get(t.mainId);
              if (!main) return null;
              return (
                <button key={t.key} type="button" onClick={() => props.onOpen(main)}
                  aria-label={`${t.label} 主条目：${displayTitle(main)}`}
                  className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-semibold">
                  {t.label} · {displayTitle(main)} →
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <LazyOnVisible label="智能图书馆解构与 10 阶自测">
        <BlueprintOriginal goStage={props.goStage} />
      </LazyOnVisible>

      <section aria-label="阶段 0 到 9 路线" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-bold lg:text-2xl">阶段路线 0–9</h3>
          <p className="text-sm text-[var(--dim)]">十个阶段原文全文展开：56 小节正文、52 代码、56 清单、30 测验；阶段 3/8/9 已融合重写，原文小节织入新叙事。时长全阶段统一按每周 8–12 小时估算，以清单验收为准</p>
        </div>
        <ol className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {GUIDE_STAGES.map((st) => {
            const prog = stageProgress(st.no, props.markOf);
            const pct = prog && prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
            return (
              <li key={st.no}>
                <button type="button" onClick={() => props.goStage(st.no)}
                  aria-label={`阶段 ${st.no} ${st.title}`}
                  className="flex h-full w-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)]">
                  <span className="flex items-center gap-2">
                    <span className="font-mono2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">{st.no}</span>
                    <span className="font-display font-bold leading-snug">{st.title}</span>
                  </span>
                  <span className="mt-2 block flex-1 text-[13px] leading-6 text-[var(--dim)]">{st.output}</span>
                  <span className="mt-1.5 block text-[12px] leading-5 text-[var(--accent)]">
                    {STAGE_TASK_CARDS[st.no]?.project}
                  </span>
                  {(() => {
                    const meta = STAGE_META[st.no];
                    if (!meta) return null;
                    return (
                      <span className="mt-2 block text-xs leading-5 text-[var(--dim)]">
                        原文 {meta.sections} 小节 · {meta.codes} 代码 · {meta.checks} 清单 · {meta.quizzes} 测验 · {durationLabel(meta)}
                        <span className="block">比喻：{meta.metaphor}</span>
                      </span>
                    );
                  })()}
                  {prog ? (
                    <span className="mt-3 block">
                      <span className="flex justify-between text-xs text-[var(--dim)]">
                        <span>本阶段样本条目已掌握</span><span className="font-mono2">{prog.done}/{prog.total}</span>
                      </span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[var(--surface2)]">
                        <span className="block h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                      </span>
                    </span>
                  ) : (
                    <span className="mt-3 block text-xs text-[var(--dim)]">点开进入本阶段</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-label="必备清单" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-bold lg:text-2xl">必备清单</h3>
          <p className="text-sm text-[var(--dim)]">沿阶段主线挑出的关键条目 · 已掌握 {picksDone}/{picks.length}</p>
        </div>
        <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          不用先学完所有知识。照这条清单走，每条做完最小实践再标记掌握，就能从地基走到 AI 产品与收费。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => props.addMany(picks.map((i) => i.id))}
            className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
            把必备清单加入学习清单
          </button>
          <button type="button" onClick={() => props.go("mine")}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-semibold">
            看我的进度
          </button>
        </div>
        <ol className="mt-4 grid gap-2 lg:grid-cols-2">
          {picks.map((item, idx) => {
            const mark = props.markOf(item.id);
            return (
              <li key={item.id} className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <span className="font-mono2 shrink-0 text-sm font-bold text-[var(--accent)]">{idx + 1}</span>
                <button type="button" onClick={() => props.onOpen(item)}
                  aria-label={`查看必备条目：${displayTitle(item)}`}
                  className="min-w-0 flex-1 text-left">
                  <span className="block font-semibold leading-snug">{displayTitle(item)}</span>
                  <span className="block text-xs text-[var(--dim)]">{item.category} · {item.summary}</span>
                </button>
                <button type="button" aria-pressed={mark.mastered}
                  aria-label={`${mark.mastered ? "取消已掌握" : "标记已掌握"}：${displayTitle(item)}`}
                  onClick={() => props.onMark(item, "mastered")}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] ${mark.mastered ? "border border-[var(--accent)] bg-[var(--accent-soft)] font-semibold" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                  {mark.mastered ? "✓ 已掌握" : "标记掌握"}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-label="扩展篇入口" className="mt-10">
        <h3 className="font-display text-xl font-bold lg:text-2xl">扩展篇与贯穿层</h3>
        <p className="mt-1 text-[15px] leading-7 text-[var(--dim)]">指南下半部，不抢阶段主体；学到相关阶段时从这里取工具、场景与模板。</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {extensions.map(([v, title, sub]) => (
            <button key={v} type="button" onClick={() => props.go(v)}
              aria-label={`${title}：${sub}`}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)]">
              <span className="font-display block text-lg font-bold">{title} →</span>
              <span className="mt-1 block text-sm leading-relaxed text-[var(--dim)]">{sub}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => navigateHash("#/product/ws-overview")}
          aria-label="进入我的经营工作台：保存自己的项目、竞品、工具栈、获客实验、CRM 与周复盘"
          className="mt-3 block w-full rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4 text-left">
          <span className="font-display block text-lg font-bold">我的经营工作台 →</span>
          <span className="mt-1 block text-sm leading-relaxed">
            学完不算完：把你自己的真实项目存进来持续运营——竞品与市场、工具栈与预算、获客实验、
            CRM 跟进、周运营复盘与下一步建议，服务端保存，可导出备份。
          </span>
        </button>
      </section>

      <section aria-label="热门场景" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-bold lg:text-2xl">热门场景（扩展篇 B）</h3>
          <button type="button" onClick={() => props.go("product")}
            className="text-sm font-semibold text-[var(--accent)]">全部场景方案 →</button>
        </div>
        <ItemGrid items={GUIDE_HOT_SCENARIOS.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i)} {...props} />
      </section>

      {props.recentItems.length > 0 && (
        <section aria-label="最近看过" className="mt-8">
          <h3 className="font-display text-lg font-bold">最近看过</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {props.recentItems.map((i) => (
              <button key={i.id} type="button" onClick={() => props.onOpen(i)} aria-label={`再看：${displayTitle(i)}`}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm">{displayTitle(i)}</button>
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-xs leading-relaxed text-[var(--dim)]">
        内容按四层时效台账治理（复核 {GOVERNANCE_DATE}）：常青 2 年、演进半年、易变月度、产品季度复核样本；
        易变层价格与规则以官网为准，过期自动降权。本站只讲方法，不承诺任何收入结果。
      </p>
    </div>
  );
}

// ---------- 阶段学习：左侧阶段目录 + 指南式阅读（阶段 0–9 全部展开） ----------
interface StageExtras {
  deep: Record<number, DeepStage> | null;
  deepReviewDate: string;
  p1: P1Section[];
  /** P3：融合/纵深内容加载失败显式报错并可重试，不再无限等待 */
  error: boolean;
  retry: () => void;
}
function useStageExtras(): StageExtras {
  const [extras, setExtras] = useState<Omit<StageExtras, "error" | "retry">>(
    { deep: null, deepReviewDate: "", p1: [] });
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setError(false);
    Promise.all([loadBundle<DeepBundle>("deep"), loadBundle<P1Bundle>("p1")])
      .then(([deepBundle, p1Bundle]) => {
        if (!cancelled) {
          setExtras({ deep: deepBundle.stages, deepReviewDate: deepBundle.reviewDate, p1: p1Bundle.sections });
        }
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [nonce]);
  return { ...extras, error, retry: () => setNonce((n) => n + 1) };
}

function ExtrasError({ label, retry }: { label: string; retry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-dashed border-[var(--coral)] p-6 text-center">
      <p className="text-sm font-semibold">{label}加载失败</p>
      <p className="mt-1 text-sm text-[var(--dim)]">可能是网络中断。检查网络后点重试，不必刷新整页。</p>
      <button type="button" onClick={retry} aria-label={`重试加载${label}`}
        className="mt-3 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
        重试加载
      </button>
    </div>
  );
}
const p1ForStageIn = (p1: P1Section[], stageNo: number, afterNo: string) =>
  p1.filter((sec) => sec.stage === stageNo && sec.afterNo === afterNo);
const p1ForProductIn = (p1: P1Section[], after: string) =>
  p1.filter((sec) => sec.productAfter === after);

function StagesView(props: CardProps & {
  stageNo: number; setStageNo: (no: number) => void; go: (v: View) => void;
}) {
  const stage = GUIDE_STAGES[props.stageNo] ?? (GUIDE_STAGES[0] as GuideStage);
  const extras = useStageExtras();
  return (
    <section aria-label="阶段学习">
      <SectionHead title="阶段学习" sub="《AI 编程全栈学习指南》主体：按阶段顺序学，每阶段目标、工具、小节、代码、清单、自测齐全" />
      <PagePosition text="阶段 = 主路径（按顺序学）。上游是蓝图的诊断与验证关口，下游把能力交给产品 19 步做成产品。"
        links={[
          { label: "上游 · 学习蓝图与关口", hash: "#/blueprint/blueprint-gate" },
          { label: "下游 · 产品生产 19 步", hash: "#/product" },
          { label: "系统图谱（知识地图）", hash: "#/blueprint/knowledge-map" },
        ]} />
      <div className="mt-5 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside aria-label="阶段目录" className="lg:sticky lg:top-40 lg:self-start">
          <div className="flex flex-wrap gap-1.5 lg:flex-col lg:flex-nowrap lg:gap-1" role="group" aria-label="选择阶段">
            {GUIDE_STAGES.map((st) => {
              const active = st.no === stage.no;
              const prog = stageProgress(st.no, props.markOf);
              return (
                <button key={st.no} type="button" aria-pressed={active}
                  aria-label={`阶段 ${st.no} ${st.title}`}
                  onClick={() => props.setStageNo(st.no)}
                  className={`rounded-full px-3 py-1.5 text-left text-sm lg:flex lg:items-center lg:gap-2.5 lg:rounded-xl lg:px-3.5 lg:py-2.5 lg:text-[15px] ${active ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)] lg:border-transparent lg:bg-transparent lg:hover:bg-[var(--surface)]"}`}>
                  <span className="font-mono2 text-xs lg:text-xs">{st.no}</span>
                  <span className="lg:flex-1">{st.title}</span>
                  {prog && <span className="font-mono2 hidden text-xs opacity-70 lg:block">{prog.done}/{prog.total}</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-4 hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:block">
            <p className="text-sm font-semibold">怎么用阶段页</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-6 text-[var(--dim)]">
              <li>先看目标与产出，再按小节顺序读</li>
              <li>每小节做完最小实践再标记掌握</li>
              <li>代码示例复制到自己项目跑通才算数</li>
              <li>阶段清单与自测全过，再进下一阶段</li>
            </ul>
          </div>
        </aside>
        <div className="min-w-0">
          {STAGE_SAMPLES[stage.no]
            ? <StageSampleView stage={stage} extras={extras} {...props} />
            : <StageOutlineView stage={stage} setStageNo={props.setStageNo} />}
        </div>
      </div>
    </section>
  );
}

function StageOutlineView({ stage, setStageNo }: { stage: GuideStage; setStageNo: (no: number) => void }) {
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-8">
      <p className="font-mono2 text-xs text-[var(--dim)]">阶段 {stage.no} / 共 10 阶段</p>
      <h3 className="font-display mt-1 text-2xl font-bold lg:text-3xl">阶段 {stage.no} · {stage.title}</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <p className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm leading-6"><span className="font-semibold">阶段目标：</span>{stage.goal}</p>
        <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6"><span className="font-semibold">前置：</span>{stage.prereq}</p>
        <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6"><span className="font-semibold">预计产出：</span>{stage.output}</p>
      </div>
      <h4 className="font-display mt-6 font-bold">本阶段小节（路线）</h4>
      <ol className="mt-2 grid gap-2 sm:grid-cols-2">
        {stage.outline.map((o, i) => (
          <li key={o} className="rounded-xl border border-[var(--border)] p-3 text-sm">
            <span className="font-mono2 mr-2 text-xs text-[var(--accent)]">{stage.no}.{i + 1}</span>{o}
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">
        本阶段正文包含：本阶段工具、小节正文、代码示例、常见坑、最小实践、阶段清单、自测与互动练习。
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => setStageNo(0)}
          className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">看阶段 0</button>
        <button type="button" onClick={() => setStageNo(8)}
          className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold">看阶段 8 · AI 产品工程</button>
      </div>
    </article>
  );
}

function StageSampleView(props: CardProps & {
  stage: GuideStage; setStageNo: (no: number) => void; go: (v: View) => void;
  extras: StageExtras;
}) {
  const { stage } = props;
  const sample = STAGE_SAMPLES[stage.no] as NonNullable<(typeof STAGE_SAMPLES)[number]>;
  const [copied, setCopied] = useState("");
  const prog = stageProgress(stage.no, props.markOf);
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(sample.code); setCopied("代码已复制"); }
    catch { setCopied("复制失败，请长按文本手动复制"); }
  };
  if (DEEP_STAGE_NOS.includes(stage.no)) {
    if (!props.extras.deep) {
      if (props.extras.error) {
        return <ExtrasError label={`阶段 ${stage.no} 融合版内容`} retry={props.extras.retry} />;
      }
      return (
        <p role="status" className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--dim)]">
          正在加载阶段 {stage.no} 融合版内容…
        </p>
      );
    }
    return <DeepStageView {...props} />;
  }
  return (
    <article aria-label={`阶段 ${stage.no} ${stage.title}`} className="min-w-0">
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-8">
        <p className="font-mono2 text-xs text-[var(--dim)]">
          阶段 {stage.no} / 共 10 阶段
          {STAGE_META[stage.no] && <> · 建议时长 {durationLabel(STAGE_META[stage.no] as (typeof STAGE_META)[number])}（以清单验收为准）</>}
          {prog && <> · 本阶段样本条目已掌握 {prog.done}/{prog.total}</>}
        </p>
        <h3 className="font-display mt-1 text-2xl font-bold lg:text-3xl">阶段 {stage.no} · {stage.title}</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <p className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm leading-6"><span className="font-semibold">阶段目标：</span>{stage.goal}</p>
          <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6"><span className="font-semibold">前置：</span>{stage.prereq}</p>
          <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6"><span className="font-semibold">预计产出：</span>{stage.output}</p>
        </div>
        <p className="mt-3 rounded-xl border border-[var(--accent)] p-3 text-[15px] leading-7">{sample.aiHow}</p>
        <StageTaskCardView stageNo={stage.no} />
        {stage.no === 0 && (
          <div>
            <FlowRow label="环境配置顺序" steps={["终端", "Git", "Node / Python（版本管理器）", "包管理器", "PATH / 虚拟环境 / .env", "AI 编辑器 / CLI Agent", "验证命令逐个敲"]} />
            <FlowRow label="一次点击的请求链路" steps={["用户点击（前端）", "API 请求 HTTPS", "后端验登录/权限/参数", "数据库 · AI 模型 · 支付", "返回状态码 + JSON", "前端渲染成功/空/错"]} />
            <pre aria-label="典型项目目录树" className="font-mono2 mt-3 overflow-x-auto whitespace-pre rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-[13px] leading-relaxed">{`my-app/
├─ README.md / AGENTS.md     说明书 / 智能体守则
├─ package.json + 锁文件      依赖与启动命令
├─ .gitignore / .env.example  不提交清单 / 变量模板
├─ public/                    原样发布的静态文件
├─ src/  components/ pages/ api/ lib/ data/ styles/
├─ server/    后端：接口·鉴权·数据库·AI 调用
├─ tests/     测试        ├─ docs/   规格与运维文档
├─ node_modules/  依赖本体（生成，勿改勿提交）
└─ dist/          构建产物（生成，勿手改）`}</pre>
          </div>
        )}
        {stage.no === 8 && (
          <FlowRow label="AI 功能上线链路" steps={["模型选型与算账", "后端 API + 流式", "结构化输出校验", "RAG / Agent + 护栏", "评测集回归", "限流与成本告警"]} />
        )}
        {stage.no !== 0 && stage.no !== 8 && (
          <FlowRow label={`阶段 ${stage.no} 小节路线`} steps={sample.sections.map((sec) => sec.title.split("：")[0] ?? sec.title)} />
        )}
      </header>

      {props.extras.p1.filter((p1) => p1.stage === stage.no).length > 0 && (
        <nav aria-label={`阶段 ${stage.no} 纵深小节目录`} className="mt-6 rounded-2xl border border-dashed border-[var(--accent)] bg-[var(--surface)] p-5">
          <p className="text-sm font-semibold">本阶段纵深小节（织入下方对应小节之后）</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {props.extras.p1.filter((p1) => p1.stage === stage.no).map((p1) => (
              <button key={p1.id} type="button" onClick={() => scrollToAnchor(`p1-sec-${p1.id}`)}
                aria-label={`跳到纵深小节：${p1.title}`}
                className="rounded-full border border-[var(--accent)] px-3 py-1.5 text-sm hover:bg-[var(--accent-soft)]">
                {p1.title.split("：")[0]} · {p1.layer}层
              </button>
            ))}
          </div>
        </nav>
      )}

      {props.extras.error && (
        <div className="mt-6">
          <ExtrasError label="纵深小节" retry={props.extras.retry} />
        </div>
      )}
      <Lazy label={`阶段 ${stage.no} 原文全文`}>
        <OriginalStageFull stageNo={stage.no} />
      </Lazy>

      <section aria-label="本阶段补强" className="mt-12 border-t-2 border-[var(--border)] pt-6">
        <h4 className="font-display text-2xl font-bold">本阶段补强（新增内容）</h4>
        <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          以下为在原指南之外补入的工具、系统专题、产品商业与排错条目，配合上面的原文一起学；原文厚度不因此删减。
        </p>
      </section>

      <section aria-label="本阶段工具" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-display text-xl font-bold">本阶段工具</h4>
          <button type="button" onClick={() => props.go("tools")}
            className="text-sm font-semibold text-[var(--accent)]">工具生态与选型 →</button>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sample.toolIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i).map((item) => (
            <ItemCard key={item.id} item={item} mark={props.markOf(item.id)} onOpen={props.onOpen} onMark={props.onMark} />
          ))}
        </div>
      </section>

      {sample.sections.map((sec) => {
        const items = sec.itemIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i);
        const lead = items[0];
        return (
          <div key={sec.no}>
          <section aria-label={`${sec.no} ${sec.title}`}
            className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
            <p className="font-mono2 text-xs text-[var(--accent)]">{sec.no}</p>
            <h4 className="font-display mt-1 text-xl font-bold lg:text-2xl">{sec.title}</h4>
            <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{sec.intro}</p>
            {lead && <InlineItem item={lead} mark={props.markOf(lead.id)} onOpen={props.onOpen} onMark={props.onMark} />}
            {items.length > 1 && (
              <div className="mt-4">
                <p className="text-sm font-semibold">本小节条目（点开读全文）</p>
                <div className="mt-2 space-y-1.5">
                  {items.slice(1).map((item) => (
                    <div key={item.id} className="flex items-center gap-2 rounded-xl border border-[var(--border)] p-2.5">
                      <button type="button" onClick={() => props.onOpen(item)}
                        aria-label={`查看条目：${displayTitle(item)}`}
                        className="min-w-0 flex-1 text-left text-sm">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <LevelBadge level={item.level} />
                          <span className="font-semibold">{displayTitle(item)}</span>
                          <span className="text-xs text-[var(--dim)]">{KIND_LABEL[item.kind]}</span>
                          {props.markOf(item.id).mastered && <span className="text-xs font-semibold text-[var(--accent)]">✓ 已掌握</span>}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{item.summary}</span>
                      </button>
                      <button type="button" aria-pressed={props.markOf(item.id).mastered}
                        aria-label={`${props.markOf(item.id).mastered ? "取消已掌握" : "标记已掌握"}：${displayTitle(item)}`}
                        onClick={() => props.onMark(item, "mastered")}
                        className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs ${props.markOf(item.id).mastered ? "border border-[var(--accent)] bg-[var(--accent-soft)] font-semibold" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                        {props.markOf(item.id).mastered ? "✓" : "掌握"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
          {p1ForStageIn(props.extras.p1, stage.no, sec.no).map((p1) => (
            <P1SectionView key={p1.id} sec={p1} {...props} />
          ))}
          </div>
        );
      })}

      {(() => {
        const cats: Record<number, string[]> = {
          0: ["计算机与编程必备基础"], 1: ["前端与产品界面"], 2: ["前端与产品界面"],
          3: ["后端、API 与数据库"], 4: ["后端、API 与数据库"],
          5: ["后端、API 与数据库", "AI 应用开发"], 6: ["部署、运维与成本"],
          7: ["工程化、质量与安全"], 8: ["AI 应用开发"], 9: ["部署、运维与成本"],
        };
        const inSections = new Set(sample.sections.flatMap((sec) => sec.itemIds));
        const extra = ALL_ITEMS.filter((i) => i.kind === "knowledge" && !inSections.has(i.id)
          && ((cats[stage.no] ?? []).includes(i.category)
            || (stage.no === 0 && i.category.startsWith("开发环境与应用架构"))));
        return extra.length > 0 && (
          <section aria-label="本阶段延伸条目" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
            <h4 className="font-display text-xl font-bold">本阶段延伸条目</h4>
            <p className="mt-1 text-sm text-[var(--dim)]">与本阶段同属一个知识域、未排进小节的条目，学完小节后按需深入。</p>
            <div className="mt-3 grid gap-1.5 md:grid-cols-2">
              {extra.map((item) => (
                <button key={item.id} type="button" onClick={() => props.onOpen(item)}
                  aria-label={`查看延伸条目：${displayTitle(item)}`}
                  className="rounded-xl border border-[var(--border)] p-2.5 text-left text-sm hover:border-[var(--accent)]">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <LevelBadge level={item.level} />
                    <span className="font-semibold">{displayTitle(item)}</span>
                    {props.markOf(item.id).mastered && <span className="text-xs font-semibold text-[var(--accent)]">✓ 已掌握</span>}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{item.summary}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })()}

      <section aria-label="阶段代码示例" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">代码示例</h4>
        <p className="mt-2 text-sm font-semibold">{sample.codeTitle} <span className="font-mono2 text-xs text-[var(--dim)]">{sample.codeLang}</span></p>
        <pre className="font-mono2 mt-2 overflow-x-auto whitespace-pre rounded-xl bg-[var(--surface2)] p-4 text-[13px] leading-relaxed">{sample.code}</pre>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{sample.codeNote}</p>
        <button type="button" onClick={copyCode} aria-label={`复制代码示例：${sample.codeTitle}`}
          className="mt-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">复制代码</button>
        {copied && <span role="status" className="ml-2 text-sm text-[var(--dim)]">{copied}</span>}
      </section>

      <section aria-label="常见坑" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">常见坑</h4>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--coral)]">
          {sample.pitfalls.map((p) => <li key={p}>{p}</li>)}
        </ul>
        <h4 className="font-display mt-6 text-xl font-bold">最小实践</h4>
        <p className="mt-2 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">{sample.practice}</p>
      </section>

      <section aria-label="阶段清单" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">阶段清单（逐项验收）</h4>
        <div className="mt-3 space-y-1.5">
          {sample.checklist.map((c, i) => (
            <CheckRow key={c} checkId={`stage-check-${stage.no}-${i + 1}`} stageNo={stage.no} title={c} />
          ))}
        </div>
        <CheckProgress ids={sample.checklist.map((_, i) => `stage-check-${stage.no}-${i + 1}`)} label="已验收" />
      </section>

      <section aria-label="阶段自测" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">阶段自测（先答再展开）</h4>
        <SelfTestList stageNo={stage.no} items={sample.selfTest} idPrefix={`stage-self-${stage.no}`} />
      </section>

      <StageExercise stageNo={stage.no} />

      <section aria-label="下一步" className="mt-8 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">下一步</h4>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{sample.nextNote}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {sample.nextStage !== stage.no ? (
            <button type="button" onClick={() => props.setStageNo(sample.nextStage)}
              aria-label={`下一阶段：阶段 ${sample.nextStage} ${GUIDE_STAGES[sample.nextStage]?.title ?? ""}`}
              className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
              阶段 {sample.nextStage} · {GUIDE_STAGES[sample.nextStage]?.title} →
            </button>
          ) : (
            <button type="button" onClick={() => props.go("product")}
              aria-label="进入扩展篇 B：产品与一人公司"
              className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
              扩展篇 B · 产品与一人公司 →
            </button>
          )}
          {sample.scenarioIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i).map((item) => (
            <button key={item.id} type="button" onClick={() => props.onOpen(item)}
              aria-label={`相关场景：${displayTitle(item)}`}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold">
              场景：{displayTitle(item)}
            </button>
          ))}
          <button type="button" onClick={() => props.go("encyclopedia")}
            className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold">查百科排错</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
          {stage.no > 0 && (
            <button type="button" onClick={() => props.setStageNo(stage.no - 1)}
              aria-label={`上一阶段：阶段 ${stage.no - 1}`}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
              ← 阶段 {stage.no - 1}
            </button>
          )}
          {stage.no < 9 && (
            <button type="button" onClick={() => props.setStageNo(stage.no + 1)}
              aria-label={`下一阶段：阶段 ${stage.no + 1}`}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
              阶段 {stage.no + 1} →
            </button>
          )}
        </div>
      </section>
    </article>
  );
}

// 阶段 3/8/9 融合版：新叙事为主线，原文小节织入对应小节，
// 原文清单/测验保留在验收区；不再是「原文 + 后半补强」拼接。
const DEEP_METAPHOR_DESC: Record<number, string> = {
  3: "后端就像大楼的水电总控制室，处理路由分发、水质过滤（数据校验）、安全安保（鉴权）与排污。",
  8: "大模型是高智商但容易幻想的管家。RAG 是管家的专属参考书，Agent 是给管家的机械手臂，评测是管家考核表。",
  9: "云与规模化运维就像是国际机场调度塔：调度航线（VPC 网络）、流量控制（Rate Limit）、快速通道（语义缓存）与备用降落跑道（灾备恢复）。",
};
function DeepStageView(props: CardProps & {
  stage: GuideStage; setStageNo: (no: number) => void; go: (v: View) => void;
  extras: StageExtras;
}) {
  const { stage } = props;
  const deep = props.extras.deep?.[stage.no] as DeepStage;
  const sample = STAGE_SAMPLES[stage.no] as NonNullable<(typeof STAGE_SAMPLES)[number]>;
  const meta = STAGE_META[stage.no];
  const prog = stageProgress(stage.no, props.markOf);
  return (
    <article aria-label={`阶段 ${stage.no} ${stage.title}`} className="min-w-0">
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-8">
        <p className="font-mono2 text-xs text-[var(--dim)]">
          阶段 {stage.no} / 共 10 阶段 · 融合重写版（复核 {props.extras.deepReviewDate}）
          {prog && <> · 本阶段样本条目已掌握 {prog.done}/{prog.total}</>}
        </p>
        <h3 className="font-display mt-1 text-2xl font-bold lg:text-3xl">阶段 {stage.no} · {stage.title}</h3>
        <p className="mt-3 max-w-4xl text-[15px] leading-7 lg:text-base lg:leading-8">{deep.thesis}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <p className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm leading-6"><span className="font-semibold">阶段目标：</span>{stage.goal}</p>
          <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6"><span className="font-semibold">前置：</span>{stage.prereq}</p>
          <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6"><span className="font-semibold">预计产出：</span>{stage.output}</p>
        </div>
        <p className="mt-3 rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6">
          <span className="font-semibold">建议时长 {deep.duration}（每周 8–12 小时，全阶段统一口径）：</span>{deep.durationNote}
        </p>
        <p className="mt-3 rounded-xl border border-[var(--accent)] p-3 text-[15px] leading-7">{sample.aiHow}</p>
        <StageTaskCardView stageNo={stage.no} />
        <FlowRow label={`阶段 ${stage.no} 主线`} steps={deep.flow} />
        {meta && (
          <p className="mt-3 text-sm leading-6 text-[var(--dim)]">
            原文保留：{meta.sections} 小节、{meta.codes} 个代码示例、
            {meta.checks} 条清单、{meta.quizzes} 道测验，已织入下列小节与验收区。
            比喻「{meta.metaphor}」：{DEEP_METAPHOR_DESC[stage.no]}
          </p>
        )}
        <nav aria-label={`阶段 ${stage.no} 小节目录`} className="mt-4">
          <p className="text-sm font-semibold">本阶段小节目录</p>
          <ol className="mt-2 grid gap-1.5 md:grid-cols-2">
            {deep.sections.flatMap((sec) => [
              <li key={sec.no}>
                <button type="button" onClick={() => scrollToAnchor(`deep-sec-${sec.no}`)}
                  aria-label={`跳到小节 ${sec.no} ${sec.title}`}
                  className="w-full rounded-xl border border-[var(--border)] p-2.5 text-left text-sm hover:border-[var(--accent)]">
                  <span className="font-mono2 mr-2 text-xs text-[var(--accent)]">{sec.no}</span>
                  <span className="font-semibold">{sec.title}</span>
                  <span className="ml-2 rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs text-[var(--dim)]">{sec.level}</span>
                  {sec.origSecIds.length > 0 && (
                    <span className="mt-0.5 block text-xs text-[var(--dim)]">含原文小节 {sec.origSecIds.join("、")}</span>
                  )}
                </button>
              </li>,
              ...p1ForStageIn(props.extras.p1, stage.no, sec.no).map((p1) => (
                <li key={p1.id}>
                  <button type="button" onClick={() => scrollToAnchor(`p1-sec-${p1.id}`)}
                    aria-label={`跳到纵深小节：${p1.title}`}
                    className="w-full rounded-xl border border-dashed border-[var(--accent)] p-2.5 text-left text-sm hover:bg-[var(--accent-soft)]">
                    <span className="font-mono2 mr-2 text-xs text-[var(--accent)]">纵深</span>
                    <span className="font-semibold">{p1.title}</span>
                    <span className="ml-2 rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs text-[var(--dim)]">{p1.level} · {p1.layer}层</span>
                  </button>
                </li>
              )),
            ])}
          </ol>
        </nav>
      </header>

      <section aria-label="本阶段工具" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="font-display text-xl font-bold">本阶段工具</h4>
          <button type="button" onClick={() => props.go("tools")}
            className="text-sm font-semibold text-[var(--accent)]">工具生态与选型 →</button>
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">工具价格与平台规则复核日期 {props.extras.deepReviewDate}，以官网为准。</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sample.toolIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i).map((item) => (
            <ItemCard key={item.id} item={item} mark={props.markOf(item.id)} onOpen={props.onOpen} onMark={props.onMark} />
          ))}
        </div>
      </section>

      {deep.sections.map((sec) => {
        const items = sec.itemIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i);
        return (
          <div key={sec.no}>
          <section id={`deep-sec-${sec.no}`} aria-label={`${sec.no} ${sec.title}`}
            className="mt-8 scroll-mt-32 lg:scroll-mt-40 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
            <p className="font-mono2 text-xs text-[var(--accent)]">
              {sec.no} · {sec.level}
              {sec.origSecIds.length > 0 && <> · 含原文小节 {sec.origSecIds.join("、")}</>}
            </p>
            <h4 className="font-display mt-1 text-xl font-bold lg:text-2xl">{sec.title}</h4>
            <Lazy label="小节正文"><Markdown text={sec.body} /></Lazy>
            {sec.codes.map((c) => (
              <Lazy key={c.title} label="代码示例">
                <CopyCode title={c.title} language={c.lang} code={c.code} explanation={c.note} />
              </Lazy>
            ))}
            <Lazy label="时代注脚">
              <EraNotes text={`${sec.title} ${sec.body} ${sec.codes.map((c) => c.code).join(" ")}`} />
            </Lazy>
            {sec.origSecIds.map((id) => (
              <Lazy key={id} label={`原文小节 ${id}`}>
                <OriginalSectionById stageNo={stage.no} secId={id} />
              </Lazy>
            ))}
            <h5 className="font-display mt-6 font-bold">常见坑</h5>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--coral)]">
              {sec.pitfalls.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <h5 className="font-display mt-5 font-bold">最小实践与验收</h5>
            <p className="mt-2 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">{sec.practice}</p>
            {sec.volatile && (
              <p className="mt-3 text-xs leading-6 text-[var(--dim)]">易过期内容：{sec.volatile}</p>
            )}
            {items.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold">本小节条目（点开读全文，可收藏/标记掌握）</p>
                <div className="mt-2 space-y-1.5">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 rounded-xl border border-[var(--border)] p-2.5">
                      <button type="button" onClick={() => props.onOpen(item)}
                        aria-label={`查看条目：${displayTitle(item)}`}
                        className="min-w-0 flex-1 text-left text-sm">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <LevelBadge level={item.level} />
                          <span className="font-semibold">{displayTitle(item)}</span>
                          <span className="text-xs text-[var(--dim)]">{KIND_LABEL[item.kind]}</span>
                          {props.markOf(item.id).mastered && <span className="text-xs font-semibold text-[var(--accent)]">✓ 已掌握</span>}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{item.summary}</span>
                      </button>
                      <button type="button" aria-pressed={props.markOf(item.id).mastered}
                        aria-label={`${props.markOf(item.id).mastered ? "取消已掌握" : "标记已掌握"}：${displayTitle(item)}`}
                        onClick={() => props.onMark(item, "mastered")}
                        className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs ${props.markOf(item.id).mastered ? "border border-[var(--accent)] bg-[var(--accent-soft)] font-semibold" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                        {props.markOf(item.id).mastered ? "✓" : "掌握"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
          {p1ForStageIn(props.extras.p1, stage.no, sec.no).map((p1) => (
            <P1SectionView key={p1.id} sec={p1} {...props} />
          ))}
          </div>
        );
      })}

      <section aria-label="阶段验收清单" className="mt-10 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">阶段 {stage.no} 验收清单（融合版）</h4>
        <p className="mt-1 text-sm text-[var(--dim)]">逐项验收，全过才算本阶段完成；下方另保留原文打卡清单与原文测验。</p>
        <div className="mt-3 space-y-1.5">
          {deep.checklist.map((c, i) => (
            <CheckRow key={c} checkId={`deep-check-${stage.no}-${i + 1}`} stageNo={stage.no} title={c} />
          ))}
        </div>
        <CheckProgress ids={deep.checklist.map((_, i) => `deep-check-${stage.no}-${i + 1}`)} label="已验收" />
      </section>

      <Lazy label="原文清单与测验">
        <OriginalChecklistQuiz stageNo={stage.no} />
      </Lazy>

      <section aria-label="阶段自测" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">阶段自测（融合版，先答再展开）</h4>
        <SelfTestList stageNo={stage.no} items={deep.selfTest} idPrefix={`deep-self-${stage.no}`} />
      </section>

      <StageExercise stageNo={stage.no} />

      <section aria-label="下一步" className="mt-8 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">下一步</h4>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{sample.nextNote}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {sample.nextStage !== stage.no ? (
            <button type="button" onClick={() => props.setStageNo(sample.nextStage)}
              aria-label={`下一阶段：阶段 ${sample.nextStage} ${GUIDE_STAGES[sample.nextStage]?.title ?? ""}`}
              className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
              阶段 {sample.nextStage} · {GUIDE_STAGES[sample.nextStage]?.title} →
            </button>
          ) : (
            <button type="button" onClick={() => props.go("product")}
              aria-label="进入扩展篇 B：产品与一人公司"
              className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
              扩展篇 B · 产品与一人公司 →
            </button>
          )}
          {sample.scenarioIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i).map((item) => (
            <button key={item.id} type="button" onClick={() => props.onOpen(item)}
              aria-label={`相关场景：${displayTitle(item)}`}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold">
              场景：{displayTitle(item)}
            </button>
          ))}
          <button type="button" onClick={() => props.go("encyclopedia")}
            className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold">查百科排错</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
          {stage.no > 0 && (
            <button type="button" onClick={() => props.setStageNo(stage.no - 1)}
              aria-label={`上一阶段：阶段 ${stage.no - 1}`}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
              ← 阶段 {stage.no - 1}
            </button>
          )}
          {stage.no < 9 && (
            <button type="button" onClick={() => props.setStageNo(stage.no + 1)}
              aria-label={`下一阶段：阶段 ${stage.no + 1}`}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
              阶段 {stage.no + 1} →
            </button>
          )}
        </div>
      </section>
    </article>
  );
}

// P1 纵深小节：织入阶段/扩展篇对应小节之后，完整正文+要点+坑+实践+验收，带时效台账标注
function P1SectionView(props: CardProps & { sec: P1Section }) {
  const { sec } = props;
  const items = sec.itemIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i);
  const info = LAYER_INFO[sec.layer];
  return (
    <section id={`p1-sec-${sec.id}`} aria-label={`纵深：${sec.title}`}
      className="mt-8 scroll-mt-32 lg:scroll-mt-40 rounded-2xl border border-dashed border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-7">
      <p className="font-mono2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--accent)]">
        <span>纵深 · {sec.placeLabel}</span>
        <LevelBadge level={sec.level} />
        <span className={`rounded px-1.5 py-0.5 text-xs ${sec.layer === "易变"
          ? "border border-[var(--coral)] text-[var(--coral)]"
          : "border border-[var(--border)] text-[var(--dim)]"}`}>
          {sec.layer}层（{info.cycleLabel}）· 复核 {sec.reviewed} · 下次 {sec.nextReview}
        </span>
      </p>
      <h4 className="font-display mt-1 text-xl font-bold lg:text-2xl">{sec.title}</h4>
      <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{sec.summary}</p>
      <Lazy label="纵深小节正文"><Markdown text={sec.body} /></Lazy>
      <h5 className="font-display mt-6 font-bold">要点</h5>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-7">
        {sec.points.map((pt) => <li key={pt}>{pt}</li>)}
      </ul>
      <h5 className="font-display mt-5 font-bold">常见坑</h5>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--coral)]">
        {sec.pitfalls.map((pt) => <li key={pt}>{pt}</li>)}
      </ul>
      <h5 className="font-display mt-5 font-bold">最小实践</h5>
      <p className="mt-2 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">{sec.practice}</p>
      <h5 className="font-display mt-5 font-bold">验收</h5>
      <p className="mt-2 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">{sec.acceptance}</p>
      <p className="mt-3 text-xs leading-6 text-[var(--dim)]">
        时效台账：{sec.layer}层（{info.cycleLabel}），复核日期 {sec.reviewed}，下次复核 {sec.nextReview}。{info.rule}
      </p>
      {sec.layer === "易变" && (() => {
        const official = officialSourcesFor(sec.title, sec.placeLabel);
        return (
          <p className="mt-2 text-sm leading-6">
            <span className="font-semibold">官方来源（核对日期 {official.checked}）：</span>
            {official.sources.map((src) => (
              <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer"
                aria-label={`打开官方来源：${src.name}（新窗口）`}
                className="ml-2 font-semibold text-[var(--accent)] underline">
                {src.name} ↗
              </a>
            ))}
            <span className="block text-xs text-[var(--dim)]">
              {official.matched ? "价格/额度/规则以官方页面当日为准。" : "同类官方核对入口（非本节厂商页），具体规则以对应平台官方页为准。"}
            </span>
          </p>
        );
      })()}
      {items.length > 0 && (
        <div className="mt-5">
          <p className="text-sm font-semibold">关联条目（点开读全文，可收藏/标记掌握）</p>
          <div className="mt-2 space-y-1.5">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-2 rounded-xl border border-[var(--border)] p-2.5">
                <button type="button" onClick={() => props.onOpen(item)}
                  aria-label={`查看条目：${displayTitle(item)}`}
                  className="min-w-0 flex-1 text-left text-sm">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <LevelBadge level={item.level} />
                    <span className="font-semibold">{displayTitle(item)}</span>
                    <span className="text-xs text-[var(--dim)]">{KIND_LABEL[item.kind]}</span>
                    {props.markOf(item.id).mastered && <span className="text-xs font-semibold text-[var(--accent)]">✓ 已掌握</span>}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{item.summary}</span>
                </button>
                <button type="button" aria-pressed={props.markOf(item.id).mastered}
                  aria-label={`${props.markOf(item.id).mastered ? "取消已掌握" : "标记已掌握"}：${displayTitle(item)}`}
                  onClick={() => props.onMark(item, "mastered")}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs ${props.markOf(item.id).mastered ? "border border-[var(--accent)] bg-[var(--accent-soft)] font-semibold" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                  {props.markOf(item.id).mastered ? "✓" : "掌握"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// 小节首条正文直接展开：定义、要点、代码、坑、实践、验收
function InlineItem({ item, mark, onOpen, onMark }: {
  item: Item; mark: Mark; onOpen: (i: Item) => void; onMark: (i: Item, f: MarkField) => void;
}) {
  return (
    <div className="mt-4 rounded-2xl bg-[var(--bg)] p-4 lg:p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <LevelBadge level={item.level} />
        <span className="font-mono2 text-xs text-[var(--dim)]">{KIND_LABEL[item.kind]} · {item.category}</span>
        {mark.mastered && <span className="text-xs font-semibold text-[var(--accent)]">✓ 已掌握</span>}
      </div>
      <button type="button" onClick={() => onOpen(item)} aria-label={`查看全文：${displayTitle(item)}`} className="mt-1.5 text-left">
        <span className="font-display text-lg font-bold leading-snug">{displayTitle(item)}</span>
      </button>
      <p className="mt-1.5 max-w-4xl text-[15px] leading-7">{item.summary}</p>
      {item.analogy && <p className="mt-2 rounded-xl bg-[var(--surface2)] p-3 text-[15px] leading-7">小白类比：{item.analogy}</p>}
      {item.points.length > 0 && (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-7">
          {item.points.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      {(item.codes ?? []).slice(0, 1).map((c) => (
        <div key={c.title} className="mt-3">
          <p className="text-sm font-semibold">{c.title} <span className="font-mono2 text-xs text-[var(--dim)]">{c.language}</span></p>
          <pre className="font-mono2 mt-1 overflow-x-auto whitespace-pre rounded-xl bg-[var(--surface2)] p-3 text-[13px] leading-relaxed">{c.code}</pre>
          <p className="mt-1.5 text-[15px] leading-7 text-[var(--dim)]">{c.note}</p>
        </div>
      ))}
      {item.pitfalls.length > 0 && (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-[var(--coral)]">
          {item.pitfalls.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      {item.practice && <p className="mt-3 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7"><span className="font-semibold">最小实践：</span>{item.practice}</p>}
      {item.acceptance && <p className="mt-2 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7"><span className="font-semibold">验收：</span>{item.acceptance}</p>}
      <div className="mt-3 flex max-w-md gap-1.5">
        <MarkButton label={mark.favorite ? "已收藏" : "收藏"} active={mark.favorite}
          ariaLabel={`${mark.favorite ? "取消收藏" : "收藏"}：${displayTitle(item)}`} onClick={() => onMark(item, "favorite")} />
        <MarkButton label={mark.inList ? "在清单" : "加清单"} active={mark.inList}
          ariaLabel={`${mark.inList ? "移出学习清单" : "加入学习清单"}：${displayTitle(item)}`} onClick={() => onMark(item, "inList")} />
        <MarkButton label={mark.mastered ? "已掌握" : "标记掌握"} active={mark.mastered}
          ariaLabel={`${mark.mastered ? "取消已掌握" : "标记已掌握"}：${displayTitle(item)}`} onClick={() => onMark(item, "mastered")} />
      </div>
    </div>
  );
}

function StageExercise({ stageNo }: { stageNo: number }) {
  const quizzes = STAGE_EXERCISES[stageNo] ?? [];
  if (quizzes.length === 0) return null;
  return (
    <section id={`stage-exercise-${stageNo}`} aria-label="互动练习"
      className="mt-8 scroll-mt-32 lg:scroll-mt-40 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-5 lg:p-7">
      <QuizList quizzes={quizzes} title="互动练习（教学模拟，四选项）"
        note="首次/到期为正式作答；答错先给提示，提示后再答与同会话重答是练习模式，不刷连对、错题与到期。" />
    </section>
  );
}

// P0 项目螺旋：每阶段 AI 任务卡（澄清/SPEC/计划/实现/审查/交付）+ 最小门禁（Git/测试/安全）
function StageTaskCardView({ stageNo }: { stageNo: number }) {
  const card = STAGE_TASK_CARDS[stageNo];
  if (!card) return null;
  return (
    <section aria-label={`阶段 ${stageNo} AI 任务卡与最小门禁`}
      className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--bg)] p-4 lg:p-5">
      <p className="font-mono2 text-xs text-[var(--dim)]">项目螺旋 · 本阶段任务卡（AI 方法论挂在每阶段，不再独立学）</p>
      <p className="mt-1.5 text-[15px] font-semibold leading-7">{card.project}</p>
      <ol className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {card.steps.map(([name, action], i) => (
          <li key={name} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
            <p className="text-sm font-bold">
              <span className="font-mono2 mr-1.5 text-xs text-[var(--accent)]">{i + 1}</span>{name}
            </p>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{action}</p>
          </li>
        ))}
      </ol>
      <div className="mt-3 grid gap-2 md:grid-cols-3">
        {([["Git 门禁", card.gates.git], ["测试门禁", card.gates.test], ["安全门禁", card.gates.security]] as const).map(([name, gate]) => (
          <p key={name} className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm leading-6">
            <span className="font-semibold">{name}：</span>{gate}
          </p>
        ))}
      </div>
      <p className="mt-2 text-xs leading-5 text-[var(--dim)]">
        最小门禁每阶段都过，不等到阶段 7 才补；阶段 7 保留纵深（测试分层 / CI / 审查 / 可观测成体系）。
      </p>
    </section>
  );
}

function FlowRow({ steps, label }: { steps: string[]; label: string }) {
  return (
    <ol aria-label={label} className="mt-3 flex flex-wrap items-stretch gap-1.5">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-medium">
            <span className="font-mono2 mr-1.5 text-xs text-[var(--accent)]">{i + 1}</span>{s}
          </span>
          {i < steps.length - 1 && <span aria-hidden="true" className="text-[var(--dim)]">→</span>}
        </li>
      ))}
    </ol>
  );
}

// ---------- AI 方法论（贯穿层） ----------
function MethodView(props: CardProps) {
  const [level, setLevel] = useState<Level | "全部">("全部");
  const pick = (ids: string[]) => ids.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i)
    .filter((i) => level === "全部" || i.level === level);
  const cats = ["AI 编程认知与范式", "提示、上下文与规格工程", "AI 编程工具全景"];
  const items = ALL_ITEMS.filter((i) => i.kind === "knowledge" && cats.includes(i.category)
    && (level === "全部" || i.level === level));
  const tutorReview = pick(["deep-k-ai-tutor", "deep-k-ai-code-review", "d4-k6", "mig-k-agent-permissions",
    "deep-tpl-clarify-prompt", "deep-tpl-implement-prompt", "deep-tpl-review-prompt", "mig-tpl-ai-review"]);
  const simulators = ALL_ITEMS.filter((i) => i.id.startsWith("mig-sc-")
    && (level === "全部" || i.level === level));
  return (
    <section aria-label="AI 方法论">
      <SectionHead title="AI 编程方法论" sub="贯穿阶段 0–9：2026 四件套（AGENTS.md / Skills / Spec / MCP 2026）+ 上下文工程 + 安全评测成本前置。原指南 AI 方法论全文、四层范式、六大工作模式、模拟器与导师/审查都在这里，补强条目附后" />
      <PagePosition text="方法论 = 贯穿层（怎么与 AI 协作）。上游是阶段学习的具体任务，下游沉淀为模板与自动化里的标准流程。"
        links={[
          { label: "上游 · 阶段学习", hash: "#/stage/0" },
          { label: "下游 · 模板与自动化", hash: "#/product/tpl-automation" },
        ]} />
      <FlowRow label="AI 编程方法闭环" steps={["需求澄清", "写 Spec（真相源）", "AGENTS.md 定规则", "拆小步任务", "AI 执行（权限沙箱）", "私有评测与门禁", "审 diff", "沉淀 Skill"]} />
      <h3 className="font-display mt-8 text-2xl font-bold">2026 四件套（必备，先看这里）</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        标准收敛：AGENTS.md 管常驻指令、Skills 管按需流程、Spec 管需求真相源、MCP 2026 无状态版连工具。
        上下文工程取代孤立提示词技巧，提示词只保留任务表达子集；vibe coding 降为原型技巧。
      </p>
      <ItemGrid items={pickItems(FOUR_PIECE_IDS)} {...props} />
      <h3 className="font-display mt-10 text-2xl font-bold">安全、评测、成本前置</h3>
      <ItemGrid items={pickItems([...SAFETY_FRONT_IDS, "u26-k-context-ops", "u26-k-cloud-agent-pr"])} {...props} />
      <HarnessSection {...props} />
      <Lazy label="AI 工作流原文"><WorkflowOriginal /></Lazy>
      <h3 className="font-display mt-10 text-2xl font-bold">原指南 AI 方法论全文</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        核心认知、四层范式、总工作模型、项目知识四层、核心文档、Skills、六大工作模式、门禁与权限、指令模板与最小落地版，逐条完整呈现。
      </p>
      <Lazy label="AI 方法论原文"><LibraryByKind kind="ai-coding" heading="AI 方法论原文" /></Lazy>
      <h3 className="font-display mt-12 text-2xl font-bold">互动模拟器（原文四台）</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        Spec 护栏、Agent 工具调用、RAG 租户隔离、聊天状态机：每个场景都对照「无护栏会发生什么」与「受控执行步骤」。
      </p>
      <Lazy label="互动模拟器"><SimulatorsOriginal /></Lazy>
      <h3 className="font-display mt-12 text-2xl font-bold">AI 导师与代码审查（原文）</h3>
      <Lazy label="导师与审查原文"><TutorReviewerOriginal /></Lazy>
      <h3 className="font-display mt-12 text-2xl font-bold">补强条目</h3>
      <LevelFilter level={level} setLevel={setLevel} />
      <h3 className="font-display mt-6 text-xl font-bold">方法论条目</h3>
      <ItemGrid items={items} {...props} />
      <h3 className="font-display mt-10 text-xl font-bold">AI 导师与代码审查</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">导师四模式提问法（讲解 / 代码 / 出题 / 排错）与审查五维清单：让 AI 教你、也让 AI 被审查。</p>
      <ItemGrid items={tutorReview} {...props} />
      <h3 className="font-display mt-10 text-xl font-bold">互动模拟器</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">教学模拟练习：Spec 护栏、Agent 人工审查、RAG 租户隔离、对话状态机，点开逐题作答。</p>
      <ItemGrid items={simulators} {...props} />
    </section>
  );
}

// ---------- 场景方案 ----------
function ScenariosView(props: CardProps & { goStage: (no: number) => void; anchor: string | null }) {
  const [level, setLevel] = useState<Level | "全部">("全部");
  const extras = useStageExtras();
  const { navigateHash } = useLearning();
  // 双主线标签：产品生产 19 步｜出海经营系统｜工具组合与预算｜全球收款｜90 天计划｜工作台｜模板自动化｜社会通识
  type ProductTab = "flow" | BizSection | "workspace" | "templates" | "social";
  const tabFromAnchor = (a: string | null): ProductTab => {
    if (!a) return "flow";
    if (a.startsWith("ops-tool")) return "tools";
    if (a === "ops-pay") return "pay";
    if (a.startsWith("ops90") || a === "ops-plan90") return "plan90";
    if (a.startsWith("ws-") || a === "ws") return "workspace";
    if (a.startsWith("tpl-")) return "templates";
    if (a.startsWith("soc-")) return "social";
    if (a.startsWith("ops-")) return "ops";
    return "flow";
  };
  const [tab, setTab] = useState<ProductTab>(() => tabFromAnchor(props.anchor));
  useEffect(() => { setTab(tabFromAnchor(props.anchor)); }, [props.anchor]);
  const goSection = (sec: BizSection) => {
    const hash = sec === "ops" ? "#/product/ops-mode"
      : sec === "tools" ? "#/product/ops-tools"
      : sec === "pay" ? "#/product/ops-pay" : "#/product/ops-plan90";
    navigateHash(hash);
  };
  const tabs: [ProductTab, string][] = [
    ["flow", "产品生产 19 步"], ["ops", "出海经营系统"],
    ["tools", "工具组合与预算"], ["pay", "全球收款决策树"], ["plan90", "90 天计划"],
    ["workspace", "我的工作台"], ["templates", "模板与自动化"], ["social", "社会与商业通识"],
  ];
  // 19 步流程条目（pf-k-*）已在上方流水线逐步呈现，延伸资料库不再重复堆叠
  const byCat = (cat: string) => ALL_ITEMS.filter((i) => i.kind === "knowledge" && i.category === cat
    && !i.id.startsWith("pf-k-") && !i.id.startsWith("biz-")
    && (level === "全部" || i.level === level));
  const scenarios = ALL_ITEMS.filter((i) => i.kind === "scenario"
    && (level === "全部" || i.level === level));
  const templates = ["pf-tpl-interview-record", "pf-tpl-competitor-matrix", "pf-tpl-pricing-sheet"]
    .map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i)
    .filter((i) => level === "全部" || i.level === level);
  return (
    <section aria-label="产品与一人公司">
      <SectionHead title="产品与一人公司（扩展篇 B · 双主线）" sub="主线一产品生产 19 步：从需求发现到规模化/关停；主线二出海经营系统：模式诊断、十系统、工具组合、全球收款与 90 天计划。工作台存你的真实项目，模板与自动化把记录变成行动，社会通识补判断层；每标签顶部有边界卡。" />
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="产品与一人公司双主线">
        {tabs.map(([t, label]) => (
          <button key={t} type="button" aria-pressed={tab === t}
            aria-label={`切换到${label}`}
            onClick={() => {
              setTab(t);
              if (t === "flow") navigateHash("#/product");
              else if (t === "workspace") navigateHash("#/product/ws-overview");
              else if (t === "templates") navigateHash("#/product/tpl-templates");
              else if (t === "social") navigateHash("#/product/soc-unit-economics");
              else goSection(t);
            }}
            className={`rounded-full px-4 py-2 text-sm ${tab === t ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
            {label}
          </button>
        ))}
      </div>
      <BoundaryCard tab={tab as ProductBoundaryTab} />
      {tab === "flow" ? (
        <>
          <ProductFlow onOpen={props.onOpen} goStage={props.goStage} anchor={props.anchor} />
      <h3 className="font-display mt-12 text-2xl font-bold">延伸资料库（流程之外的条目、场景与模板）</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        上面 19 步是主线；这里是按主题查的延伸条目：产品商业知识、双栈对照、产品形态、场景方案与商业模板。
        流程每步已互链对应条目，也可在这里按层级筛选深挖。
      </p>
      <LevelFilter level={level} setLevel={setLevel} />
      {extras.error && (
        <div className="mt-4">
          <ExtrasError label="纵深小节（定价实验/增长漏斗/B2B）" retry={extras.retry} />
        </div>
      )}
      <h3 className="font-display mt-6 text-xl font-bold">产品、商业与一人公司知识</h3>
      <ItemGrid items={byCat("产品、商业与一人公司")} {...props} />
      {p1ForProductIn(extras.p1, "knowledge").map((p1) => <P1SectionView key={p1.id} sec={p1} {...props} />)}
      <DualStackSection {...props} />
      <h3 className="font-display mt-10 text-xl font-bold">产品形态与多端</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">网站、小程序、App、插件、桌面、自动化：形态决定成本、审核与获客方式。</p>
      <ItemGrid items={byCat("产品形态与多端")} {...props} />
      {p1ForProductIn(extras.p1, "forms").map((p1) => <P1SectionView key={p1.id} sec={p1} {...props} />)}
      <h3 className="font-display mt-10 text-xl font-bold">场景方案</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">个人网站、AI 工具、付费产品、知识库、App、出海、成本失控：点开照步骤做，并回链所需阶段知识。</p>
      <ItemGrid items={scenarios} {...props} />
      {p1ForProductIn(extras.p1, "scenarios").map((p1) => <P1SectionView key={p1.id} sec={p1} {...props} />)}
      <h3 className="font-display mt-10 text-xl font-bold">商业模板</h3>
      <ItemGrid items={templates} {...props} />
        </>
      ) : tab === "workspace" ? (
        <div className="mt-6">
          <BizWorkspace anchor={props.anchor} goSection={goSection} />
        </div>
      ) : tab === "templates" ? (
        <div className="mt-6">
          <BizTemplatesAutomation anchor={props.anchor} />
        </div>
      ) : tab === "social" ? (
        <SocialView anchor={props.anchor}
          renderItems={(items) => <ItemGrid items={items} {...props} />} />
      ) : (
        <div className="mt-6">
          <BizOps section={tab} onOpen={props.onOpen} goStage={props.goStage}
            anchor={props.anchor} goSection={goSection} />
        </div>
      )}
    </section>
  );
}

// ---------- 百科排错：概念 / 报错 / 模板 ----------
function EncyclopediaView(props: CardProps) {
  const [tab, setTab] = useState<Kind>("concept");
  const [level, setLevel] = useState<Level | "全部">("全部");
  const tabs: [Kind, string, string][] = [
    ["concept", "概念百科", "一句话 + 类比 + 常见误解，查词不求人"],
    ["trouble", "排错手册", "按症状查：可能原因与修复步骤"],
    ["template", "模板清单", "点开即可复制，改成你的版本直接用"],
  ];
  const items = ALL_ITEMS.filter((i) => i.kind === tab
    && (level === "全部" || i.level === level));
  return (
    <section aria-label="百科排错">
      <SectionHead title="百科、模板与排错（扩展篇 C）" sub="遇到不懂的词、报错或需要现成模板时来这里；阶段页的常见坑也链到这里" />
      <PagePosition text="百科 = 速查（遇到再查，不必通读）。系统学习回阶段主路径，经营模板去模板与自动化。"
        links={[
          { label: "系统学 · 阶段学习", hash: "#/stage/0" },
          { label: "经营模板库", hash: "#/product/tpl-templates" },
        ]} />
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="百科排错分类">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}
            className={`rounded-full px-4 py-1.5 text-sm ${tab === k ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-[var(--dim)]">{tabs.find(([k]) => k === tab)?.[2]}</p>
      <LevelFilter level={level} setLevel={setLevel} />
      <ItemGrid items={items} {...props} />
      <h3 className="font-display mt-10 text-xl font-bold">资源、案例与学习索引</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">如何查官方文档、判断教程可信度、拆解案例与沉淀自己的排错手册。</p>
      <ItemGrid items={ALL_ITEMS.filter((i) => i.kind === "knowledge" && i.category === "资源、案例与排错百科"
        && (level === "全部" || i.level === level))} {...props} />
    </section>
  );
}

// ---------- 我的进度：阶段进度 ----------
function Mine(props: CardProps & {
  tab: MarkField; setTab: (t: MarkField) => void;
  essentialLeft: Item[];
  onClear: () => void; clearing: boolean;
  go: (v: View) => void; goStage: (no: number) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const tabs: [MarkField, string][] = [["inList", "学习清单"], ["favorite", "收藏"], ["mastered", "已掌握"]];
  const items = ALL_ITEMS.filter((i) => props.markOf(i.id)[props.tab]);
  const { checks, quizzes, profile, navigateHash } = useLearning();
  // P3 清单口径：分母只含实际渲染的已知清单（关口 4 + 各阶段清单/自测），
  // 分子只数已知 id——可打满 100%，历史遗留 id 不计入并显式说明。
  const checkStats = knownCheckStats(checks, KNOWN_CHECK_IDS);
  const checkTotal = checkStats.total;
  const checkDone = checkStats.done;
  const legacyCheckCount = [...checks.entries()]
    .filter(([id, v]) => v && !KNOWN_CHECK_IDS.has(id) && !id.startsWith("pf-")
      && !id.startsWith("ops") && !id.startsWith("soc-check-")).length;
  const socialDone = SOCIAL_CHECK_IDS.filter((id) => checks.get(id)).length;
  const pfDone = PRODUCT_CHECK_IDS.filter((id) => checks.get(id)).length;
  const pfNext = PRODUCT_STEPS.find((s) =>
    productCheckIds(s).some((id) => !checks.get(id))) ?? null;
  const ops90Done = PLAN90_CHECK_IDS.filter((id) => checks.get(id)).length;
  const ops90Next = PLAN90.find((ph) =>
    ph.tasks.some((_, i) => !checks.get(`ops90-${ph.id}-${i + 1}`))) ?? null;
  const gate = gateStats(checks);
  const quizRecords = [...quizzes.values()].filter((r) => QUIZ_BANK.has(r.quizId));
  const legacyQuizCount = quizzes.size - quizRecords.length;
  const quizAttempted = quizRecords.length;
  const quizCorrect = quizRecords.filter((r) => r.lastCorrect).length;
  const firstTryCorrect = quizRecords.filter((r) => r.firstCorrect).length;
  const masteredCount = ALL_ITEMS.filter((i) => props.markOf(i.id).mastered).length;
  const dueList = quizRecords.filter(isDue).sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
  const wrongList = quizRecords.filter(isWrongBook)
    .sort((a, b) => b.wrongCount - a.wrongCount || (a.dueAt ?? 0) - (b.dueAt ?? 0));
  const stageCheckStats = (stageNo: number) => {
    const { done, total } = knownCheckStats(checks, stageCheckIds(stageNo));
    const stageQuizzes = quizRecords.filter((r) => r.stageNo === stageNo);
    return { done, total, quizDone: stageQuizzes.filter((r) => r.lastCorrect).length, quizTotal: stageQuizzes.length };
  };
  const nextItem = ALL_ITEMS.find((i) => props.markOf(i.id).inList && !props.markOf(i.id).mastered)
    ?? props.essentialLeft[0] ?? null;
  const cont = continueAction({ checks, quizzes, profile, nextItem });
  return (
    <section aria-label="我的进度">
      <SectionHead title="我的进度" sub="清单打卡、测验与错题复习、条目掌握、阶段进度一处汇总；全部服务端保存，切页刷新不丢" />
      {/* P1 治理：五口径分开标注（关口+阶段清单 / 产品流程 / 测验 / 掌握 / 复习），
          进度条分母真实：掌握按全站条目数，不再掌握 100 条即满格；
          复习队列是待办数不画进度条，避免有到期=100% 的误导语义 */}
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="学习进度总览">
        {([
          ["关口+阶段清单", `${checkDone}/${checkTotal}`, checkDone === checkTotal && checkTotal > 0
            ? "已打满 100%：关口+十阶段清单全部完成（不含产品流程，下方单列）"
            : "关口+原文/阶段/融合清单与自测（实际渲染口径，可打满；不含产品流程 76 项）",
            checkTotal ? (checkDone / checkTotal) * 100 : 0],
          ["测验", `${quizCorrect}/${QUIZ_TOTAL} 答对`, `已尝试 ${quizAttempted} 题 · 首次答对 ${firstTryCorrect} 题`,
            (quizCorrect / QUIZ_TOTAL) * 100],
          ["条目已掌握", `${masteredCount}/${ALL_ITEMS.length} 条`,
            `学习清单 ${ALL_ITEMS.filter((i) => props.markOf(i.id).inList).length} 条 · 收藏 ${ALL_ITEMS.filter((i) => props.markOf(i.id).favorite).length} 条`,
            (masteredCount / ALL_ITEMS.length) * 100],
          ["复习队列", dueList.length > 0 ? `${dueList.length} 题到期` : "暂无到期",
            `错题本 ${wrongList.length} 题 · 连对两次移出（待办数，不计百分比）`, null],
        ] as const).map(([label, value, sub, pct]) => (
          <div key={label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-xs font-semibold text-[var(--dim)]">{label}</p>
            <p className="font-display mt-1 text-2xl font-bold">{value}</p>
            <p className="mt-1 text-xs leading-5 text-[var(--dim)]">{sub}</p>
            {pct !== null && (
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar"
                aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`${label}进度`}>
                <span className="block h-full bg-[var(--accent)]" style={{ width: `${Math.min(100, pct)}%` }} />
              </span>
            )}
          </div>
        ))}
      </div>

      <button type="button"
        onClick={() => { if (cont.item) props.onOpen(cont.item); else if (cont.hash) navigateContinue(cont.hash, { ...props, navigateHash }); }}
        aria-label={`继续学习：${cont.title}`}
        className="mt-4 block w-full rounded-2xl bg-[var(--accent-soft)] p-4 text-left">
        <span className="text-xs font-semibold">继续学习 · 综合诊断 / 关口 / 产品流程 / 复习 / 阶段进度</span>
        <span className="font-display block text-lg font-bold">{cont.title}</span>
        <span className="block text-sm leading-6 text-[var(--dim)]">{cont.sub}</span>
        <span className="mt-1 block text-xs text-[var(--dim)]">{cont.signals}</span>
      </button>
      <NextSteps />
      {(legacyCheckCount > 0 || legacyQuizCount > 0) && (
        <p role="status" className="mt-2 text-xs leading-5 text-[var(--dim)]">
          {legacyCheckCount > 0 && <>另有 {legacyCheckCount} 条历史打卡不在现行清单内，不计入进度（不影响打满 100%）。</>}
          {legacyQuizCount > 0 && <>另有 {legacyQuizCount} 条历史测验记录不在现行题库内，不计入统计。</>}
        </p>
      )}
      <section aria-label="验证关口状态" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold">关口 0 · 先验证再开发</h3>
          <span role="status" className="text-sm font-semibold">
            {gate.passed ? "已过关 ✓" : `已打卡 ${gate.done}/${gate.total}，还差 ${gate.total - gate.done} 条`}
          </span>
        </div>
        <div className="mt-3 space-y-1.5">
          {VALIDATION_GATE.criteria.map((c, i) => (
            <CheckRow key={c} checkId={GATE_CHECK_IDS[i] as string} stageNo={-1}
              title={c} badge="关口打卡" />
          ))}
        </div>
        <CheckProgress ids={GATE_CHECK_IDS} label="关口已打卡" />
        <button type="button" onClick={() => navigateHash("#/blueprint/blueprint-gate")}
          aria-label="去蓝图看验证关口入口条目"
          className="mt-3 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold">
          关口入口条目（选题与收款）→
        </button>
      </section>

      <section aria-label="产品生产流程进度" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold">产品生产流程（扩展篇 B · 19 步）</h3>
          <span role="status" className="text-sm font-semibold">
            打卡 {pfDone}/{PRODUCT_CHECK_IDS.length}
            {pfDone === PRODUCT_CHECK_IDS.length ? " · 19 步全部完成" : pfNext ? ` · 下一步第 ${pfNext.no} 步 ${pfNext.title}` : ""}
          </span>
        </div>
        <span className="mt-3 block h-2.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar"
          aria-valuenow={Math.round((pfDone / PRODUCT_CHECK_IDS.length) * 100)}
          aria-valuemin={0} aria-valuemax={100} aria-label="产品生产流程打卡进度">
          <span className="block h-full bg-[var(--accent)]"
            style={{ width: `${(pfDone / PRODUCT_CHECK_IDS.length) * 100}%` }} />
        </span>
        <p className="mt-2 text-sm leading-6 text-[var(--dim)]">
          灵感发现到规模化/关停的 19 步流水线独立统计，不并入关口+十阶段清单分母；
          每步模板、关口验收与贯穿案例在扩展篇 B 逐步展开。
        </p>
        <button type="button"
          onClick={() => navigateHash(pfNext ? `#/product/pf-step-${pfNext.id}` : "#/product")}
          aria-label={pfNext ? `继续产品生产流程第 ${pfNext.no} 步 ${pfNext.title}` : "打开产品生产流程"}
          className="mt-3 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
          {pfNext ? `继续第 ${pfNext.no} 步 · ${pfNext.title} →` : "打开 19 步流程 →"}
        </button>
      </section>


      <section aria-label="出海经营与 90 天计划进度" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold">出海经营系统 · 90 天计划</h3>
          <span role="status" className="text-sm font-semibold">
            打卡 {ops90Done}/{PLAN90_CHECK_IDS.length}
            {ops90Done === PLAN90_CHECK_IDS.length ? " · 90 天全部完成" : ops90Next ? ` · 当前 ${ops90Next.days} ${ops90Next.name}` : ""}
          </span>
        </div>
        <span className="mt-3 block h-2.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar"
          aria-valuenow={Math.round((ops90Done / PLAN90_CHECK_IDS.length) * 100)}
          aria-valuemin={0} aria-valuemax={100} aria-label="90 天出海经营计划打卡进度">
          <span className="block h-full bg-[var(--accent)]"
            style={{ width: `${(ops90Done / PLAN90_CHECK_IDS.length) * 100}%` }} />
        </span>
        <p className="mt-2 text-sm leading-6 text-[var(--dim)]">
          模式诊断、经营十系统、三档工具组合、全球收款决策树与 90 天计划在扩展篇 B 双主线内；
          90 天打卡独立统计，不并入关口+十阶段清单、产品流程 76 项与测验口径。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button"
            onClick={() => navigateHash(ops90Next ? `#/product/ops90-${ops90Next.id}` : "#/product/ops-plan90")}
            aria-label={ops90Next ? `继续 90 天计划${ops90Next.days} ${ops90Next.name}` : "打开 90 天出海经营计划"}
            className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
            {ops90Done > 0 && ops90Next ? `继续 ${ops90Next.days} · ${ops90Next.name} →` : "打开 90 天计划 →"}
          </button>
          <button type="button" onClick={() => navigateHash("#/product/ops-mode")}
            aria-label="打开一人公司模式诊断与出海经营十系统"
            className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold">
            模式诊断与十系统 →
          </button>
        </div>
      </section>

      <section aria-label="经营工作台入口" className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-5">
        <h3 className="font-display text-lg font-bold">我的经营工作台</h3>
        <p className="mt-1 text-sm leading-6">
          你自己的经营项目、竞品、工具栈预算、获客实验、CRM 跟进与周复盘都在这里持续运营；
          与学习进度分开保存，清空学习记录不会删经营数据。
        </p>
        <button type="button" onClick={() => navigateHash("#/product/ws-overview")}
          aria-label="打开我的经营工作台总览"
          className="mt-3 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
          打开经营工作台 →
        </button>
      </section>

      <section aria-label="社会与商业通识进度" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold">社会与商业通识（判断层）</h3>
          <span role="status" className="text-sm font-semibold">
            行动打卡 {socialDone}/{SOCIAL_CHECK_IDS.length}（独立口径）
          </span>
        </div>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          单位经济、消费者心理、沟通谈判、法律制度、财务、组织外包、平台规则、个人经营八主题；
          打卡单独统计，不并入关口+阶段清单、产品与经营分母。
        </p>
        <button type="button" onClick={() => navigateHash("#/product/soc-unit-economics")}
          aria-label="打开社会与商业通识八主题"
          className="mt-3 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold">
          打开社会与商业通识 →
        </button>
      </section>

      {(() => {
        // P1 时效治理：复核排期错峰后，临近/过期按批提醒，不再同日集体过期降权
        const fresh = ALL_ITEMS.map((i) => ({ i, f: freshnessOf(i) }));
        const expired = fresh.filter((x) => x.f.status === "已过期");
        const soon = fresh.filter((x) => x.f.status === "临近复核")
          .sort((a, b) => a.f.daysUntilReview - b.f.daysUntilReview);
        const nextBatch = fresh.filter((x) => x.f.daysUntilReview > 14)
          .sort((a, b) => a.f.daysUntilReview - b.f.daysUntilReview)[0];
        if (expired.length === 0 && soon.length === 0 && !nextBatch) return null;
        return (
          <section aria-label="内容复核提醒" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="font-display text-lg font-bold">内容复核提醒（四层时效台账）</h3>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
              {expired.length > 0
                ? `${expired.length} 条已过复核排期（搜索中已降权，照做前先核对官方页面）；`
                : "暂无过期条目；"}
              {soon.length > 0
                ? `${soon.length} 条将在 14 天内到期复核`
                : nextBatch
                  ? `下一批复核排期 ${nextBatch.f.nextReview}（${nextBatch.f.layer}层）`
                  : ""}
              。复核排期按条目错峰散布在各层周期内，不会同日集中过期。
            </p>
            {soon.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {soon.slice(0, 8).map(({ i, f }) => (
                  <button key={i.id} type="button" onClick={() => props.onOpen(i)}
                    aria-label={`临近复核条目：${displayTitle(i)}，下次复核 ${f.nextReview}`}
                    className="rounded-full border border-[var(--border)] px-3 py-1.5 text-sm hover:border-[var(--accent)]">
                    {displayTitle(i)} · {f.layer}层 · {f.nextReview} →
                  </button>
                ))}
                {soon.length > 8 && <span className="px-1 py-1.5 text-sm text-[var(--dim)]">等 {soon.length} 条</span>}
              </div>
            )}
          </section>
        );
      })()}

      <section aria-label="复习队列与错题本" className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5">
        <h3 className="font-display text-lg font-bold">复习队列与错题本</h3>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          间隔复习：正式作答答错 1 天后到期，答对按连对拉长到 3/7/16/35 天；错题连对两次移出错题本。
          未到期或同会话重答是练习模式，不刷连对、错题与到期。点题目直达原小节重答。
        </p>
        {dueList.length === 0 && wrongList.length === 0 ? (
          <p className="mt-3 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">
            {quizAttempted === 0
              ? "还没答过题。去任意阶段做测验或互动练习，答错的题会自动进错题本并排复习。"
              : "太好了：没有到期复习，错题本也是空的。继续推进下一阶段吧。"}
          </p>
        ) : (
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold">到期复习（{dueList.length} 题）</p>
              <div className="mt-2 space-y-1.5">
                {dueList.length === 0 && <p className="text-sm text-[var(--dim)]">暂无到期题目。</p>}
                {dueList.map((r) => {
                  const quiz = QUIZ_BANK.get(r.quizId);
                  if (!quiz) return null;
                  return (
                    <button key={r.quizId} type="button" onClick={() => navigateHash(quiz.sectionHash)}
                      aria-label={`复习到期题目：${quiz.question}`}
                      className="block w-full rounded-xl border border-[var(--coral)] p-3 text-left text-sm hover:bg-[var(--accent-soft)]">
                      <span className="font-semibold leading-6">{quiz.question}</span>
                      <span className="mt-0.5 block text-xs text-[var(--dim)]">
                        {quiz.sectionLabel} · 尝试 {r.attempts} 次 · 错 {r.wrongCount} 次 · {formatDue(r.dueAt)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold">错题本（{wrongList.length} 题）</p>
              <div className="mt-2 space-y-1.5">
                {wrongList.length === 0 && <p className="text-sm text-[var(--dim)]">错题本是空的。</p>}
                {wrongList.map((r) => {
                  const quiz = QUIZ_BANK.get(r.quizId);
                  if (!quiz) return null;
                  return (
                    <button key={r.quizId} type="button" onClick={() => navigateHash(quiz.sectionHash)}
                      aria-label={`错题重答：${quiz.question}`}
                      className="block w-full rounded-xl border border-[var(--border)] p-3 text-left text-sm hover:border-[var(--accent)]">
                      <span className="font-semibold leading-6">{quiz.question}</span>
                      <span className="mt-0.5 block text-xs text-[var(--dim)]">
                        {quiz.sectionLabel} · 首次正式作答{r.firstCorrect === null ? "尚未（练习不计）" : r.firstCorrect ? "答对" : "答错"} · 尝试 {r.attempts} 次 · 错 {r.wrongCount} 次 · 连对 {r.streak} · {formatDue(r.dueAt)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      <section aria-label="入学诊断与学习路径" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="font-display text-lg font-bold">入学诊断与学习路径</h3>
        <div className="mt-2"><Diagnosis /></div>
      </section>
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="font-display text-lg font-bold">阶段进度（样本条目掌握 + 清单打卡）</h3>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {GUIDE_STAGES.map((st) => {
            const prog = stageProgress(st.no, props.markOf);
            const pct = prog && prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
            return (
              <button key={st.no} type="button" onClick={() => props.goStage(st.no)}
                aria-label={`打开阶段 ${st.no} ${st.title}${prog ? `，样本条目已掌握 ${prog.done}/${prog.total}` : ""}`}
                className="rounded-xl border border-[var(--border)] p-3 text-left hover:border-[var(--accent)]">
                <span className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold">阶段 {st.no} · {st.title}</span>
                  <span className="font-mono2 shrink-0 text-xs text-[var(--dim)]">{prog ? `${prog.done}/${prog.total} · ${pct}%` : "点开学习"}</span>
                </span>
                {prog && (
                  <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar"
                    aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`阶段 ${st.no} ${st.title} 样本条目掌握进度`}>
                    <span className="block h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                  </span>
                )}
                <span className="mt-1.5 block text-xs text-[var(--dim)]">{st.output}</span>
                {(() => {
                  const cs = stageCheckStats(st.no);
                  return (
                    <span className="mt-1 block text-xs text-[var(--dim)]">
                      清单打卡 {cs.done}/{cs.total}
                      {cs.quizTotal > 0 && <> · 本阶段测验答对 {cs.quizDone}/{cs.quizTotal}</>}
                    </span>
                  );
                })()}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-[var(--dim)]">
          <span>学习清单 {ALL_ITEMS.filter((i) => props.markOf(i.id).inList).length} 条</span>
          <span>收藏 {ALL_ITEMS.filter((i) => props.markOf(i.id).favorite).length} 条</span>
          <span>已掌握 {ALL_ITEMS.filter((i) => props.markOf(i.id).mastered).length} 条</span>
        </div>
      </div>

      {props.essentialLeft.length > 0 && (
        <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="font-display font-bold">接下来先攻这几条必备条目</h3>
          <div className="mt-2 space-y-1.5">
            {props.essentialLeft.map((i) => (
              <button key={i.id} type="button" onClick={() => props.onOpen(i)}
                aria-label={`查看必备主题：${displayTitle(i)}`}
                className="block w-full rounded-xl border border-[var(--border)] p-2.5 text-left text-sm hover:border-[var(--accent)]">
                <span className="font-semibold">{displayTitle(i)}</span>
                <span className="ml-2 text-xs text-[var(--dim)]">{i.category} · {KIND_LABEL[i.kind]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex gap-1.5" role="group" aria-label="我的条目分类">
        {tabs.map(([t, label]) => (
          <button key={t} type="button" aria-pressed={props.tab === t} onClick={() => props.setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm ${props.tab === t ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
            {label}
          </button>
        ))}
      </div>
      {items.length === 0
        ? <Empty text="这里还空着。去阶段学习或扩展篇里，把条目加入清单、收藏或标记掌握。" />
        : <ItemGrid items={items} {...props} />}
      <div className="mt-8 border-t border-[var(--border)] pt-4">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm">确定清空全部收藏、清单、掌握标记、关口与清单打卡、测验记录与诊断？经营工作台的项目数据不会被删（在工作台「导出与导入」里单独清空）。</span>
            <button type="button" disabled={props.clearing}
              onClick={() => { props.onClear(); setConfirming(false); }}
              className="rounded-lg bg-[var(--coral)] px-3 py-1.5 text-sm font-semibold text-[var(--on-coral)]">确认清空</button>
            <button type="button" onClick={() => setConfirming(false)}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm">取消</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)}
            className="text-sm text-[var(--coral)] underline">清空全部学习记录</button>
        )}
      </div>
    </section>
  );
}

// ---------- 通用组件 ----------
// ---------- 2026 更新清单共享区块 ----------
function pickItems(ids: string[]): Item[] {
  return ids.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i);
}

function Linkify({ text }: { text: string }) {
  const parts = text.split(/(https:\/\/[^\s，。；）)]+)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^https:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noreferrer"
            className="break-all font-medium text-[var(--accent)] underline underline-offset-2">
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

const HARNESS_SEVEN: [string, string, string][] = [
  ["① 方法", "AGENTS / Skills / Spec", "gh-k-skill-writing"],
  ["② 上下文", "五层：规则/手册/索引/文档/契约", "gh-k-code-context"],
  ["③ 手脚", "MCP / 浏览器验证 / 沙箱", "gh-k-browser-verify"],
  ["④ 刹车", "权限分级 / 供应链审查", "gh-k-supply-chain"],
  ["⑤ 审查评测", "分层 CI / golden tasks", "gh-k-golden-tasks"],
  ["⑥ 并行", "worktree / 2-Agent 审查流", "gh-k-parallel-review"],
  ["⑦ 省钱", "模型路由 / token 经济", "gh-k-token-economy"],
];

function HarnessSection(props: CardProps) {
  return (
    <section aria-label="Harness 工程必补" className="mt-10">
      <h3 className="font-display text-2xl font-bold">Harness 工程：近一年热门必补（{HARNESS_DATE} 核对）</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        这一年火的不是新模型，而是把 Agent 管起来的 Harness：指令层热度超过 Agent 本身，
        并行编排周增最猛（star 为快照量级，只作热度）。七件套缺哪件哪件出事，
        落地顺序：方法→刹车→审查→上下文→手脚→省钱→并行。热门项目只作案例，
        带仓库链接、许可证、状态、替代者与核查日期，不堆名、不请回低代码。
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {HARNESS_SEVEN.map(([name, desc, id]) => {
          const item = ITEM_BY_ID.get(id);
          return (
            <button key={name} type="button" disabled={!item}
              onClick={() => item && props.onOpen(item)}
              aria-label={`Harness ${name}：${desc}，点开对应条目`}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)]">
              <p className="font-display font-bold">{name}</p>
              <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{desc}</p>
            </button>
          );
        })}
        <button type="button"
          onClick={() => { const it = ITEM_BY_ID.get("gh-k-harness-map"); if (it) props.onOpen(it); }}
          aria-label="打开 Harness 七件套总图条目"
          className="rounded-2xl bg-[var(--accent)] p-4 text-left font-semibold text-[var(--on-accent)]">
          七件套总图 →
          <span className="mt-1 block text-sm font-normal opacity-90">自检打分，只补最低分那件</span>
        </button>
      </div>
      <h4 className="font-display mt-8 text-lg font-bold">必补条目：写作课、供应链、Spec 三选一、并行、评测、验证、路由、审查、token</h4>
      <ItemGrid items={pickItems([
        "gh-k-harness-map", "gh-k-skill-writing", "gh-k-supply-chain", "gh-k-spec-three",
        "gh-k-parallel-review", "gh-k-code-context", "gh-k-golden-tasks", "gh-k-browser-verify",
        "gh-k-routing-cost", "gh-k-review-ci", "gh-k-token-economy", "gh-k-hot-cases",
      ])} {...props} />
      <h4 className="font-display mt-8 text-lg font-bold">热门项目案例表（四字段：状态 / 许可证 / 替代者 / 核查日期 {HARNESS_DATE}）</h4>
      <p className="mt-1 max-w-4xl text-sm leading-6 text-[var(--dim)]">
        verified live = 原页核验，index = 二手榜单转述；star 只作热度，商用查原仓许可证，季度复核。
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {HOT_CASES.map((c) => (
          <article key={c.name} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <a href={c.repo} target="_blank" rel="noreferrer"
                aria-label={`${c.name} 仓库（新窗口打开）`}
                className="font-display font-bold text-[var(--accent)] underline underline-offset-2">
                {c.name}
              </a>
              <span className="text-xs text-[var(--dim)]">{c.snapshot}</span>
            </p>
            <dl className="mt-2 space-y-1 text-sm leading-6">
              <div className="flex gap-2"><dt className="shrink-0 font-semibold">状态</dt><dd className="text-[var(--dim)]">{c.status}</dd></div>
              <div className="flex gap-2"><dt className="shrink-0 font-semibold">许可证</dt><dd className="text-[var(--dim)]">{c.license}</dd></div>
              <div className="flex gap-2"><dt className="shrink-0 font-semibold">替代者</dt><dd className="text-[var(--dim)]">{c.alternative}</dd></div>
              <div className="flex gap-2"><dt className="shrink-0 font-semibold">核查日期</dt><dd className="text-[var(--dim)]">{HARNESS_DATE}（季度复核）</dd></div>
            </dl>
            <p className="mt-2 text-sm leading-6">{c.lesson}</p>
          </article>
        ))}
      </div>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-xs leading-5 text-[var(--dim)]">
        {HARNESS_CAVEATS.map((c) => <li key={c}>{c}</li>)}
      </ul>
    </section>
  );
}

function Update2026Section(props: CardProps & { go: (v: View) => void }) {
  return (
    <section aria-label="2026 更新清单" className="mt-8 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-6">
      <p className="font-mono2 text-xs text-[var(--dim)]">2026 更新清单 · 研究核对 {UPDATE2026_DATE} · 价格为当日快照以官网为准</p>
      <h3 className="font-display mt-1 text-xl font-bold lg:text-2xl">这一年变了什么：标准收敛、形态收敛、计量变细、信任工程化</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {UPDATE_MAINLINES.map(([name, desc]) => (
          <div key={name} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="font-display font-bold">{name}</p>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{desc}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm font-semibold">更名（旧名只作别名检索，点开看新口径）</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {RENAMES.map((r) => {
          const item = ITEM_BY_ID.get(r.id);
          if (!item) return null;
          return (
            <button key={r.old} type="button" onClick={() => props.onOpen(item)}
              aria-label={`更名：${r.old} 改为 ${r.now}，${r.note}`}
              className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm hover:border-[var(--accent)]">
              {r.old} → <span className="font-semibold">{r.now}</span>
              <span className="ml-1 text-xs text-[var(--dim)]">{r.note}</span>
            </button>
          );
        })}
      </div>
      <h4 className="font-display mt-6 text-lg font-bold">四件套：AGENTS.md + Skills + Spec + MCP 2026</h4>
      <ItemGrid items={pickItems(FOUR_PIECE_IDS)} {...props} />
      <h4 className="font-display mt-6 text-lg font-bold">安全、评测、成本前置（阶段 0 就设护栏）</h4>
      <ItemGrid items={pickItems(SAFETY_FRONT_IDS)} {...props} />
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => props.go("tools")}
          aria-label="进入工具生态看三路径选型与双栈对照"
          className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
          三路径选型与双栈对照 →
        </button>
        <button type="button" onClick={() => props.go("method")}
          aria-label="进入 AI 方法论看四件套与上下文工程"
          className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold">
          方法论四件套 →
        </button>
      </div>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-xs leading-5 text-[var(--dim)]">
        {UPDATE_CAVEATS.map((c) => <li key={c}>{c}</li>)}
      </ul>
    </section>
  );
}

function ThreePathsSection(props: CardProps) {
  return (
    <section aria-label="三路径选型" className="mt-6">
      <h3 className="font-display text-xl font-bold lg:text-2xl">三路径选型：国内直连 / 国际主流 / 开源 BYOK（三选一）</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        编辑器、CLI、云端 Agent、PR 审查互相长齐，差异在模型绑定、计费计量、权限沙箱与生态。
        主线只教一条主路径 + 一条备选，避免十工具巡礼；国外工具大陆连通性未实测，不承诺直连。
      </p>
      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        {THREE_PATHS.map((path) => (
          <div key={path.name} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-display font-bold">{path.name}</p>
            <p className="mt-1 text-sm font-semibold text-[var(--accent)]">{path.fit}</p>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{path.desc}</p>
            <div className="mt-2 space-y-1.5">
              {pickItems(path.itemIds).map((item) => (
                <button key={item.id} type="button" onClick={() => props.onOpen(item)}
                  aria-label={`${path.name}工具：${displayTitle(item)}`}
                  className="block w-full rounded-xl border border-[var(--border)] p-2.5 text-left text-sm hover:border-[var(--accent)]">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <LevelBadge level={item.level} />
                    <span className="font-semibold">{displayTitle(item)}</span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{item.summary}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DualStackSection(props: CardProps) {
  return (
    <section aria-label="国内外双栈对照" className="mt-10">
      <h3 className="font-display text-xl font-bold lg:text-2xl">国内外双栈：BaaS / 部署 / 支付 / 合规</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        先定用户在哪再选栈。价格与费率为 {UPDATE2026_DATE} 前后快照（二手对比转述），付款前以官网为准；
        合规为公开信息整理，非法律/税务意见。
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {DUAL_STACK_ROWS.map((row) => (
          <div key={row.layer} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-display font-bold">{row.layer}</p>
            <p className="mt-2 text-sm leading-6"><span className="font-semibold">国内栈：</span>{row.cn}</p>
            <p className="mt-1 text-sm leading-6"><span className="font-semibold">出海栈：</span>{row.global}</p>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{row.note}</p>
          </div>
        ))}
      </div>
      <ItemGrid items={pickItems(["u26-k-dual-stack", "u26-k-cn-compliance"])} {...props} />
    </section>
  );
}

function SectionHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mt-2">
      <h2 className="font-display text-2xl font-bold lg:text-3xl">{title}</h2>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{sub}</p>
    </div>
  );
}

// 结构优化：各主页面一句话定位 + 上游/下游互链（分类分工显性化）
function PagePosition({ text, links }: {
  text: string; links: { label: string; hash: string }[];
}) {
  const { navigateHash } = useLearning();
  return (
    <p className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm leading-6">
      <span className="font-semibold">定位：</span>
      <span>{text}</span>
      {links.map((l) => (
        <button key={l.hash + l.label} type="button" onClick={() => navigateHash(l.hash)}
          aria-label={`页面互链：${l.label}`}
          className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1 text-[13px] font-semibold">
          {l.label} →
        </button>
      ))}
    </p>
  );
}

function LevelFilter({ level, setLevel }: { level: Level | "全部"; setLevel: (l: Level | "全部") => void }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="按层级筛选">
      {([["全部", "全部层级"], ["必备", "必备层"], ["常用", "常用层"], ["进阶", "进阶层"], ["选修", "选修"]] as const).map(([l, label]) => (
        <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}
          className={`rounded-full px-3 py-1 text-[13px] ${level === l ? "bg-[var(--text)] font-semibold text-[var(--bg)]" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

function LevelBadge({ level }: { level: Level }) {
  return <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${LEVEL_STYLE[level]}`}>{level}</span>;
}

// P0 时效台账徽标：层级 + 复核/下次复核；过期显式降权提示
function FreshBadge({ item }: { item: Item }) {
  const f = freshnessOf(item);
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs ${f.status === "已过期"
      ? "bg-[var(--coral)] font-semibold text-[var(--on-coral)]"
      : f.layer === "易变"
        ? "border border-[var(--coral)] text-[var(--coral)]"
        : "border border-[var(--border)] text-[var(--dim)]"}`}>
      {f.layer}层 · 复核 {f.reviewed} · 下次 {f.nextReview}
      {f.status === "已过期" ? " · 已过期，降权" : f.status === "临近复核" ? " · 临近复核" : ""}
    </span>
  );
}

// P0 治理块：时效台账 + 易变层选型方法/官方入口 + 主条目分工互链 + 时代注脚
function GovernanceBlock({ item, onOpenRelated }: {
  item: Item; onOpenRelated: (id: string) => void;
}) {
  const f = freshnessOf(item);
  const info = LAYER_INFO[f.layer];
  const topic = canonicalTopicOf(item.id);
  const eraText = [item.title, item.summary, item.points.join(" "),
    (item.codes ?? []).map((c) => c.code).join(" "), item.body ?? ""].join(" ");
  const eraNotes = eraNotesForText(eraText);
  return (
    <section aria-label="时效台账与口径" className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-display font-bold">时效台账</span>
        <FreshBadge item={item} />
        {isCanonicalMain(item.id) && (
          <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-xs font-semibold text-[var(--on-accent)]">
            {topic?.label} 主条目（唯一口径）
          </span>
        )}
      </div>
      <p className="mt-2 text-[15px] leading-7 text-[var(--dim)]">
        {f.layer}层（{info.cycleLabel}）：{info.scope}。{info.rule}
        复核日期 {f.reviewed}，下次复核 {f.nextReview}
        {f.status === "已过期" && <span className="font-semibold text-[var(--coral)]">——已过期，搜索中降权，照做前先核对现行做法。</span>}
        {f.status === "临近复核" && "——临近复核，关键结论请再核对一次。"}
      </p>
      {f.layer === "易变" && (
        <div className="mt-3 rounded-xl bg-[var(--surface)] p-3">
          <p className="text-sm font-semibold">易变层选型方法（不写死结论，官方入口为准）</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[15px] leading-7">
            {VOLATILE_METHOD.map((m) => <li key={m}>{m}</li>)}
          </ol>
          {(() => {
            const official = officialSourcesFor(item.title, item.category);
            return (
              <div className="mt-2">
                <p className="text-sm font-semibold">
                  官方来源（核对日期 {official.checked}）
                  {!official.matched && <span className="ml-1 font-normal text-[var(--dim)]">同类官方核对入口，非本条目厂商页</span>}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {official.sources.map((src) => (
                    <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer"
                      aria-label={`打开官方来源：${src.name}（新窗口）`}
                      className="rounded-full border border-[var(--accent)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--accent)]">
                      {src.name} ↗
                    </a>
                  ))}
                </div>
                <p className="mt-1.5 text-sm leading-6 text-[var(--dim)]">
                  来源为厂商官方页面，{official.checked} 核对；价格、额度与规则以打开当日页面为准，不要用二手榜单或旧截图下单。
                  {item.extra?.find(([k]) => k === "替代工具")
                    ? `本条替代工具：${item.extra.find(([k]) => k === "替代工具")?.[1]}，选型时一并对比迁移成本。`
                    : "同时找一个替代方案对比迁移成本。"}
                </p>
              </div>
            );
          })()}
        </div>
      )}
      {f.layer === "产品" && (
        <p className="mt-3 rounded-xl bg-[var(--surface)] p-3 text-[15px] leading-7">
          产品层样本偏差提示：本条打法标注日期 {f.reviewed}，来自特定时间与样本（渠道规则、平台流量与用户习惯都会变）。
          套用前先用自己的小样本验证（访谈/落地页/小额投放），本站不承诺收入结果。
        </p>
      )}
      {topic && (
        <div className="mt-3">
          <p className="text-sm font-semibold">口径分工：{topic.label} 只认一个主条目</p>
          <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{topic.note}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[{ id: topic.mainId, role: topic.mainRole }, ...topic.related]
              .filter((r) => r.id !== item.id)
              .map((r) => {
                const target = ITEM_BY_ID.get(r.id);
                if (!target) return null;
                return (
                  <button key={r.id} type="button" onClick={() => onOpenRelated(r.id)}
                    aria-label={`${r.role}：${displayTitle(target)}`}
                    className={`rounded-full px-3 py-1.5 text-sm ${r.id === topic.mainId
                      ? "border border-[var(--accent)] bg-[var(--accent-soft)] font-semibold"
                      : "border border-[var(--border)] bg-[var(--surface)]"}`}>
                    {r.id === topic.mainId ? "主条目" : "分工"}：{displayTitle(target)} →
                  </button>
                );
              })}
          </div>
          <p className="mt-1.5 text-xs leading-5 text-[var(--dim)]">
            {[{ id: topic.mainId, role: topic.mainRole }, ...topic.related]
              .map((r) => r.role).join("；")}
          </p>
        </div>
      )}
      {eraNotes.length > 0 && (
        <div className="mt-3 rounded-xl border border-[var(--coral)] bg-[var(--surface)] p-3">
          <p className="text-sm font-semibold">时代注脚（旧写法 → 现行做法）</p>
          <ul className="mt-1.5 space-y-1.5 text-[15px] leading-7">
            {eraNotes.map((n) => (
              <li key={n.old}><span className="font-mono2 text-[13px]">{n.old}</span>：{n.now}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="mt-6 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--dim)]">{text}</p>;
}

function ItemGrid({ items, markOf, onOpen, onMark }: { items: Item[] } & CardProps) {
  if (items.length === 0) return <Empty text="当前筛选下没有条目，换个层级或步骤试试。" />;
  return (
    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} mark={markOf(item.id)} onOpen={onOpen} onMark={onMark} />
      ))}
    </div>
  );
}

function ItemCard({ item, mark, onOpen, onMark }: {
  item: Item; mark: Mark; onOpen: (i: Item) => void; onMark: (i: Item, f: MarkField) => void;
}) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <button type="button" onClick={() => onOpen(item)} aria-label={`查看详情：${displayTitle(item)}`} className="text-left">
        <span className="flex flex-wrap items-center gap-1.5">
          <LevelBadge level={item.level} />
          <span className="font-mono2 text-xs text-[var(--dim)]">{KIND_LABEL[item.kind]} · {item.category}</span>
          {isCanonicalMain(item.id) && (
            <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-xs font-semibold text-[var(--on-accent)]">主条目</span>
          )}
          {item.extra?.some(([k]) => k === "旧名别名") && (
            <span className="rounded border border-[var(--accent)] px-1.5 py-0.5 text-xs font-semibold text-[var(--accent)]">2026 更名</span>
          )}
          {mark.mastered && <span className="text-xs font-semibold text-[var(--accent)]">✓ 已掌握</span>}
        </span>
        <span className="font-display mt-2 block text-lg font-bold leading-snug">{displayTitle(item)}</span>
        <span className="mt-1.5 block text-[15px] leading-6 text-[var(--dim)]">{item.summary}</span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <FreshBadge item={item} />
          {layerOf(item) === "易变" && <span className="text-xs text-[var(--dim)]">价格/规则以官网为准</span>}
        </span>
      </button>
      <div className="mt-auto flex gap-1.5 pt-3">
        <MarkButton label={mark.favorite ? "已收藏" : "收藏"} active={mark.favorite}
          ariaLabel={`${mark.favorite ? "取消收藏" : "收藏"}：${displayTitle(item)}`}
          onClick={() => onMark(item, "favorite")} />
        <MarkButton label={mark.inList ? "在清单" : "加清单"} active={mark.inList}
          ariaLabel={`${mark.inList ? "移出学习清单" : "加入学习清单"}：${displayTitle(item)}`}
          onClick={() => onMark(item, "inList")} />
        <MarkButton label={mark.mastered ? "已掌握" : "掌握"} active={mark.mastered}
          ariaLabel={`${mark.mastered ? "取消已掌握" : "标记已掌握"}：${displayTitle(item)}`}
          onClick={() => onMark(item, "mastered")} />
      </div>
    </article>
  );
}

function MarkButton({ label, active, ariaLabel, onClick }: {
  label: string; active: boolean; ariaLabel: string; onClick: () => void;
}) {
  return (
    <button type="button" aria-label={ariaLabel} aria-pressed={active} onClick={onClick}
      className={`flex-1 rounded-lg px-2 py-1.5 text-[13px] ${active ? "bg-[var(--accent-soft)] font-semibold text-[var(--text)] border border-[var(--accent)]" : "border border-[var(--border)] text-[var(--dim)]"}`}>
      {label}
    </button>
  );
}

// ---------- 主题阅读页：桌面宽版双栏（正文 + 关系侧栏） ----------
function Detail({ item, mark, originLabel, onClose, onMark, onOpenRelated, onGoStage, onGoView }: {
  item: Item; mark: Mark; originLabel: string | null; onClose: () => void;
  onMark: (f: MarkField) => void; onOpenRelated: (id: string) => void;
  onGoStage: (no: number) => void; onGoView: (v: View) => void;
}) {
  const [copied, setCopied] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // P1 治理：互链打开新条目时面板回顶，不再落在新条目中下部
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    setCopied("");
  }, [item.id]);
  // P3 焦点陷阱：打开时聚焦关闭按钮，Tab 在弹窗内循环，关闭后恢复原焦点，背景不可达
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
      )).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusables.length === 0) return;
      const first = focusables[0] as HTMLElement;
      const last = focusables[focusables.length - 1] as HTMLElement;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose, item.id]);
  const rel = useMemo(() => relationsOf(item), [item]);
  const copyText = async (text: string, okMsg: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(okMsg); }
    catch { setCopied("复制失败，请长按文本手动复制"); }
  };
  const relGroup = (title: string, items: Item[]) => items.length > 0 && (
    <DetailSection title={title}>
      <div className="space-y-1.5">
        {items.map((r) => (
          <button key={r.id} type="button" onClick={() => onOpenRelated(r.id)}
            aria-label={`查看${KIND_LABEL[r.kind]}：${displayTitle(r)}`}
            className="block w-full rounded-xl border border-[var(--border)] p-3 text-left text-sm hover:border-[var(--accent)]">
            <span className="flex items-center gap-1.5">
              <LevelBadge level={r.level} />
              <span className="font-semibold">{displayTitle(r)}</span>
            </span>
            <span className="mt-0.5 block text-[var(--dim)]">{r.summary}</span>
          </button>
        ))}
      </div>
    </DetailSection>
  );
  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={`详情：${displayTitle(item)}`}>
      <button type="button" aria-label="点击背景关闭详情" onClick={onClose} className="absolute inset-0 bg-black/55" />
      <div ref={panelRef} className="absolute inset-x-0 bottom-0 max-h-[94vh] overflow-y-auto rounded-t-3xl bg-[var(--surface)] p-5 pb-safe md:inset-x-auto md:right-0 md:top-0 md:h-full md:max-h-none md:w-[min(860px,96vw)] md:rounded-none lg:w-[min(1180px,96vw)] lg:p-8">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <LevelBadge level={item.level} />
            <span className="font-mono2 rounded-full border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--dim)]">
              {KIND_LABEL[item.kind]} · {item.category}
            </span>
            {(() => {
              const found = GUIDE_STAGES.find((st) => {
                const sm = STAGE_SAMPLES[st.no];
                return sm && (sm.toolIds.includes(item.id) || sm.scenarioIds.includes(item.id)
                  || sm.sections.some((sec) => sec.itemIds.includes(item.id))
                  || (STAGE_META[st.no]?.deepItemIds.includes(item.id) ?? false));
              });
              if (found) {
                return (
                  <button type="button" onClick={() => onGoStage(found.no)}
                    aria-label={`回到阶段 ${found.no} 学习`}
                    className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">
                    阶段 {found.no} 学习
                  </button>
                );
              }
              // P3：无所属阶段不冒充阶段 0，给真实的扩展篇/贯穿层入口
              const ext: [View, string] =
                item.kind === "tool" ? ["tools", "扩展篇 A · 工具生态"]
                : item.kind === "scenario" || /产品、商业|产品形态/.test(item.category)
                  ? ["product", "扩展篇 B · 产品与一人公司"]
                  : /AI 编程认知|提示、上下文|AI 编程工具全景/.test(item.category)
                    ? ["method", "贯穿层 · AI 方法论"]
                    : ["encyclopedia", "扩展篇 C · 百科排错"];
              return (
                <button type="button" onClick={() => onGoView(ext[0])}
                  aria-label={`本条目属${ext[1]}，进入该篇`}
                  className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">
                  {ext[1]} →
                </button>
              );
            })()}
          </div>
          <button ref={closeRef} type="button" onClick={onClose}
            aria-label={originLabel ? `关闭详情，返回${originLabel}` : "关闭详情"}
            className="shrink-0 rounded-full border border-[var(--border)] px-3 py-1 text-sm font-semibold">
            {originLabel ? `← 返回${originLabel}` : "关闭"}
          </button>
        </div>
        <h2 className="font-display mt-3 text-3xl font-bold leading-snug">{displayTitle(item)}</h2>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
          <div className="min-w-0">
            <DetailSection title="定义">
              <p className="max-w-3xl text-base leading-8">{item.summary}</p>
              {item.analogy && (
                <p className="mt-3 rounded-xl bg-[var(--surface2)] p-3 text-[15px] leading-7">小白类比：{item.analogy}</p>
              )}
            </DetailSection>

            <GovernanceBlock item={item} onOpenRelated={onOpenRelated} />

            <Exercise itemId={item.id} />

            {item.kind === "scenario" && rel.themes.length > 0 && (
              <DetailSection title="这个场景需要的主题（先懂这些再动手）">
                <div className="flex flex-wrap gap-1.5">
                  {rel.themes.map((t) => (
                    <button key={t.id} type="button" onClick={() => onOpenRelated(t.id)}
                      aria-label={`查看所需主题：${displayTitle(t)}`}
                      className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-semibold">
                      {displayTitle(t)}
                    </button>
                  ))}
                </div>
              </DetailSection>
            )}

            {item.points.length > 0 && (
              <DetailSection title={item.kind === "trouble" ? "可能原因" : item.kind === "concept" ? "例子与要点" : "核心知识"}>
                <ul className="list-disc space-y-2 pl-5 text-[15px] leading-7">
                  {item.points.map((p) => <li key={p}>{p}</li>)}
                </ul>
              </DetailSection>
            )}
            {item.steps && item.steps.length > 0 && (
              <DetailSection title={item.kind === "trouble" ? "修复步骤" : item.kind === "scenario" ? "照着做的步骤" : "步骤"}>
                <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-7">
                  {item.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              </DetailSection>
            )}
            {item.extra && (
              <DetailSection title="详情">
                <dl className="space-y-2 text-[15px] leading-7">
                  {item.extra.map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <dt className="shrink-0 font-semibold">{k}</dt>
                      <dd className="min-w-0 break-words text-[var(--dim)]"><Linkify text={v} /></dd>
                    </div>
                  ))}
                </dl>
              </DetailSection>
            )}
            {item.body && (
              <DetailSection title={item.kind === "template" ? "模板正文（可复制）" : "正文"}>
                <pre className="whitespace-pre-wrap rounded-xl bg-[var(--surface2)] p-3 text-[15px] leading-7">{item.body}</pre>
                <button type="button" onClick={() => copyText(item.body as string, "已复制到剪贴板")}
                  aria-label={`复制正文：${displayTitle(item)}`}
                  className="mt-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">
                  {item.kind === "template" ? "复制模板" : "复制正文"}
                </button>
                {copied && <span role="status" className="ml-2 text-sm text-[var(--dim)]">{copied}</span>}
              </DetailSection>
            )}
            {(item.codes ?? []).length > 0 && (
              <DetailSection title="代码实验室（可复制，改完要跑通再算数）">
                <div className="space-y-4">
                  {(item.codes ?? []).map((c) => (
                    <div key={c.title}>
                      <p className="text-sm font-semibold">{c.title} <span className="font-mono2 text-xs text-[var(--dim)]">{c.language}</span></p>
                      <pre className="mt-1 overflow-x-auto whitespace-pre rounded-xl bg-[var(--surface2)] p-3 font-mono2 text-[13px] leading-relaxed">{c.code}</pre>
                      <p className="mt-1.5 text-[15px] leading-7 text-[var(--dim)]">{c.note}</p>
                      <button type="button" aria-label={`复制代码示例：${c.title}`}
                        onClick={() => copyText(c.code, "代码已复制：" + c.title)}
                        className="mt-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">复制代码</button>
                    </div>
                  ))}
                </div>
                {copied && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{copied}</p>}
              </DetailSection>
            )}
            {item.pitfalls.length > 0 && (
              <DetailSection title={item.kind === "concept" ? "常见误解" : "常见坑 / 风险"}>
                <ul className="list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--coral)]">
                  {item.pitfalls.map((p) => <li key={p}>{p}</li>)}
                </ul>
              </DetailSection>
            )}
            {item.practice && (
              <DetailSection title="最小实践">
                <p className="rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">{item.practice}</p>
              </DetailSection>
            )}
            {item.acceptance && (
              <DetailSection title="验收标准">
                <p className="rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">{item.acceptance}</p>
              </DetailSection>
            )}
            {item.selfCheck && item.selfCheck.length > 0 && (
              <DetailSection title="自测（能逐条验证才算懂）">
                <ul className="space-y-1.5 text-[15px] leading-7">
                  {item.selfCheck.map((s) => (
                    <li key={s} className="rounded-xl bg-[var(--accent-soft)] p-2.5">☐ {s}</li>
                  ))}
                </ul>
              </DetailSection>
            )}

            <div className="mt-6 flex gap-1.5">
              <MarkButton label={mark.favorite ? "已收藏" : "收藏"} active={mark.favorite}
                ariaLabel={`${mark.favorite ? "取消收藏" : "收藏"}：${displayTitle(item)}`} onClick={() => onMark("favorite")} />
              <MarkButton label={mark.inList ? "在清单" : "加清单"} active={mark.inList}
                ariaLabel={`${mark.inList ? "移出学习清单" : "加入学习清单"}：${displayTitle(item)}`} onClick={() => onMark("inList")} />
              <MarkButton label={mark.mastered ? "已掌握" : "标记掌握"} active={mark.mastered}
                ariaLabel={`${mark.mastered ? "取消已掌握" : "标记已掌握"}：${displayTitle(item)}`} onClick={() => onMark("mastered")} />
            </div>
          </div>

          <aside className="min-w-0 lg:sticky lg:top-0 lg:self-start" aria-label="关系侧栏">
            {(rel.prev || rel.next) && (
              <DetailSection title="前置与下一步">
                <div className="space-y-1.5">
                  {rel.prev && (
                    <button type="button" onClick={() => onOpenRelated(rel.prev?.id as string)}
                      aria-label={`前置主题：${displayTitle(rel.prev)}`}
                      className="block w-full rounded-xl border border-[var(--border)] p-3 text-left text-sm hover:border-[var(--accent)]">
                      <span className="text-xs text-[var(--dim)]">← 前置</span>
                      <span className="block font-semibold">{displayTitle(rel.prev)}</span>
                    </button>
                  )}
                  {rel.next && (
                    <button type="button" onClick={() => onOpenRelated(rel.next?.id as string)}
                      aria-label={`下一步主题：${displayTitle(rel.next)}`}
                      className="block w-full rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3 text-left text-sm">
                      <span className="text-xs text-[var(--dim)]">下一步 →</span>
                      <span className="block font-semibold">{displayTitle(rel.next)}</span>
                    </button>
                  )}
                </div>
              </DetailSection>
            )}
            {item.kind !== "knowledge" && relGroup("相关主题", rel.themes)}
            {relGroup("相关概念", rel.concepts)}
            {relGroup("相关工具", rel.tools)}
            {relGroup("相关场景", rel.scenarios)}
            {relGroup("相关模板清单", rel.templates)}
            {relGroup("相关排错", rel.troubles)}
          </aside>
        </div>
        <p className="mt-6 border-t border-[var(--border)] pt-4 pb-4 text-xs text-[var(--dim)]">
          条目按四层时效台账治理（常青 2 年 / 演进半年 / 易变月度 / 产品季度复核样本），复核日期 {REVIEW_DATE}；
          易变层价格与规则以官方页面为准，过期条目自动降权。本站不承诺收入结果。
        </p>
      </div>
    </div>
  );
}

function Exercise({ itemId }: { itemId: string }) {
  const quizzes = ITEM_EXERCISES[itemId];
  if (!quizzes) return null;
  return (
    <section aria-label="互动练习" className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3">
      <QuizList quizzes={quizzes} title="互动练习（教学模拟，四选项）"
        note="首次/到期为正式作答；同会话重答是练习模式，不刷连对、错题与到期。" />
    </section>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5" aria-label={title}>
      <h3 className="font-display font-bold">{title}</h3>
      <div className="mt-1.5">{children}</div>
    </section>
  );
}

// ---------- 工具库：分类 / 对比 / 选型向导 ----------
function ToolsView(props: CardProps) {
  const [tab, setTab] = useState<"list" | "wizard" | "compare">("list");
  const [cat, setCat] = useState("全部");
  const [level, setLevel] = useState<Level | "全部">("全部");
  const [domesticOnly, setDomesticOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [goal, setGoal] = useState("site");
  const [base, setBase] = useState("zero");
  const [budget, setBudget] = useState("free");
  const [region, setRegion] = useState("cn");

  const tools = ALL_ITEMS.filter((i) => i.kind === "tool");
  const extraOf = (i: Item, k: string) => i.extra?.find(([key]) => key === k)?.[1] ?? "";
  const filtered = tools.filter((i) =>
    (cat === "全部" || i.category === cat)
    && (level === "全部" || i.level === level)
    && (!domesticOnly || /国内可|国内直连|国内使用|国内生态|可接国内/.test(extraOf(i, "国内可用性")))
    && (!freeOnly || extraOf(i, "价格与免费额度").includes("免费")));
  const byTitle = (t: string) => tools.find((i) => i.title.includes(t));
  const toggleCompare = (id: string) =>
    setCompareIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? prev : [...prev, id]);

  const recommendation = useMemo(() => {
    const picks: (Item | undefined)[] = [];
    const why: string[] = [];
    if (goal === "site") { picks.push(byTitle(region === "cn" ? "TRAE" : "Lovable"), byTitle("静态托管"), byTitle("域名")); why.push("先快速上线验证，再绑自有域名；AI 建站设毕业标准，长期产品迁自有仓库"); }
    if (goal === "aitool") { picks.push(byTitle(region === "byok" ? "OpenCode" : region === "cn" ? "TRAE" : "Grok Build"), byTitle("国内大模型"), byTitle("静态托管")); why.push("三路径选一：国内直连 / 国际主流 / 开源 BYOK，编辑器出界面、模型 API 做核心"); }
    if (goal === "paid") { picks.push(byTitle(region === "cn" ? "CloudBase" : "Supabase"), byTitle(region === "cn" ? "微信支付" : "Paddle"), byTitle("模型 API")); why.push("双栈收款：国内微信/支付宝，出海优先 MoR 代收代缴多国税费"); }
    if (goal === "kb") { picks.push(byTitle("国内大模型"), byTitle("文档与知识"), byTitle("模型 API")); why.push("自研 Agentic RAG：混合检索+rerank+引用评测，文档先整理再入库，权限先设计"); }
    if (goal === "auto") { picks.push(byTitle("MCP"), byTitle("定时任务"), byTitle("GitHub Actions")); why.push("先手动跑通再自动化：脚本+定时任务+MCP，危险动作加确认，失败有告警"); }
    if (budget === "free") why.push("免费退潮转计量：先看清 credits/tokens 口径与预算止损，再验证有人用；订阅不等于无限");
    if (budget === "paid") why.push("可付费：优先稳定与导出能力，订阅成本计入产品毛利");
    if (base === "zero") why.push("零基础：避开 CLI 智能体与自建服务器，先用可视化工具");
    if (base === "code") why.push("有代码基础：编辑器+Git 长期掌控，CLI 智能体提效，四件套与权限沙箱先设好");
    if (region === "byok") why.push("开源 BYOK：自带 key 接国产 API 控成本，key 保管与限额自理");
    if (region === "global") why.push("国际主流：国外账号/支付，大陆连通性未实测，不承诺直连");
    return { items: picks.filter((i): i is Item => !!i), why };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal, base, budget, region]);

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-sm ${active ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`;
  const wizGroup = (label: string, value: string, set: (v: string) => void, opts: [string, string][]) => (
    <div className="mt-3">
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {opts.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => set(v)} className={chip(value === v)}>{l}</button>
        ))}
      </div>
    </div>
  );

  return (
    <section aria-label="工具生态与选型">
      <SectionHead title="工具生态与选型（扩展篇 A）" sub={`指南的工具层：2026 三路径选型（国内直连/国际主流/开源 BYOK）+ 双栈对照 + 原指南生态全文 + 补强工具分类（含服务器与运维、Harness 与评测：promptfoo/Langfuse/Context7/Playwright MCP 等，带状态/许可证/替代者/核查日期四字段）、对比与选型向导 · 价格快照 ${UPDATE2026_DATE}，以官网为准`} />
      <PagePosition text="工具三层：这里是「认识」层（全景与选型知识）→ 三档工具组合是「选择」层（按经营阶段推荐）→ 我的工具栈是「管理」层（订阅、成本、续费）。"
        links={[
          { label: "选择 · 三档工具组合与预算", hash: "#/product/ops-tools" },
          { label: "管理 · 我的工具栈", hash: "#/product/ws-tools" },
        ]} />
      <ThreePathsSection {...props} />
      <DualStackSection {...props} />
      <h3 className="font-display mt-6 text-2xl font-bold">现代 AI 编程生态与工程工具链（原文全文）</h3>
      <Lazy label="工具生态原文"><LibraryByKind kind="ecosystem" heading="工具生态原文" /></Lazy>
      <h3 className="font-display mt-12 text-2xl font-bold">补强工具库：分类、对比与选型</h3>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="工具库视图">
        {([["list", "全部工具"], ["wizard", "选型向导"], ["compare", `对比（${compareIds.length}/3）`]] as const).map(([t, l]) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={chip(tab === t)}>{l}</button>
        ))}
      </div>

      {tab === "wizard" && (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="font-display text-lg font-bold">工具选型向导</h3>
          <p className="text-sm text-[var(--dim)]">回答 4 个问题，给你一套可落地的工具组合与理由。</p>
          {wizGroup("你想做什么？", goal, setGoal, [["site", "个人网站/落地页"], ["aitool", "AI 小工具"], ["paid", "付费产品"], ["kb", "知识库问答"], ["auto", "自动化提效"]])}
          {wizGroup("你的基础？", base, setBase, [["zero", "零基础"], ["some", "会一点"], ["code", "能写代码"]])}
          {wizGroup("预算？", budget, setBudget, [["free", "先免费验证"], ["paid", "可付费订阅"]])}
          {wizGroup("走哪条路径？", region, setRegion, [["cn", "国内直连"], ["global", "国际主流（海外）"], ["byok", "开源 BYOK"]])}
          <div className="mt-4 rounded-xl bg-[var(--accent-soft)] p-3">
            <p className="text-sm font-semibold">推荐组合</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {recommendation.why.map((w) => <li key={w}>{w}</li>)}
            </ul>
          </div>
          <ItemGrid items={recommendation.items} {...props} />
        </div>
      )}

      {tab === "compare" && (
        <div className="mt-3">
          {compareIds.length === 0
            ? <Empty text="还没选对比对象。去「全部工具」点任意工具卡下方的「加入对比」，最多选 3 个。" />
            : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {compareIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i).map((i) => (
                  <article key={i.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold">{i.title}</h3>
                      <button type="button" onClick={() => toggleCompare(i.id)} aria-label={`移出对比：${i.title}`}
                        className="shrink-0 rounded-lg border border-[var(--border)] px-2 py-1 text-xs">移出</button>
                    </div>
                    <p className="mt-1 text-sm text-[var(--dim)]">{i.summary}</p>
                    <dl className="mt-2 space-y-2 text-sm">
                      <div><dt className="font-semibold">分类 / 等级</dt><dd className="text-[var(--dim)]">{i.category} · {i.level}</dd></div>
                      {i.points.map((pt) => <div key={pt}><dd className="text-[var(--dim)]">{pt}</dd></div>)}
                      {(i.extra ?? []).map(([k, v]) => (
                        <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-[var(--dim)]">{v}</dd></div>
                      ))}
                      <div><dt className="font-semibold">风险</dt><dd className="text-[var(--coral)]">{i.pitfalls.join("；")}</dd></div>
                    </dl>
                    <button type="button" onClick={() => props.onOpen(i)} aria-label={`查看详情：${i.title}`}
                      className="mt-3 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]">看详情</button>
                  </article>
                ))}
              </div>
            )}
        </div>
      )}

      {tab === "list" && (
        <div>
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="工具分类筛选">
            {["全部", ...TOOL_CATS].map((c) => (
              <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={chip(cat === c)}>{c}</button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="工具附加筛选">
            <button type="button" aria-pressed={domesticOnly} onClick={() => setDomesticOnly(!domesticOnly)} className={chip(domesticOnly)}>只看国内可用</button>
            <button type="button" aria-pressed={freeOnly} onClick={() => setFreeOnly(!freeOnly)} className={chip(freeOnly)}>只看有免费额度</button>
          </div>
          <LevelFilter level={level} setLevel={setLevel} />
          <p className="mt-2 text-xs text-[var(--dim)]" role="status">点「加入对比」可横向比较最多 3 个工具</p>
          {filtered.length === 0
            ? <Empty text="当前筛选下没有工具，放宽分类或关掉附加筛选试试。" />
            : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((item) => (
                  <div key={item.id}>
                    <ItemCard item={item} mark={props.markOf(item.id)} onOpen={props.onOpen} onMark={props.onMark} />
                    <button type="button" onClick={() => toggleCompare(item.id)}
                      aria-pressed={compareIds.includes(item.id)}
                      aria-label={`${compareIds.includes(item.id) ? "移出对比" : "加入对比"}：${item.title}`}
                      className={`mt-1 w-full rounded-lg px-2 py-1.5 text-[13px] ${compareIds.includes(item.id) ? "border border-[var(--accent)] bg-[var(--accent-soft)] font-semibold" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                      {compareIds.includes(item.id) ? "已在对比中（点此移出）" : compareIds.length >= 3 ? "对比已满 3 个" : "加入对比"}
                    </button>
                  </div>
                ))}
              </div>
            )}
        </div>
      )}
    </section>
  );
}

