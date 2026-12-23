import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { QuizDef } from "./learning-data";

// P2 学习产品化组件层：清单打卡、测验卡（答错先提示）、自测自评、入学诊断。
// 状态由 App 通过 Context 注入（服务端持久化），原文层与阶段层共用。

export interface QuizRecord {
  quizId: string; stageNo: number; attempts: number; wrongCount: number;
  firstCorrect: boolean | null; lastCorrect: boolean; lastChosen: number;
  streak: number; dueAt: number | null; updatedAt: number;
}
export type ProfileKey = "zero" | "some" | "product" | "engineer";
export interface LearnerProfile { profile: string; answers: number[]; updatedAt: number }

export interface AnswerResult {
  correct: boolean;
  mode: "graded" | "practice";
  downgraded: boolean;
  correctIndex: number | null;
  explanation: string | null;
  feedback: string | null;
}

export interface LearningState {
  loading: boolean;
  error: boolean;
  checks: Map<string, boolean>;
  quizzes: Map<string, QuizRecord>;
  profile: LearnerProfile | null;
  toggleCheck: (checkId: string, stageNo: number, done: boolean) => void;
  /** 第 3 批可信判分：对错、模式（正式/练习）与答案揭示全由服务端决定，
   *  客户端题库无答案；正式作答答错时 correctIndex/explanation 为 null。 */
  answerQuiz: (quiz: QuizDef, chosenIndex: number, mode: "graded" | "practice",
    requestId: string) => Promise<AnswerResult>;
  saveProfile: (profile: ProfileKey, answers: number[]) => void;
  navigateHash: (hash: string) => void;
}

const EMPTY: LearningState = {
  loading: true, error: false,
  checks: new Map(), quizzes: new Map(), profile: null,
  toggleCheck: () => {}, answerQuiz: async () => ({ correct: false, mode: "practice" as const, downgraded: false, correctIndex: null, explanation: null, feedback: null }), saveProfile: () => {},
  navigateHash: (hash) => { window.location.hash = hash; },
};

export const LearningContext = createContext<LearningState>(EMPTY);
export const useLearning = () => useContext(LearningContext);

// 返回导航修复：当前页以 App 的路由状态为准，不读 window.location.hash。
// Muse 外壳会拦截 hash 变化，hash 可能为空或停留在初始蓝图页；
// 旧实现据此拼锚点基底，在工具/方法等页点目录会跳回蓝图。
let registeredNavigator: ((hash: string) => void) | null = null;
let registeredCurrentHash = "#/blueprint";
export function registerNavigation(
  navigate: (hash: string) => void, currentHash: string,
) {
  registeredNavigator = navigate;
  registeredCurrentHash = currentHash;
}

// 深链接锚点跳转：经 App 路由状态导航（进返回栈）并滚动到元素；
// 懒加载分包未到时元素可能暂不存在，App 的路由 effect 会重试滚动。
export function scrollToAnchor(id: string) {
  const cur = registeredCurrentHash;
  // 支持全部 hash 形态——pf-step 锚点归产品页，从详情/搜索/我的
  // 跳锚点时回蓝图基底，不再拼出 #/item/x/pf-step-y 这类错误 hash。
  let base = cur.replace(/\/(orig-sec|deep-sec|p1-sec|lib|orig-check|orig-quiz|stage-exercise|blueprint|pf-step|ops|ops90)-[^/]*$/, "");
  if (id.startsWith("pf-step-") || id.startsWith("ops-") || id.startsWith("ops90-")) base = "#/product";
  else if (/^#\/(item|search|mine)(\/|\?|$)/.test(base)) base = "#/blueprint";
  const next = `${base}/${id}`;
  if (next !== cur) {
    if (registeredNavigator) registeredNavigator(next);
    else window.location.hash = next;
  }
  window.setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 80);
}

