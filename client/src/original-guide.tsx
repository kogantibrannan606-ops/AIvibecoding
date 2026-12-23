import { useState, type ReactNode } from "react";
import type {
JsonValue, LibraryEntry, OrigSection, OrigStage,
} from "@space/server/content/types";
import { useOriginalState } from "./content-store";
import { eraNotesForText } from "./governance";
import { ORIG_QUIZZES } from "./learning-data";
import { CheckProgress, CheckRow, QuizList, scrollToAnchor } from "./learning";

// P3：加载失败显式报错并提供重试（断网恢复后点重试即可），不再无限等待。
function ContentGate({ label, error, retry }: { label: string; error: boolean; retry: () => void }) {
  if (error) {
    return (
      <div role="alert" className="mt-6 rounded-2xl border border-dashed border-[var(--coral)] p-6 text-center">
        <p className="text-sm font-semibold">{label}加载失败</p>
        <p className="mt-1 text-sm text-[var(--dim)]">可能是网络中断。检查网络后点重试，不必刷新整页。</p>
        <button type="button" onClick={retry} aria-label={`重试加载${label}`}
          className="mt-3 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
          重试加载
        </button>
      </div>
    );
  }
  return (
    <p role="status" className="mt-6 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--dim)]">
      正在加载{label}…
    </p>
  );
}

export { scrollToAnchor };

// P0 双口径合并：原文保留旧写法，时代注脚指向现行做法（唯一现行口径）
export function EraNotes({ text }: { text: string }) {
  const notes = eraNotesForText(text);
  if (notes.length === 0) return null;
  return (
    <div className="mt-5 rounded-xl border border-[var(--coral)] bg-[var(--surface)] p-4" aria-label="时代注脚">
      <p className="font-display font-bold">时代注脚（原文旧写法 → 现行做法）</p>
      <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
        原文保留不删；照做时以注脚的现行口径为准，不要把两套答案混用。
      </p>
      <ul className="mt-2 space-y-1.5 text-[15px] leading-7">
        {notes.map((n) => (
          <li key={n.old}><span className="font-mono2 text-[13px]">{n.old}</span>：{n.now}</li>
        ))}
      </ul>
    </div>
  );
}

function sectionEraText(sec: OrigSection): string {
  return `${sec.title} ${sec.summary} ${sec.content} ${(sec.codeExamples ?? []).map((c) => `${c.title} ${c.code}`).join(" ")}`;
}

// 《AI 编程全栈学习指南》原文阅读层：完整正文、代码、清单、测验、
// 方法论/生态/职业资料库、模拟器、导师与审查。补强条目在 App 中另行呈现。