export function formatDue(dueAt: number | null): string {
  if (!dueAt) return "未排复习";
  const now = Date.now();
  const diff = dueAt - now;
  if (diff <= 0) return "复习已到期";
  const days = Math.ceil(diff / (24 * 60 * 60 * 1000));
  return days <= 1 ? "明天复习" : `${days} 天后复习`;
}

export function isWrongBook(r: QuizRecord): boolean {
  return r.wrongCount > 0 && r.streak < 2;
}
export function isDue(r: QuizRecord): boolean {
  return r.dueAt !== null && r.dueAt <= Date.now();
}

// ---------- 清单打卡（持久化） ----------
export function CheckRow({ checkId, stageNo, title, desc, badge }: {
  checkId: string; stageNo: number; title: string; desc?: string; badge?: string;
}) {
  const { checks, toggleCheck, loading, error } = useLearning();
  const done = checks.get(checkId) ?? false;
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border)] p-3 text-[15px] leading-7">
      {/* P1 治理：进度加载失败时禁用打卡，避免勾了却存不下还以为已保存 */}
      <input type="checkbox" checked={done} disabled={loading || error}
        title={error ? "学习进度加载失败，恢复后才能打卡" : undefined}
        onChange={(e) => toggleCheck(checkId, stageNo, e.target.checked)}
        aria-label={`打卡：${title}`}
        className="mt-1.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
      <span>
        <span className={done ? "font-semibold text-[var(--dim)] line-through" : "font-semibold"}>{title}</span>
        {badge && (
          <span className="ml-2 rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs text-[var(--dim)]">{badge}</span>
        )}
        {desc && <span className="block text-sm text-[var(--dim)]">{desc}</span>}
      </span>
    </label>
  );
}

export function CheckProgress({ ids, label }: { ids: string[]; label: string }) {
  const { checks, loading, error } = useLearning();
  const done = ids.filter((id) => checks.get(id)).length;
  return (
    <p role="status" className="mt-2 text-sm text-[var(--dim)]">
      {label} {done}/{ids.length}
      {ids.length > 0 && done === ids.length && " · 全部通过，可以进入下一步"}
      {/* 按真实保存状态文案，不恒称已保存 */}
      <span className="ml-2 text-xs">
        {error ? "（进度加载失败，打卡暂不可用）" : loading ? "（正在加载进度…）" : "（服务端保存，刷新不丢）"}
      </span>
    </p>
  );
}

// ---------- 测验卡：服务端判分，答错先提示不揭示，再答（练习）才展开解析 ----------
export function QuizCard({ quiz, index }: { quiz: QuizDef; index?: number }) {
  const { quizzes, answerQuiz, navigateHash } = useLearning();
  const record = quizzes.get(quiz.id);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  // 服务端返回的揭示信息（答对/练习才有）；本地无任何答案数据。
  const [reveal, setReveal] = useState<{
    correct: boolean; correctIndex: number;
    explanation: string | null; feedback: string | null;
  } | null>(null);
  const [sessionMode, setSessionMode] = useState<"graded" | "practice" | null>(null);
  const notYetDue = !!record?.dueAt && record.dueAt > Date.now();
  // P1-8 防重：ref 同步拦截双击/已选错项/请求进行中，不等重渲染。
  const sessionModeRef = useRef<"graded" | "practice" | null>(null);
  const revealedRef = useRef(false);
  const pendingRef = useRef(false);
  const wrongPicksRef = useRef<Set<number>>(new Set());
  const [wrongPicks, setWrongPicks] = useState<Set<number>>(new Set());
  const [pending, setPending] = useState(false);
  // 作答保存失败就地提示 + 同 requestId 重提（服务端幂等，不重复计）。
  const [saveError, setSaveError] = useState("");
  const [failedAttempt, setFailedAttempt] = useState<{
    oi: number; mode: "graded" | "practice"; requestId: string;
  } | null>(null);

  const applyResult = (oi: number, r: AnswerResult) => {
    sessionModeRef.current = r.mode;
    setSessionMode(r.mode);
    if (r.correctIndex !== null) {
      revealedRef.current = true;
      setReveal({ correct: r.correct, correctIndex: r.correctIndex,
        explanation: r.explanation, feedback: r.feedback });
      setRevealed(true);
      setHintShown(false);
    } else {
      // 正式作答答错：服务端不揭示答案，只给提示再答（下一次为练习）。
      wrongPicksRef.current.add(oi);
      setWrongPicks(new Set(wrongPicksRef.current));
      setHintShown(true);
    }
  };

  const submitAnswer = (oi: number, mode: "graded" | "practice", requestId: string) => {
    setSaveError("");
    pendingRef.current = true;
    setPending(true);
    answerQuiz(quiz, oi, mode, requestId)
      .then((r) => { setFailedAttempt(null); applyResult(oi, r); })
      .catch(() => {
        setFailedAttempt({ oi, mode, requestId });
        setSaveError("作答保存失败（网络问题），成绩可能未记录。点「重新提交」重试，不会重复计数。");
      })
      .finally(() => { pendingRef.current = false; setPending(false); });
  };

  const choose = (oi: number) => {
    if (revealedRef.current || pendingRef.current || wrongPicksRef.current.has(oi)) return;
    // 意图模式仅作声明，服务端按周期状态决定正式/练习（新题强制正式）。
    const mode: "graded" | "practice" =
      sessionModeRef.current !== null || notYetDue ? "practice" : "graded";
    setPicked(oi);
    submitAnswer(oi, mode, crypto.randomUUID());
  };
  const retry = () => {
    revealedRef.current = false;
    setPicked(null); setRevealed(false); setHintShown(false); setReveal(null);
    wrongPicksRef.current = new Set();
    setWrongPicks(new Set());
  };

  return (
    <div className="mt-5 border-t border-[var(--border)] pt-4 first:border-t-0 first:pt-0">
      <p className="text-[15px] font-semibold leading-7">
        {index !== undefined && `${index + 1}. `}{quiz.question}
      </p>
      {record && (
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--dim)]" role="status">
          <span>首次正式作答：{record.firstCorrect === null ? "尚未（练习不计）" : record.firstCorrect ? "答对" : "答错"}</span>
          <span>尝试 {record.attempts} 次</span>
          {record.wrongCount > 0 && <span>错 {record.wrongCount} 次</span>}
          {record.streak > 0 && <span>连对 {record.streak}</span>}
          <span>{formatDue(record.dueAt)}</span>
          {isWrongBook(record) && <span className="font-semibold text-[var(--coral)]">在错题本中</span>}
        </p>
      )}
      <div className="mt-2 flex flex-col gap-1.5">
        {quiz.options.map((opt, oi) => {
          const isPicked = picked === oi;
          const isRight = reveal !== null && oi === reveal.correctIndex;
          const showRight = revealed && isRight;
          const showWrong = (isPicked && !isRight && (hintShown || revealed))
            || wrongPicks.has(oi);
          return (
            <button key={opt.text} type="button" aria-pressed={isPicked}
              aria-label={`测验选项：${opt.text}`}
              disabled={revealed || pending || wrongPicks.has(oi)}
              onClick={() => choose(oi)}
              className={`rounded-xl border p-2.5 text-left text-sm leading-6 ${
                showRight ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold"
                : showWrong ? "border-[var(--coral)] font-semibold"
                : isPicked ? "border-[var(--accent)] font-semibold"
                : "border-[var(--border)]"}`}>
              {String.fromCharCode(65 + oi)}. {opt.text}
              {showRight && " ✓"}
              {showWrong && " ✕"}
            </button>
          );
        })}
      </div>
      {saveError && (
        <p role="alert" className="mt-2 rounded-xl border border-dashed border-[var(--coral)] p-3 text-[15px] leading-7">
          {saveError}
          {failedAttempt && (
            <button type="button" className="ml-2 rounded-lg border border-[var(--coral)] px-3 py-1 text-sm font-semibold"
              aria-label={`重新提交作答：${quiz.question}`}
              onClick={() => submitAnswer(failedAttempt.oi, failedAttempt.mode, failedAttempt.requestId)}>
              重新提交
            </button>
          )}
        </p>
      )}
      {hintShown && !revealed && (
        <p role="status" className="mt-2 rounded-xl border border-dashed border-[var(--coral)] p-3 text-[15px] leading-7">
          还不对，先不公布答案。提示：{quiz.hint} 再想想，选一个不同的选项。
          <span className="block text-sm text-[var(--dim)]">
            {sessionMode === "graded"
              ? "刚才那次已记为正式作答（进错题本、明天到期）；接下来是练习模式，答对也不会刷掉错题与到期。"
              : "练习模式：不改变连对、错题与复习到期。"}
          </span>
        </p>
      )}
      {revealed && picked !== null && reveal && (
        <div role="status" className="mt-2 rounded-xl bg-[var(--surface2)] p-3 text-[15px] leading-7">
          <p>
            {sessionMode === "practice"
              ? (reveal.correct
                  ? "练习答对了。练习模式不改变连对、错题与复习到期——到期那天的正式作答才计数。"
                  : `正确答案是 ${String.fromCharCode(65 + reveal.correctIndex)}。练习模式不改变连对、错题与复习到期。`)
              : reveal.correct
                ? "正式作答答对了。已排入间隔复习，到期再答一次巩固；现在重答只是练习，不刷连对。"
                : `正确答案是 ${String.fromCharCode(65 + reveal.correctIndex)}。正式作答已记错，这题进错题本、明天到期；现在重答是练习模式，刷不掉错题。`}
          </p>
          {reveal.explanation && <p className="mt-1">解析：{reveal.explanation}</p>}
          {reveal.feedback && !reveal.correct && (
            <p className="mt-1 text-[var(--dim)]">你选的选项问题在于：{reveal.feedback}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => navigateHash(quiz.sectionHash)}
              aria-label={`回看关联小节：${quiz.sectionLabel}`}
              className="rounded-lg border border-[var(--accent)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold">
              回看：{quiz.sectionLabel} →
            </button>
            <button type="button" onClick={retry} aria-label={`以练习模式重做这道题：${quiz.question}`}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold">
              再练一次（练习模式）
            </button>
          </div>
        </div>
      )}
      {!revealed && record && record.firstCorrect !== null && picked === null && (
        <p className="mt-2 text-xs text-[var(--dim)]">
          上次正式作答{record.lastCorrect ? "答对" : "答错"} · {formatDue(record.dueAt)} ·
          {notYetDue ? "未到期，现在作答是练习模式（不刷连对与到期）" : "已到期，点选项即正式作答"}
        </p>
      )}
      {!revealed && !record && picked === null && (
        <p className="mt-2 text-xs text-[var(--dim)]">首次作答为正式作答：答错进错题本并排明天复习，答对按间隔排复习。</p>
      )}
    </div>
  );
}