function inline(text: string): ReactNode[] {
  // P1 治理：支持 [文字](https://…) 链接与裸 URL 自动链接（仅 http/https）
  const parts = text.split(
    /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s，。；、）)]+)/g,
  ).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`")) {
      return <code key={i} className="font-mono2 rounded bg-[var(--surface2)] px-1 py-0.5 text-[13px]">{p.slice(1, -1)}</code>;
    }
    const link = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (link) {
      return (
        <a key={i} href={link[2]} target="_blank" rel="noreferrer"
          className="font-medium text-[var(--accent)] underline underline-offset-2">
          {link[1]}
        </a>
      );
    }
    if (/^https?:\/\//.test(p)) {
      return (
        <a key={i} href={p} target="_blank" rel="noreferrer"
          className="break-all font-medium text-[var(--accent)] underline underline-offset-2">
          {p}
        </a>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

// 段落多行拼接：中文行间不加空格，英文/数字边界保留空格（不吞词）
function joinPara(lines: string[]): string {
  return lines.reduce((acc, line) => {
    if (!acc) return line;
    const needSpace = /[A-Za-z0-9]$/.test(acc) && /^[A-Za-z0-9]/.test(line);
    return acc + (needSpace ? " " : "") + line;
  }, "");
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) { buf.push(lines[i] ?? ""); i++; }
      i++;
      blocks.push(
        <div key={key++} className="mt-3">
          {lang && <p className="font-mono2 text-xs text-[var(--dim)]">{lang}</p>}
          <pre className="font-mono2 mt-1 overflow-x-auto whitespace-pre rounded-xl bg-[var(--surface2)] p-3 text-[13px] leading-relaxed">{buf.join("\n")}</pre>
        </div>,
      );
      continue;
    }
    if (line.trim().startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        const cells = (lines[i] ?? "").trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const head = rows[0] ?? [];
      blocks.push(
        <div key={key++} className="mt-3 overflow-x-auto rounded-xl border border-[var(--border)]">
          <table className="w-full min-w-[520px] text-left text-sm leading-6">
            <thead><tr className="bg-[var(--surface2)]">
              {head.map((c, j) => <th key={j} className="px-3 py-2 font-semibold">{inline(c)}</th>)}
            </tr></thead>
            <tbody>
              {rows.slice(1).map((r, j) => (
                <tr key={j} className="border-t border-[var(--border)]">
                  {r.map((c, k) => <td key={k} className="px-3 py-2 align-top">{inline(c)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    const h = line.match(/^(#{2,5})\s+(.*)$/);
    if (h) {
      const level = (h[1] ?? "").length;
      blocks.push(level <= 3
        ? <h5 key={key++} className="font-display mt-5 text-lg font-bold">{inline(h[2] ?? "")}</h5>
        : <h6 key={key++} className="mt-4 font-bold">{inline(h[2] ?? "")}</h6>);
      i++;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={key++} className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-7">
          {items.map((it, j) => <li key={j}>{inline(it)}</li>)}
        </ul>,
      );
      continue;
    }
    if (/^\s*\d+[.、)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.、)]\s+/.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(/^\s*\d+[.、)]\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={key++} className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-7">
          {items.map((it, j) => <li key={j}>{inline(it)}</li>)}
        </ol>,
      );
      continue;
    }
    if (line.trim() === "") { i++; continue; }
    const para: string[] = [line.trim()];
    i++;
    while (i < lines.length) {
      const l = lines[i] ?? "";
      if (l.trim() === "" || l.trim().startsWith("```") || l.trim().startsWith("|")
        || /^#{2,5}\s+/.test(l) || /^\s*[-*]\s+/.test(l) || /^\s*\d+[.、)]\s+/.test(l)) break;
      para.push(l.trim());
      i++;
    }
    blocks.push(<p key={key++} className="mt-2 max-w-4xl text-[15px] leading-7">{inline(joinPara(para))}</p>);
  }
  return <div>{blocks}</div>;
}

export function CopyCode({ title, language, code, explanation }: {
  title: string; language: string; code: string; explanation?: string;
}) {
  const [copied, setCopied] = useState("");
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied("代码已复制"); }
    catch { setCopied("复制失败，请长按文本手动复制"); }
  };
  return (
    <div className="mt-4">
      <p className="text-sm font-semibold">{title} <span className="font-mono2 text-xs text-[var(--dim)]">{language}</span></p>
      <pre className="font-mono2 mt-1.5 overflow-x-auto whitespace-pre rounded-xl bg-[var(--surface2)] p-4 text-[13px] leading-relaxed">{code}</pre>
      {explanation && <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{explanation}</p>}
      <button type="button" onClick={copy} aria-label={`复制代码示例：${title}`}
        className="mt-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">复制代码</button>
      {copied && <span role="status" className="ml-2 text-sm text-[var(--dim)]">{copied}</span>}
    </div>
  );
}

const CATEGORY_LABEL: Record<string, string> = {
  core: "核心", security: "安全", architecture: "架构", ai: "AI",
};