export function QuizList({ quizzes, title, note }: {
  quizzes: QuizDef[]; title: string; note?: string;
}) {
  const { quizzes: records } = useLearning();
  const done = quizzes.filter((q) => records.get(q.id)?.lastCorrect).length;
  const attempted = quizzes.filter((q) => records.has(q.id)).length;
  return (
    <div>
      <h4 className="font-display text-xl font-bold">
        {title} · 已答对 {done}/{quizzes.length}
        {attempted > 0 && <span className="ml-2 text-sm font-normal text-[var(--dim)]">已尝试 {attempted} 题</span>}
      </h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {note ?? "首次/到期作答为正式作答；答错先给提示，提示后再答与同会话重答都是练习模式，不刷连对、错题与到期。"}
      </p>
      {quizzes.map((q, i) => <QuizCard key={q.id} quiz={q} index={i} />)}
    </div>
  );
}

// ---------- 阶段自测：先答再展开 + 能独立讲清打卡（持久化） ----------
export function SelfTestList({ stageNo, items, idPrefix }: {
  stageNo: number; items: [string, string][]; idPrefix: string;
}) {
  const ids = items.map((_, i) => `${idPrefix}-${i + 1}`);
  return (
    <div>
      <div className="mt-3 space-y-2">
        {items.map(([q, a], i) => (
          <details key={q} className="rounded-xl border border-[var(--border)] p-3">
            <summary className="cursor-pointer text-[15px] font-semibold leading-7">{q}</summary>
            <p className="mt-1.5 text-[15px] leading-7 text-[var(--dim)]">{a}</p>
            <div className="mt-2">
              <CheckRow checkId={ids[i] as string} stageNo={stageNo}
                title="我能不看答案独立讲清这道题" />
            </div>
          </details>
        ))}
      </div>
      <CheckProgress ids={ids} label="自测已能独立讲清" />
    </div>
  );
}

// ---------- 入学诊断：零基础 / 会一点 / 产品型 / 工程型分流 ----------
export interface DiagnosisQuestion {
  q: string;
  options: { label: string; scores: Partial<Record<ProfileKey, number>> }[];
}
export const DIAGNOSIS_QUESTIONS: DiagnosisQuestion[] = [
  {
    q: "你写过代码吗？",
    options: [
      { label: "没写过，最多用过零代码/表格工具", scores: { zero: 3 } },
      { label: "改过小脚本或网页，照教程跑通过项目", scores: { some: 3 } },
      { label: "能独立做小项目，但没做过完整产品", scores: { some: 2, engineer: 1 } },
      { label: "职业开发，或独立交付过线上系统", scores: { engineer: 3 } },
    ],
  },
  {
    q: "终端、Git、部署，你的熟练度？",
    options: [
      { label: "没用过终端，Git 只听过名字", scores: { zero: 3 } },
      { label: "用过终端装东西，Git 会提交推送", scores: { some: 2 } },
      { label: "分支、回滚、CI、部署都实际用过", scores: { engineer: 3 } },
      { label: "不太关心技术细节，我更想做产品", scores: { product: 2 } },
    ],
  },
  {
    q: "你这次最想达成什么？",
    options: [
      { label: "从零做出第一个能收费的产品", scores: { product: 2, zero: 1 } },
      { label: "给现有业务/工作提效，做内部工具", scores: { product: 2, some: 1 } },
      { label: "系统补全栈与 AI 工程能力", scores: { engineer: 2, some: 1 } },
      { label: "先搞懂 AI 编程到底是怎么回事", scores: { zero: 2 } },
    ],
  },
  {
    q: "产品与商业方面，你现在在哪一步？",
    options: [
      { label: "还没具体想法，先学再说", scores: { zero: 1, some: 1 } },
      { label: "有想法，还没验证过有人愿意付费", scores: { product: 3 } },
      { label: "已有用户或收入，想把产品做扎实", scores: { product: 2, engineer: 1 } },
      { label: "做过产品/运营，缺的是技术实现", scores: { product: 3 } },
    ],
  },
  {
    q: "每周能投入多少时间？",
    options: [
      { label: "3 小时以内，碎片时间学", scores: { zero: 1 } },
      { label: "5–8 小时，能固定安排", scores: { some: 1, product: 1 } },
      { label: "8–12 小时，想按阶段推进", scores: { some: 1, engineer: 1 } },
      { label: "12 小时以上，想尽快出产品", scores: { product: 1, engineer: 1 } },
    ],
  },
];