// 单个原文小节（供阶段 3/8/9 融合叙事织入对应小节，内容与原文一致）
export function OriginalSectionView({ stageNo, sec }: { stageNo: number; sec: OrigSection }) {
  const [open, setOpen] = useState(true);
  return (
    <section id={`orig-sec-${sec.id}`} aria-label={`原文小节 ${sec.id} ${sec.title}`}
      className="mt-5 scroll-mt-44 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 lg:p-5">
      <details open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
        <summary className="cursor-pointer">
          <span className="font-mono2 text-xs text-[var(--accent)]">原文小节 {sec.id} · 阶段 {stageNo}（织入本节）</span>
          <span className="font-display mt-1 block text-lg font-bold">{sec.title}</span>
          <span className="mt-1 block text-[15px] leading-7 text-[var(--dim)]">{sec.summary}</span>
        </summary>
        <div className="mt-3 border-t border-[var(--border)] pt-2">
          {sec.metaphor && (
            <p className="mt-2 rounded-xl bg-[var(--surface2)] p-3 text-[15px] leading-7">生活比喻：{sec.metaphor}</p>
          )}
          <Markdown text={sec.content} />
          {(sec.codeExamples ?? []).map((c) => (
            <CopyCode key={c.title} title={c.title} language={c.language} code={c.code} explanation={c.explanation} />
          ))}
          <EraNotes text={sectionEraText(sec)} />
          {sec.keyTakeaways.length > 0 && (
            <div className="mt-5 rounded-xl bg-[var(--accent-soft)] p-4">
              <p className="font-display font-bold">本小节要点</p>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[15px] leading-7">
                {sec.keyTakeaways.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          )}
        </div>
      </details>
    </section>
  );
}

// 按 id 取原文小节（融合阶段织入用，避免 App 静态引入原文大包）
export function OriginalSectionById({ stageNo, secId }: { stageNo: number; secId: string }) {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  if (!bundle) return <ContentGate label={`原文小节 ${secId}`} error={bundleError} retry={retryBundle} />;
  const sec = bundle.stages[stageNo]?.sections.find((x) => x.id === secId);
  if (!sec) return null;
  return <OriginalSectionView stageNo={stageNo} sec={sec} />;
}

// 原文打卡清单 + 重做测验（阶段 3/8/9 融合版验收区复用；清单持久化，测验选项已重做）
export function OriginalChecklistQuiz({ stageNo }: { stageNo: number }) {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  if (!bundle) return <ContentGate label={"原文清单与测验"} error={bundleError} retry={retryBundle} />;
  const stage: OrigStage | undefined = bundle.stages[stageNo];
  if (!stage) return null;
  const checkIds = stage.checklists.map((c) => `orig-check-${c.id}`);
  const quizzes = ORIG_QUIZZES.filter((q) => q.stageNo === stage.id);
  return (
    <div>
      <section id={`orig-check-${stage.id}`} aria-label={`阶段 ${stage.id} 原文技能打卡清单`}
        className="mt-8 scroll-mt-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
        <h4 className="font-display text-xl font-bold">阶段 {stage.id} 技能打卡清单（原文 {stage.checklists.length} 条）</h4>
        <div className="mt-3 space-y-1.5">
          {stage.checklists.map((c) => (
            <CheckRow key={c.id} checkId={`orig-check-${c.id}`} stageNo={stage.id}
              title={c.title} desc={c.description}
              badge={CATEGORY_LABEL[c.category] ?? c.category} />
          ))}
        </div>
        <CheckProgress ids={checkIds} label="已打卡" />
      </section>
      <section id={`orig-quiz-${stage.id}`} aria-label={`阶段 ${stage.id} 原文测验`}
        className="mt-8 scroll-mt-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
        <QuizList quizzes={quizzes}
          title={`阶段 ${stage.id} 测验（原文 ${stage.quizzes.length} 题，选项已重做）`} />
      </section>
    </div>
  );
}

export function OriginalStageFull({ stageNo }: { stageNo: number }) {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  const stage: OrigStage | undefined = bundle?.stages[stageNo];
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  if (!bundle) return <ContentGate label={`阶段 ${stageNo} 原文全文`} error={bundleError} retry={retryBundle} />;
  if (!stage) return null;
  const codeCount = stage.sections.reduce((a, s) => a + (s.codeExamples?.length ?? 0), 0);
  const bodyChars = stage.sections.reduce((a, s) => a + s.content.length, 0);
  const setAll = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const s of stage.sections) next[s.id] = open;
    setOpenMap(next);
  };
  return (
    <div>
      <section aria-label={`阶段 ${stage.id} 原文导读`} className="mt-8 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-7">
        <p className="font-mono2 text-xs text-[var(--dim)]">《AI 编程全栈学习指南》原文 · {stage.subtitle}</p>
        <h4 className="font-display mt-1 text-xl font-bold lg:text-2xl">{stage.title}</h4>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <p className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm leading-6">
            <span className="font-semibold">比喻 · {stage.metaphorTitle}：</span>{stage.metaphorDesc}
          </p>
          <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6">
            <span className="font-semibold">阶段概览：</span>{stage.overview}
            {stage.summary ? <> {stage.summary}</> : null}
          </p>
          <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6">
            <span className="font-semibold">项目目标（{stage.recommendedDuration}）：</span>{stage.projectTarget}
            <span className="block text-sm text-[var(--dim)]">时长口径：原文为原书估算；本站全阶段统一按每周 8–12 小时校准，以阶段清单验收为准。</span>
          </p>
        </div>
        <p className="mt-3 text-sm text-[var(--dim)]" role="status">
          本阶段原文：{stage.sections.length} 小节 · 正文约 {bodyChars.toLocaleString()} 字 · {codeCount} 个代码示例 ·
          {stage.checklists.length} 条打卡清单 · {stage.quizzes.length} 道测验。连续往下读即可，小节可折叠。
        </p>
        <nav aria-label={`阶段 ${stage.id} 小节目录`} className="mt-3">
          <p className="text-sm font-semibold">本阶段小节目录</p>
          <ol className="mt-2 grid gap-1.5 md:grid-cols-2">
            {stage.sections.map((sec) => (
              <li key={sec.id}>
                <button type="button" onClick={() => { setOpenMap((p) => ({ ...p, [sec.id]: true })); scrollToAnchor(`orig-sec-${sec.id}`); }}
                  aria-label={`跳到小节 ${sec.id} ${sec.title}`}
                  className="w-full rounded-xl border border-[var(--border)] p-2.5 text-left text-sm hover:border-[var(--accent)]">
                  <span className="font-mono2 mr-2 text-xs text-[var(--accent)]">{sec.id}</span>
                  <span className="font-semibold">{sec.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{sec.summary}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setAll(true)} aria-label="展开本阶段全部小节"
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">展开全部小节</button>
            <button type="button" onClick={() => setAll(false)} aria-label="收起本阶段全部小节"
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">收起全部小节</button>
            <button type="button" onClick={() => scrollToAnchor(`orig-check-${stage.id}`)} aria-label="跳到本阶段打卡清单"
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">打卡清单 ↓</button>
            <button type="button" onClick={() => scrollToAnchor(`orig-quiz-${stage.id}`)} aria-label="跳到本阶段测验"
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">阶段测验 ↓</button>
          </div>
        </nav>
      </section>

      {stage.sections.map((sec) => (
        <section key={sec.id} id={`orig-sec-${sec.id}`} aria-label={`小节 ${sec.id} ${sec.title}`}
          className="mt-6 scroll-mt-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
          <details open={openMap[sec.id] ?? true}
            onToggle={(e) => setOpenMap((p) => ({ ...p, [sec.id]: (e.target as HTMLDetailsElement).open }))}>
            <summary className="cursor-pointer">
              <span className="font-mono2 text-xs text-[var(--accent)]">小节 {sec.id} · 阶段 {stage.id}</span>
              <span className="font-display mt-1 block text-xl font-bold lg:text-2xl">{sec.title}</span>
              <span className="mt-1 block text-[15px] leading-7 text-[var(--dim)]">{sec.summary}</span>
            </summary>
            <div className="mt-3 border-t border-[var(--border)] pt-2">
              {sec.metaphor && (
                <p className="mt-2 rounded-xl bg-[var(--surface2)] p-3 text-[15px] leading-7">生活比喻：{sec.metaphor}</p>
              )}
              <Markdown text={sec.content} />
              {(sec.codeExamples ?? []).map((c) => (
                <CopyCode key={c.title} title={c.title} language={c.language} code={c.code} explanation={c.explanation} />
              ))}
              <EraNotes text={sectionEraText(sec)} />
              {sec.keyTakeaways.length > 0 && (
                <div className="mt-5 rounded-xl bg-[var(--accent-soft)] p-4">
                  <p className="font-display font-bold">本小节要点</p>
                  <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[15px] leading-7">
                    {sec.keyTakeaways.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </details>
        </section>
      ))}

      <OriginalChecklistQuiz stageNo={stage.id} />
    </div>
  );
}

// ---------- 资料库通用渲染（方法论 / 生态 / 职业矩阵原文条目） ----------
const FIELD_LABEL: Record<string, string> = {
  id: "编号", name: "名称", title: "标题", desc: "说明", description: "说明", detail: "详情",
  icon: "图标", accent: "标记色", color: "标记色", gradient: "标记色", level: "层级", enName: "英文名",
  coreQuestion: "核心问题", aiRole: "AI 角色", bestFor: "最适合", goodAt: "擅长", notGoodAt: "不擅长",
  keyInsight: "关键洞察", suitFor: "适用", specFocus: "规格关注", harnessFocus: "护栏关注", aiRisk: "AI 风险",
  layer: "层", question: "回答的问题", carrier: "载体", updateFreq: "更新频率",
  priority: "优先级", tagline: "定位", mustHave: "必须写", mustNot: "不要写", tip: "提示",
  line: "结构", item: "对比项", agentsMd: "AGENTS.md", skill: "Skill",
  purpose: "用途", keyRules: "关键规则", tool: "工具", ruleFile: "规则文件", skillPath: "Skill 路径",
  code: "模式代号", when: "何时用", rules: "规则", situation: "情况", entry: "入口模式",
  op: "操作", autoOk: "可自动", needHuman: "需人工", check: "检查项", level2: "级别",
  type: "类型", combo: "组合", focus: "关注点", problem: "问题", sink: "沉淀到",
  scenario: "场景", content: "内容", docs: "文档", skills: "Skills", steps: "步骤",
  actor: "角色", action: "动作", category: "分类", categoryName: "分类名", subtitle: "副题",
  mechanism: "机制", diagramSteps: "流程", bestPractices: "最佳实践", stage: "阶段",
  scenarios: "场景", promptExample: "提示词示例", outputEffect: "产出效果",
  examples: "代表工具", features: "特性", prosAndCons: "优劣", pros: "优点", cons: "缺点",
  keyResponsibilities: "核心职责", techStack: "技术栈", aiWorkflows: "AI 工作流",
  items: "条目", useCases: "适用场景", aiSuitability: "AI 适配度",
  label: "环节", role: "岗位", goal: "目标", typicalRoles: "典型岗位", writesCode: "写代码",
  oneLiner: "一句话", coreTasks: "核心任务", outputs: "产出", notResponsible: "不负责",
  languages: "语言", frameworks: "框架", typicalWork: "典型工作", group: "分组",
  mnemonic: "口诀", columns: "对比对象", rows: "对比行", values: "取值",
  work: "工作内容", duty: "职责", output: "产出", tier: "层级", domains: "领域",
  positioning: "定位", strengths: "优势", caveats: "注意", domain: "领域",
  language: "语言", bestScenes: "最佳场景", keyDiff: "关键区别",
  essence: "本质", lines: "口诀", reason: "理由", framework: "框架",
};
const HIDE_FIELDS = new Set(["icon", "accent", "color", "gradient"]);
const TITLE_FIELDS = ["name", "title", "label", "role", "type", "categoryName", "domain", "tier", "situation", "problem", "op", "check", "item", "tool", "goal", "layer", "stage", "actor"];

function isRecord(v: JsonValue): v is { [k: string]: JsonValue } {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function LibraryValue({ value, depth = 0 }: { value: JsonValue; depth?: number }) {
  if (typeof value === "string") {
    if (value.includes("\n") || value.length > 220) {
      return <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-[var(--surface2)] p-3 text-[14px] leading-7">{value}</pre>;
    }
    return <p className="mt-1 max-w-4xl text-[15px] leading-7">{value}</p>;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return <p className="mt-1 text-[15px] leading-7">{String(value)}</p>;
  }
  if (value === null) return null;
  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    if (value.every((v) => typeof v === "string")) {
      const strs = value as string[];
      if (strs.some((s) => s.includes("├") || s.includes("└") || s.includes("│"))) {
        return <pre className="font-mono2 mt-2 overflow-x-auto whitespace-pre rounded-xl bg-[var(--surface2)] p-3 text-[13px] leading-relaxed">{strs.join("\n")}</pre>;
      }
      return (
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-7">
          {strs.map((s, i) => <li key={i}>{s}</li>)}
        </ul>
      );
    }
    return (
      <div className={`mt-3 grid gap-3 ${depth === 0 ? "md:grid-cols-2" : ""}`}>
        {value.map((v, i) => (
          <div key={i} className="rounded-xl border border-[var(--border)] p-3.5">
            <LibraryValue value={v} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }
  // 对象：对比表特判
  const cols = value["columns"];
  const rows = value["rows"];
  const titleField = TITLE_FIELDS.find((f) => typeof value[f] === "string");
  return (
    <div>
      {titleField && (
        <p className="font-display font-bold">
          {String(value[titleField])}
          {typeof value["enName"] === "string" && <span className="ml-2 text-sm font-normal text-[var(--dim)]">{String(value["enName"])}</span>}
          {typeof value["level"] === "string" && <span className="ml-2 text-sm font-normal text-[var(--dim)]">{String(value["level"])}</span>}
          {typeof value["code"] === "string" && <span className="font-mono2 ml-2 text-xs text-[var(--dim)]">模式 {String(value["code"])}</span>}
        </p>
      )}
      <dl className="mt-1.5 space-y-2">
        {Object.entries(value)
          .filter(([k]) => k !== titleField && k !== "enName" && k !== "level" && k !== "code" && !HIDE_FIELDS.has(k))
          .filter(([k]) => !(Array.isArray(cols) && Array.isArray(rows) && (k === "columns" || k === "rows")))
          .map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm font-semibold">{FIELD_LABEL[k] ?? k}</dt>
              <dd><LibraryValue value={v} depth={depth + 1} /></dd>
            </div>
          ))}
      </dl>
      {Array.isArray(cols) && Array.isArray(rows) && (
        <div className="mt-2 overflow-x-auto rounded-xl border border-[var(--border)]">
          <table className="w-full min-w-[480px] text-left text-sm leading-6">
            <thead><tr className="bg-[var(--surface2)]">
              <th className="px-3 py-2 font-semibold">维度</th>
              {cols.map((c, j) => <th key={j} className="px-3 py-2 font-semibold">{String(c)}</th>)}
            </tr></thead>
            <tbody>
              {rows.filter(isRecord).map((r, j) => (
                <tr key={j} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2 font-semibold">{String(r["label"] ?? "")}</td>
                  {(Array.isArray(r["values"]) ? r["values"] : []).map((c, k) => (
                    <td key={k} className="px-3 py-2 align-top">{String(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function LibrarySections({ entries, heading }: { entries: LibraryEntry[]; heading: string }) {
  return (
    <div>
      <nav aria-label={`${heading}目录`} className="mt-4 flex flex-wrap gap-1.5">
        {entries.map((e) => (
          <button key={e.key} type="button" onClick={() => scrollToAnchor(`lib-${e.key}`)}
            aria-label={`跳到：${e.title}`}
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] hover:border-[var(--accent)]">
            {e.title}
          </button>
        ))}
      </nav>
      {entries.map((e) => (
        <section key={e.key} id={`lib-${e.key}`} aria-label={e.title}
          className="mt-6 scroll-mt-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-7">
          <h4 className="font-display text-xl font-bold">{e.title}</h4>
          <LibraryValue value={e.value} />
        </section>
      ))}
    </div>
  );
}

// 按类别取资料库（App 懒加载本模块时无需静态引入原文数据）
export function LibraryByKind({ kind, heading }: {
  kind: "ai-coding" | "career" | "ecosystem"; heading: string;
}) {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  if (!bundle) return <ContentGate label={heading} error={bundleError} retry={retryBundle} />;
  const entries = kind === "ai-coding" ? bundle.aiCoding
    : kind === "career" ? bundle.career : bundle.ecosystem;
  return <LibrarySections entries={entries} heading={heading} />;
}

// ---------- 贯穿工作流 / 模拟器 / 导师与审查 / 蓝图原文 ----------
export function WorkflowOriginal() {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  if (!bundle) return <ContentGate label={"AI 工作流原文"} error={bundleError} retry={retryBundle} />;
  const w = bundle.workflow;
  return (
    <section aria-label="AI 辅助编程工具的正确工作流" className="mt-6 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-7">
      <h4 className="font-display text-xl font-bold">{w.title}</h4>
      <p className="mt-1 text-[15px] leading-7 text-[var(--dim)]">{w.summary}</p>
      {w.philosophy.map((p) => <p key={p} className="mt-2 max-w-4xl text-[15px] leading-7">{p}</p>)}
      <p className="mt-4 font-semibold">提交前五项检查</p>
      <ul className="mt-2 space-y-1.5">
        {w.checklists.map((c) => (
          <li key={c.title} className="rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] leading-7">
            <span className="font-semibold">☐ {c.title}：</span>{c.desc}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SimulatorsOriginal() {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  const [openId, setOpenId] = useState<string>("");
  if (!bundle) return <ContentGate label={"互动模拟器"} error={bundleError} retry={retryBundle} />;
  const SIMULATORS = bundle.simulators;
  return (
    <div className="mt-4 space-y-3">
      {SIMULATORS.map((sim) => {
        const open = (openId || SIMULATORS[0]?.id) === sim.id;
        return (
          <article key={sim.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
            <button type="button" aria-expanded={open}
              aria-label={`${open ? "收起" : "展开"}${sim.title}`}
              onClick={() => setOpenId(open ? "" : sim.id)}
              className="w-full text-left">
              <span className="font-mono2 text-xs text-[var(--accent)]">{sim.stage}</span>
              <span className="font-display mt-1 block text-lg font-bold">{sim.title} {open ? "▾" : "▸"}</span>
              <span className="mt-1 block text-[15px] leading-7 text-[var(--dim)]">{sim.intro}</span>
            </button>
            {open && sim.scenarios.map((sc) => (
              <div key={sc.title} className="mt-5 border-t border-[var(--border)] pt-4">
                <h5 className="font-display font-bold">{sc.title}</h5>
                <p className="mt-1 text-[15px] leading-7">任务：{sc.prompt}</p>
                <div className="mt-3 grid gap-3 lg:grid-cols-3">
                  <div className="rounded-xl bg-[var(--accent-soft)] p-3">
                    <p className="text-sm font-semibold">规格与护栏</p>
                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm leading-6">
                      {sc.spec.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-[var(--coral)] p-3">
                    <p className="text-sm font-semibold text-[var(--coral)]">无护栏会发生什么</p>
                    <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm leading-6">
                      {sc.vibe.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>
                  <div className="rounded-xl bg-[var(--surface2)] p-3">
                    <p className="text-sm font-semibold">受控执行步骤</p>
                    <ol className="mt-1.5 list-decimal space-y-1.5 pl-5 text-sm leading-6">
                      {sc.steps.map((s) => <li key={s}>{s}</li>)}
                    </ol>
                  </div>
                </div>
              </div>
            ))}
          </article>
        );
      })}
    </div>
  );
}

export function TutorReviewerOriginal() {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  const [picked, setPicked] = useState(0);
  if (!bundle) return <ContentGate label={"导师与审查原文"} error={bundleError} retry={retryBundle} />;
  const REVIEWER_PRESETS = bundle.reviewer;
  const BLUEPRINT_ORIGINAL = bundle.blueprint;
  const preset = REVIEWER_PRESETS[picked] ?? REVIEWER_PRESETS[0];
  return (
    <div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {BLUEPRINT_ORIGINAL.tutorModes.map((m) => (
          <div key={m.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-display font-bold">AI 导师 · {m.label}</p>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{m.desc}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm font-semibold">导师快捷提问（复制到你的 AI 工具里问）</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {BLUEPRINT_ORIGINAL.tutorPrompts.map((q) => (
          <span key={q} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px]">{q}</span>
        ))}
      </div>
      <section aria-label="代码审查反例与范式" className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <h4 className="font-display text-lg font-bold">代码审查练习：5 段预置代码（4 反例 + 1 安全范式）</h4>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          先自己找出问题，再对照类别。反例故意保留漏洞语义用于训练识别，范式片段仅作教学参考、不代表可直接上生产。
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="选择审查代码">
          {REVIEWER_PRESETS.map((p, i) => (
            <button key={p.title} type="button" aria-pressed={picked === i}
              aria-label={`载入审查代码：${p.title}`}
              onClick={() => setPicked(i)}
              className={`rounded-full px-3 py-1.5 text-[13px] ${picked === i ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]" : "border border-[var(--border)]"}`}>
              {p.title}
            </button>
          ))}
        </div>
        {preset && (
          <div className="mt-3">
            <p className="text-sm">
              <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${preset.kind === "vulnerable" ? "bg-[var(--coral)] text-[var(--on-coral)]" : "bg-[var(--accent)] text-[var(--on-accent)]"}`}>
                {preset.kind === "vulnerable" ? "反例" : "安全范式"}
              </span>
              <span className="ml-2 font-semibold">{preset.bugCategory}</span>
            </p>
            <CopyCode title={preset.title} language={preset.language} code={preset.code} />
          </div>
        )}
      </section>
    </div>
  );
}

export function BlueprintOriginal({ goStage }: { goStage: (no: number) => void }) {
  const { data: bundle, error: bundleError, retry: retryBundle } = useOriginalState();
  if (!bundle) return <ContentGate label={"智能图书馆解构与 10 阶自测"} error={bundleError} retry={retryBundle} />;
  const b = bundle.blueprint;
  return (
    <div>
      <section aria-label="AI 智能图书馆系统解构" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <h3 className="font-display text-xl font-bold lg:text-2xl">{b.headline}</h3>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{b.intro}</p>
        <h4 className="font-display mt-5 text-lg font-bold">AI 智能图书馆 — 可靠应用系统解构</h4>
        <p className="mt-1 text-sm text-[var(--dim)]">把可靠的 AI 系统比作智能图书馆，直观理解各模块分工与防护；点卡片进对应阶段。</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {b.library.map((c, i) => {
            const stageNo = [3, 5, 8, 8, 7, 9][i] ?? 0;
            return (
              <button key={c.title} type="button" onClick={() => goStage(stageNo)}
                aria-label={`${c.title}，进入阶段 ${stageNo}`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-left hover:border-[var(--accent)]">
                <span className="font-display block font-bold">{c.title}</span>
                <span className="mt-1 block text-sm leading-6 text-[var(--dim)]">{c.desc}</span>
                <span className="font-mono2 mt-2 block text-xs text-[var(--accent)]">{c.stages} →</span>
              </button>
            );
          })}
        </div>
      </section>
      <section aria-label="AI 原生开发者 10 阶能力自测" className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
        <h3 className="font-display text-xl font-bold lg:text-2xl">AI 原生开发者 10 阶能力演进自测诊断</h3>
        <p className="mt-1 text-[15px] leading-7 text-[var(--dim)]">从命令行基础到受控 Agent 平台的能力阶梯，逐项自查自己在哪一阶。</p>
        <ol className="mt-3 grid gap-2 md:grid-cols-2">
          {b.levels.map((l) => (
            <li key={l.level} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <span className="font-mono2 font-bold text-[var(--accent)]">{l.level}</span>
              <span className="ml-2 font-semibold">{l.title}</span>
              <span className="mt-0.5 block text-sm leading-6 text-[var(--dim)]">{l.desc}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