export interface ProfilePlan {
  key: ProfileKey; label: string; summary: string;
  /** 继续学习推荐的起始阶段（诊断分流） */
  startStage: number;
  steps: { label: string; hash: string }[];
  itemIds: string[];
}
export const PROFILE_PLANS: Record<ProfileKey, ProfilePlan> = {
  zero: {
    key: "zero", label: "零基础", startStage: 0,
    summary: "先过验证关口想清做什么，再从阶段 0 地基慢慢来；工具先选零代码与 AI 编辑器，别一上来啃 CLI。",
    steps: [
      { label: "先过验证关口（选题+收款）", hash: "#/blueprint/blueprint-gate" },
      { label: "阶段 0 · 计算机与编程地基", hash: "#/stage/0" },
      { label: "阶段 1 · 网页基础", hash: "#/stage/1" },
      { label: "扩展篇 A · 工具选型向导", hash: "#/tools" },
    ],
    itemIds: ["sys-overview", "sys-env-node-python-git", "d2-k8", "d4-k3"],
  },
  some: {
    key: "some", label: "会一点", startStage: 1,
    summary: "跳过已会的地基，用阶段清单与测验自检定位缺口，从阶段 1/2 补齐前端工程化，再进后端契约。",
    steps: [
      { label: "阶段 1 · 网页基础（清单自检）", hash: "#/stage/1" },
      { label: "阶段 2 · 前端工程化", hash: "#/stage/2" },
      { label: "阶段 3 · 后端契约与失败设计", hash: "#/stage/3" },
      { label: "阶段 8 · AI 产品工程", hash: "#/stage/8" },
    ],
    itemIds: ["d5-k4", "d6-k1", "d7-k1", "q-k-token-billing"],
  },
  product: {
    key: "product", label: "产品型", startStage: 0,
    summary: "产品与验证优先：先选题收款与场景方案，技术按需回链阶段补；阶段 0 速通环境即可，不必先学完十阶段。",
    steps: [
      { label: "验证关口：选题与收款前置", hash: "#/blueprint/blueprint-gate" },
      { label: "扩展篇 B · 产品与一人公司", hash: "#/product" },
      { label: "阶段 0 · 环境速通", hash: "#/stage/0" },
      { label: "阶段 6 · 部署上线", hash: "#/stage/6" },
    ],
    itemIds: ["d10-k1", "d10-k2", "d10-k3", "d10-k4"],
  },
  engineer: {
    key: "engineer", label: "工程型", startStage: 3,
    summary: "直奔纵深：后端契约、工程化门禁与 AI 产品工程，重点补评测、Agent 治理与成本可靠性。",
    steps: [
      { label: "阶段 3 · 后端契约与失败设计", hash: "#/stage/3" },
      { label: "阶段 7 · 工程化与门禁", hash: "#/stage/7" },
      { label: "阶段 8 · AI 产品工程（含纵深）", hash: "#/stage/8" },
      { label: "阶段 9 · 运营成本与可靠性", hash: "#/stage/9" },
    ],
    itemIds: ["d7-k1", "d8-k6", "d9-k1", "q-k-token-billing"],
  },
};

export function scoreDiagnosis(answers: number[]): ProfileKey {
  const scores: Record<ProfileKey, number> = { zero: 0, some: 0, product: 0, engineer: 0 };
  answers.forEach((a, i) => {
    const opt = DIAGNOSIS_QUESTIONS[i]?.options[a];
    if (!opt) return;
    for (const [k, v] of Object.entries(opt.scores)) {
      scores[k as ProfileKey] += v ?? 0;
    }
  });
  const order: ProfileKey[] = ["zero", "some", "product", "engineer"];
  return order.reduce((best, k) => (scores[k] > scores[best] ? k : best), "zero" as ProfileKey);
}

export function Diagnosis({ onAddItems }: { onAddItems?: (ids: string[]) => void }) {
  const { profile, saveProfile, navigateHash } = useLearning();
  const [answers, setAnswers] = useState<(number | null)[]>(
    () => DIAGNOSIS_QUESTIONS.map(() => null),
  );
  const [redo, setRedo] = useState(false);
  // P1 治理：提交后保留本地结果与答案，保存失败不丢已填答案、可直接重提；
  // 服务端档案更新为本次结果后才切到已保存视图。
  const [localResult, setLocalResult] = useState<ProfileKey | null>(null);
  useEffect(() => {
    if (localResult && profile?.profile === localResult) {
      setRedo(false);
      setLocalResult(null);
    }
  }, [profile, localResult]);
  const savedKey = profile && !redo
    ? (Object.keys(PROFILE_PLANS).includes(profile.profile) ? profile.profile as ProfileKey : null)
    : null;
  const answeredAll = answers.every((a) => a !== null);

  if (savedKey) {
    const plan = PROFILE_PLANS[savedKey];
    return (
      <div>
        <p className="text-[15px] leading-7">
          你的入学诊断：<span className="font-display text-lg font-bold">{plan.label}</span>
          <span className="ml-2 text-sm text-[var(--dim)]">已保存，刷新不丢</span>
        </p>
        <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{plan.summary}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {plan.steps.map((s, i) => (
            <button key={s.hash + s.label} type="button" onClick={() => navigateHash(s.hash)}
              aria-label={`诊断推荐路径第 ${i + 1} 步：${s.label}`}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${i === 0
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "border border-[var(--border)] bg-[var(--bg)]"}`}>
              {i + 1}. {s.label}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {onAddItems && (
            <button type="button" onClick={() => onAddItems(plan.itemIds)}
              aria-label="把诊断推荐条目加入学习清单"
              className="rounded-xl border border-[var(--accent)] px-4 py-2 text-sm font-semibold">
              把推荐条目加入学习清单
            </button>
          )}
          <button type="button" onClick={() => { setRedo(true); setAnswers(DIAGNOSIS_QUESTIONS.map(() => null)); }}
            aria-label="重新做入学诊断"
            className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold">
            重新诊断
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        回答 5 个问题，定位你是零基础、会一点、产品型还是工程型，给你一条对应的学习路径，不用从头硬啃十阶段。
      </p>
      {DIAGNOSIS_QUESTIONS.map((dq, qi) => (
        <fieldset key={dq.q} className="mt-4">
          <legend className="text-[15px] font-semibold">{qi + 1}. {dq.q}</legend>
          <div className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:flex-wrap">
            {dq.options.map((opt, oi) => (
              <button key={opt.label} type="button" aria-pressed={answers[qi] === oi}
                aria-label={`诊断选项：${opt.label}`}
                onClick={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)))}
                className={`rounded-xl border px-3 py-2 text-left text-sm leading-6 ${answers[qi] === oi
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold"
                  : "border-[var(--border)] bg-[var(--bg)]"}`}>
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {localResult && (
        <p role="status" className="mt-4 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">
          诊断结果：<span className="font-display font-bold">{PROFILE_PLANS[localResult].label}</span>
          <span className="ml-2 text-sm text-[var(--dim)]">
            正在保存到服务端…若提示保存失败，答案已保留，点下方按钮重新提交即可。
          </span>
        </p>
      )}
      <button type="button" disabled={!answeredAll}
        aria-label="提交入学诊断，生成我的学习路径"
        onClick={() => {
          const finalAnswers = answers.map((a) => a ?? 0);
          const key = scoreDiagnosis(finalAnswers);
          setLocalResult(key);
          saveProfile(key, finalAnswers);
        }}
        className="mt-5 rounded-xl bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-40">
        {answeredAll ? (localResult ? "重新提交诊断" : "生成我的学习路径") : `还差 ${answers.filter((a) => a === null).length} 题`}
      </button>
    </div>
  );
}

export function LearningProvider({ value, children }: { value: LearningState; children: ReactNode }) {
  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}
