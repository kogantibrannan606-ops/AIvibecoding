// 全栈总页（2026-12-23）：顶层框架按用户结构图——
// 一个完整的互联网产品 → 五问 → AIvibecoding 知识体系 → 五大模块。
// 示例产品「智答云 · AI 知识库客服 SaaS」为知识的应用载体；
// 本页把知识体系组织成完整产品开发过程的可视化表达。图形 CSS 实现，全部可点选。
import { useEffect, useMemo, useState } from "react";
import { CheckProgress, CheckRow, useLearning } from "./learning";
import {
  FS_CHAINS, FS_DEPLOY, FS_ENVS, FS_LAYERS, FS_MATRIX, FS_MATRIX_COLS,
  FS_METHOD_CARDS, FS_MODULES, FS_OPERATE, FS_ORIGIN, FS_PHASES, FS_PRODUCT,
  FS_QUESTIONS, FS_RELEASE, FS_SELF_CHECKS, FS_TABLES, FS_TABLE_GROUPS,
  type FsLink, type FsPhase, type FsQuestion,
} from "./fullstack-data";

function LinkChips({ links, label }: { links: FsLink[]; label: string }) {
  const { navigateHash } = useLearning();
  return (
    <span className="flex flex-wrap gap-1.5" aria-label={label}>
      {links.map((l) => (
        <button key={l.hash + l.label} type="button" onClick={() => navigateHash(l.hash)}
          aria-label={`跳转到${l.label}`}
          className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-[13px] font-semibold hover:opacity-80">
          {l.label} →
        </button>
      ))}
    </span>
  );
}

function Field({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-mono2 text-xs font-semibold text-[var(--dim)]">{name}</p>
      <div className="mt-0.5 text-sm leading-6">{children}</div>
    </div>
  );
}

function QuestionHead({ q, active }: { q: FsQuestion; active: boolean }) {
  return (
    <div className={`rounded-2xl border p-5 lg:p-6 ${active ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
      <p className="font-mono2 text-xs text-[var(--dim)]">第{q.no}问 · {q.content}</p>
      <h3 className="font-display mt-1 text-2xl font-bold lg:text-3xl">{q.q}</h3>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">知识支撑：{q.support}</span>
        <LinkChips links={q.supportLinks} label={`${q.q}的知识支撑入口`} />
      </p>
    </div>
  );
}

// 通用阶段探索器：一排可点选卡片 + 详情面板（Q1/Q3/Q5 共用）
function PhaseExplorer({ phases, label }: { phases: FsPhase[]; label: string }) {
  const [selId, setSelId] = useState(phases[0]?.id ?? "");
  const sel = phases.find((p) => p.id === selId) ?? phases[0];
  if (!sel) return null;
  return (
    <div className="mt-4">
      <ol className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5" aria-label={label}>
        {phases.map((p, i) => (
          <li key={p.id}>
            <button type="button" aria-pressed={p.id === sel.id}
              aria-label={`${label}：${p.name}`}
              onClick={() => setSelId(p.id)}
              className={`block h-full w-full rounded-xl border p-3 text-left ${p.id === sel.id
                ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--on-accent)]"
                : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"}`}>
              <span className="font-mono2 block text-xs opacity-80">{String(i + 1).padStart(2, "0")}</span>
              <span className="mt-0.5 block text-sm font-semibold leading-snug">{p.name}</span>
            </button>
          </li>
        ))}
      </ol>
      <article aria-label={`${sel.name}详情`} className="mt-3 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5">
        <h4 className="font-display text-lg font-bold">{sel.name}</h4>
        <p className="mt-1 text-[15px] leading-7">{sel.goal}</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <Field name="关键动作（智答云怎么做）">
            <ul className="list-disc space-y-1 pl-5">{sel.actions.map((a) => <li key={a}>{a}</li>)}</ul>
          </Field>
          <div className="space-y-3">
            <Field name="产出物">
              <ul className="list-disc space-y-1 pl-5">{sel.outputs.map((o) => <li key={o}>{o}</li>)}</ul>
            </Field>
            <Field name="常用工具">{sel.tools}</Field>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">知识来源：</span>
          <LinkChips links={sel.links} label={`${sel.name}的知识来源`} />
        </div>
      </article>
    </div>
  );
}

export function FullstackView({ anchor }: { anchor: string | null }) {
  const { navigateHash } = useLearning();
  const [activeQ, setActiveQ] = useState<string>(
    FS_QUESTIONS.find((q) => q.anchor === anchor)?.id ?? "q2");
  const [nodeId, setNodeId] = useState("auth-tenant");
  const [chainId, setChainId] = useState(FS_CHAINS[0]?.id ?? "ask");
  const [stepIdx, setStepIdx] = useState(0);
  const [tableId, setTableId] = useState("tenant_members");
  const [deployId, setDeployId] = useState("ci");

  useEffect(() => {
    const q = FS_QUESTIONS.find((x) => x.anchor === anchor);
    if (q) setActiveQ(q.id);
  }, [anchor]);

  const goQuestion = (q: FsQuestion) => {
    setActiveQ(q.id);
    navigateHash(`#/fullstack/${q.anchor}`);
    window.setTimeout(() => {
      document.getElementById(q.anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const selLayer = FS_LAYERS.find((l) => l.nodes.some((n) => n.id === nodeId)) ?? FS_LAYERS[0];
  const selNode = selLayer?.nodes.find((n) => n.id === nodeId) ?? selLayer?.nodes[0];
  const chain = FS_CHAINS.find((c) => c.id === chainId) ?? FS_CHAINS[0];
  const step = chain?.steps[Math.min(stepIdx, (chain?.steps.length ?? 1) - 1)];
  const selTable = FS_TABLES.find((t) => t.id === tableId) ?? FS_TABLES[0];
  const selDeploy = FS_DEPLOY.find((d) => d.id === deployId) ?? FS_DEPLOY[0];
  const developPhases = useMemo(
    () => FS_PHASES.filter((p) => ["prd-ux", "arch-data", "frontend-dev", "backend-dev", "ai-dev", "test-eval"].includes(p.id)),
    []);
  const q = (id: string) => FS_QUESTIONS.find((x) => x.id === id) as FsQuestion;

  return (
    <div>
      {/* ===== 页首：结构图复刻（CSS 图形，可交互） ===== */}
      <section aria-label="全栈总页顶层框架：一个完整的互联网产品、五问与 AIvibecoding 知识体系"
        className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-8">
        <p className="font-mono2 text-xs text-[var(--dim)]">全栈总页 · 以一个完整产品看懂全栈</p>
        <h2 className="font-display mt-2 max-w-4xl text-3xl font-bold leading-snug lg:text-4xl">
          一个完整的互联网产品，五问拆开，知识体系兜底。
        </h2>
        <p className="mt-3 max-w-4xl text-[15px] leading-7 text-[var(--dim)] lg:text-base lg:leading-8">
          AIvibecoding 是知识来源和知识体系；一个完整互联网产品是知识的应用载体；
          全栈总页是把知识体系组织成完整产品开发过程的可视化表达。
          示例产品「{FS_PRODUCT.name}」：{FS_PRODUCT.oneLiner}{FS_PRODUCT.why}
        </p>

        {/* 顶：完整产品 */}
        <div className="mt-6 flex justify-center">
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--accent)] px-5 py-4 text-center text-[var(--on-accent)]">
            <p className="font-display text-xl font-bold lg:text-2xl">一个完整的互联网产品</p>
            <p className="mt-1 text-sm font-medium">示例：{FS_PRODUCT.name}（虚构演练，结构真实）</p>
            <p className="mt-2 flex flex-wrap items-center justify-center gap-1 text-[13px]" aria-label="核心用户旅程">
              {FS_PRODUCT.journey.map((j, i) => (
                <span key={j} className="flex items-center gap-1">
                  <span className="rounded-full bg-[var(--surface)] px-2.5 py-1 font-semibold text-[var(--text)]">{j}</span>
                  {i < FS_PRODUCT.journey.length - 1 && <span aria-hidden="true">→</span>}
                </span>
              ))}
            </p>
          </div>
        </div>
        <div aria-hidden="true" className="mx-auto grid max-w-5xl grid-cols-1 text-center text-lg text-[var(--dim)] lg:grid-cols-5">
          <span>↓</span><span className="hidden lg:block">↓</span><span className="hidden lg:block">↓</span>
          <span className="hidden lg:block">↓</span><span className="hidden lg:block">↓</span>
        </div>

        {/* 中：五问 */}
        <ol className="mx-auto grid max-w-6xl grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5" aria-label="五问：点选跳到对应章节">
          {FS_QUESTIONS.map((x) => (
            <li key={x.id}>
              <button type="button" aria-pressed={activeQ === x.id}
                aria-label={`第${x.no}问 ${x.q}：${x.content}，跳到对应章节`}
                onClick={() => goQuestion(x)}
                className={`block h-full w-full rounded-2xl border-2 p-4 text-center ${activeQ === x.id
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]"}`}>
                <span className="font-mono2 text-xs text-[var(--dim)]">第{x.no}问</span>
                <span className="font-display mt-1 block text-lg font-bold leading-snug">{x.q}</span>
                <span aria-hidden="true" className="my-1 block text-[var(--dim)]">↓</span>
                <span className="block text-sm font-semibold leading-6">{x.content}</span>
              </button>
            </li>
          ))}
        </ol>
        <div aria-hidden="true" className="mx-auto grid max-w-5xl grid-cols-1 text-center text-lg text-[var(--dim)] lg:grid-cols-5">
          <span className="hidden lg:block">↘</span><span className="hidden lg:block">↘</span><span>↓</span>
          <span className="hidden lg:block">↙</span><span className="hidden lg:block">↙</span>
        </div>

        {/* 汇聚：知识体系 */}
        <div className="flex justify-center">
          <div className="w-full max-w-2xl rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] px-5 py-4 text-center">
            <p className="font-display text-xl font-bold lg:text-2xl">AIvibecoding 知识体系</p>
            <p className="mt-1 text-sm leading-6">五问的每个答案，都在本应用的知识体系里有出处——下面五大模块即是展开。</p>
          </div>
        </div>
        <div aria-hidden="true" className="mx-auto grid max-w-5xl grid-cols-1 text-center text-lg text-[var(--dim)] lg:grid-cols-5">
          <span>↓</span><span className="hidden lg:block">↓</span><span className="hidden lg:block">↓</span>
          <span className="hidden lg:block">↓</span><span className="hidden lg:block">↓</span>
        </div>

        {/* 底：五大模块 */}
        <ol className="mx-auto grid max-w-6xl grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5" aria-label="五大知识模块">
          {FS_MODULES.map((m) => (
            <li key={m.name}>
              <button type="button" onClick={() => navigateHash(m.hash)}
                aria-label={`进入知识模块：${m.name}，${m.desc}`}
                className="block h-full w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-center hover:border-[var(--accent)]">
                <span className="font-display block font-bold">{m.name} →</span>
                <span className="mt-1 block text-[13px] leading-5 text-[var(--dim)]">{m.desc}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-center text-sm text-[var(--dim)]">
          读法：先看五问全景，再逐问下钻——每问都有智答云的具体形态、图形与可点选节点，并回链知识出处。
        </p>
      </section>

      {/* ===== 一、产品从哪里来 ===== */}
      <section id={q("q1").anchor} aria-label="第一问：产品从哪里来"
        className="mt-10 scroll-mt-32 lg:scroll-mt-40">
        <QuestionHead q={q("q1")} active={activeQ === "q1"} />
        <p className="mt-3 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          智答云的目标用户是 20–500 人、文档多而散的企业：管理员为「少答重复问题、答案可信」付费，
          员工与访客为「3 秒得到带出处答案」使用。先验证这件事，再谈技术——点选每一步看智答云怎么做。
        </p>
        <PhaseExplorer phases={FS_ORIGIN} label="产品从哪里来五步" />
      </section>

      {/* ===== 二、产品由什么构成 ===== */}
      <section id={q("q2").anchor} aria-label="第二问：产品由什么构成"
        className="mt-12 scroll-mt-32 lg:scroll-mt-40">
        <QuestionHead q={q("q2")} active={activeQ === "q2"} />

        <h4 id="fs-arch" className="font-display mt-6 scroll-mt-32 text-xl font-bold lg:scroll-mt-40 lg:text-2xl">
          产品全景架构图：七层堆叠，点节点看详情
        </h4>
        <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          从上到下是请求穿过的层：用户 → 前端 → 接入 → 后端 → AI → 数据 → 基础设施。
          前端 / 后端 / 数据库 / AI 是主线，其余三层决定它能不能被用、被访问、活得久。
        </p>
        <div className="mt-4 space-y-2" role="group" aria-label="智答云七层架构">
          {FS_LAYERS.map((layer, li) => (
            <div key={layer.id}>
              <div className={`rounded-2xl border p-3 lg:p-4 ${selLayer?.id === layer.id
                ? "border-[var(--accent)] bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="font-mono2 flex h-6 w-6 shrink-0 translate-y-1 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]">{li + 1}</span>
                  <h5 className="font-display text-base font-bold lg:text-lg">{layer.name}</h5>
                  <span className="text-[13px] font-semibold text-[var(--accent)]">{layer.tag}</span>
                  <span className="w-full text-[13px] leading-5 text-[var(--dim)] lg:w-auto lg:flex-1">{layer.summary}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label={`${layer.name}节点`}>
                  {layer.nodes.map((n) => (
                    <button key={n.id} type="button" aria-pressed={n.id === nodeId}
                      aria-label={`架构节点：${layer.name} · ${n.name}（${n.sub}）`}
                      onClick={() => setNodeId(n.id)}
                      className={`rounded-xl border px-3 py-2 text-left ${n.id === nodeId
                        ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--on-accent)]"
                        : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]"}`}>
                      <span className="block text-sm font-semibold leading-snug">{n.name}</span>
                      <span className={`block text-xs ${n.id === nodeId ? "" : "text-[var(--dim)]"}`}>{n.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
              {selLayer?.id === layer.id && selNode && (
                <article aria-label={`${selNode.name}详情`}
                  className="mt-2 rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] p-5">
                  <h5 className="font-display text-lg font-bold">{layer.name} · {selNode.name}
                    <span className="ml-2 text-sm font-medium text-[var(--dim)]">{selNode.sub}</span></h5>
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <div className="space-y-3">
                      <Field name="职责">{selNode.duty}</Field>
                      <Field name="在智答云中的具体形态">{selNode.form}</Field>
                      <Field name="技术选型与理由">{selNode.why}</Field>
                    </div>
                    <div className="space-y-3">
                      <Field name="关键知识点">
                        <ul className="list-disc space-y-1 pl-5">{selNode.points.map((p) => <li key={p}>{p}</li>)}</ul>
                      </Field>
                      <Field name="产出物">{selNode.output}</Field>
                      <Field name="常见坑"><span className="font-medium text-[var(--coral)]">{selNode.pitfall}</span></Field>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">对应知识：</span>
                    <LinkChips links={selNode.links} label={`${selNode.name}对应的阶段与模块`} />
                  </div>
                </article>
              )}
              {li < FS_LAYERS.length - 1 && (
                <p aria-hidden="true" className="py-0.5 text-center text-sm text-[var(--dim)]">↓ 请求向下穿层，响应向上返回</p>
              )}
            </div>
          ))}
        </div>

        {/* 请求链路 */}
        <h4 id="fs-chain" className="font-display mt-10 scroll-mt-32 text-xl font-bold lg:scroll-mt-40 lg:text-2xl">
          一次请求的完整链路
        </h4>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="切换请求链路">
          {FS_CHAINS.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === chainId}
              aria-label={`切换到${c.name}`}
              onClick={() => { setChainId(c.id); setStepIdx(0); }}
              className={`rounded-full px-4 py-2 text-sm ${c.id === chainId
                ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]"
                : "border border-[var(--border)] bg-[var(--surface)]"}`}>
              {c.name}
            </button>
          ))}
        </div>
        {chain && step && (
          <>
            <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{chain.scene}</p>
            {/* 层高亮条 */}
            <ol className="mt-3 flex flex-wrap gap-1" aria-label="当前步骤所在层">
              {FS_LAYERS.map((l) => (
                <li key={l.id} aria-current={l.id === step.layerId ? "step" : undefined}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${l.id === step.layerId
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}>
                  {l.name}
                </li>
              ))}
            </ol>
            <ol className="mt-3 grid gap-1.5 md:grid-cols-2" aria-label={`${chain.name}步骤`}>
              {chain.steps.map((s, i) => (
                <li key={s.title}>
                  <button type="button" aria-pressed={i === stepIdx}
                    aria-label={`链路步骤 ${i + 1}：${s.title}`}
                    onClick={() => setStepIdx(i)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border p-3 text-left ${i === stepIdx
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] font-bold"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"}`}>
                    <span className="font-mono2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]">{i + 1}</span>
                    <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{s.title}</span>
                    <span className="shrink-0 text-xs text-[var(--dim)]">
                      {FS_LAYERS.find((l) => l.id === s.layerId)?.name}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <article aria-label={`步骤详情：${step.title}`}
              className="mt-3 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5">
              <h5 className="font-display text-lg font-bold">
                {stepIdx + 1}. {step.title}
                <span className="ml-2 text-sm font-medium text-[var(--dim)]">
                  {FS_LAYERS.find((l) => l.id === step.layerId)?.name}
                </span>
              </h5>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                <Field name="发生什么">{step.what}</Field>
                <Field name="细节与数据">{step.detail}</Field>
                <Field name="关键点 / 失败处理"><span className="font-medium text-[var(--coral)]">{step.watch}</span></Field>
              </div>
              <button type="button"
                aria-label={`在架构图中查看节点：${step.title}`}
                onClick={() => {
                  setNodeId(step.nodeId);
                  document.getElementById("fs-arch")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="mt-3 rounded-xl border border-[var(--accent)] px-4 py-2 text-sm font-semibold">
                在架构图中查看这一节点 ↑
              </button>
            </article>
          </>
        )}

        {/* 数据模型 */}
        <h4 id="fs-data" className="font-display mt-10 scroll-mt-32 text-xl font-bold lg:scroll-mt-40 lg:text-2xl">
          数据模型图：11 张核心表
        </h4>
        <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          身份与租户 → 知识库 → 对话 → 商业与用量。点表看字段、关系与设计要点；
          约束、幂等与租户隔离呼应阶段 3/4，也是本应用刚修复的经验（唯一约束、幂等键、归属校验）。
        </p>
        {FS_TABLE_GROUPS.map((g) => (
          <div key={g} className="mt-4">
            <p className="text-sm font-bold">{g}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-3" role="group" aria-label={`${g}的表`}>
              {FS_TABLES.filter((t) => t.group === g).map((t) => (
                <button key={t.id} type="button" aria-pressed={t.id === tableId}
                  aria-label={`数据表 ${t.name}：${t.purpose}`}
                  onClick={() => setTableId(t.id)}
                  className={`rounded-xl border p-3 text-left ${t.id === tableId
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"}`}>
                  <span className="font-mono2 block font-bold">{t.name}</span>
                  <span className="mt-0.5 block text-[13px] leading-5 text-[var(--dim)]">{t.purpose}</span>
                  <span className="font-mono2 mt-1.5 block text-xs leading-5">
                    {t.fields.slice(0, 3).join(" · ")}{t.fields.length > 3 ? " …" : ""}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
        {selTable && (
          <article aria-label={`表 ${selTable.name} 设计详情`}
            className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5">
            <h5 className="font-mono2 text-lg font-bold">{selTable.name}
              <span className="ml-2 font-sans text-sm font-medium text-[var(--dim)]">{selTable.group} · {selTable.purpose}</span></h5>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              <Field name="关键字段">
                <ul className="font-mono2 space-y-1 text-[13px]">{selTable.fields.map((f) => <li key={f}>{f}</li>)}</ul>
              </Field>
              <Field name="关系">
                <ul className="list-disc space-y-1 pl-5">{selTable.relations.map((r) => <li key={r}>{r}</li>)}</ul>
              </Field>
              <Field name="设计要点">
                <ul className="list-disc space-y-1 pl-5">{selTable.design.map((d) => <li key={d}>{d}</li>)}</ul>
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">对应知识：</span>
              <LinkChips label={`${selTable.name}对应的阶段`} links={[
                { label: "阶段 4 · 数据库与向量检索", hash: "#/stage/4" },
                { label: "阶段 3 · 后端契约与失败设计", hash: "#/stage/3" },
              ]} />
            </div>
          </article>
        )}
      </section>

      {/* ===== 三、产品如何开发 ===== */}
      <section id={q("q3").anchor} aria-label="第三问：产品如何开发"
        className="mt-12 scroll-mt-32 lg:scroll-mt-40">
        <QuestionHead q={q("q3")} active={activeQ === "q3"} />
        <h4 className="font-display mt-6 text-xl font-bold lg:text-2xl">开发主线：设计 → 前后端 → AI 接入 → 测试评测</h4>
        <PhaseExplorer phases={developPhases} label="开发主线阶段" />
        <h4 className="font-display mt-8 text-xl font-bold lg:text-2xl">AI 编程方法论与工程化</h4>
        <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          智答云用 AI 写、门禁兜底：四件套立规矩，上下文工程喂依据，审查验收守钱与权限，
          check / typecheck / test / CI 接入构建——正是本应用当前的运行方式。
        </p>
        <PhaseExplorer phases={FS_METHOD_CARDS} label="AI 编程方法论与工程化" />
      </section>

      {/* ===== 四、产品如何上线 ===== */}
      <section id={q("q4").anchor} aria-label="第四问：产品如何上线"
        className="mt-12 scroll-mt-32 lg:scroll-mt-40">
        <QuestionHead q={q("q4")} active={activeQ === "q4"} />
        <h4 id="fs-deploy" className="font-display mt-6 scroll-mt-32 text-xl font-bold lg:scroll-mt-40 lg:text-2xl">
          部署与运维拓扑：从代码到线上
        </h4>
        <ol className="mt-4 flex flex-wrap items-stretch gap-1.5" aria-label="部署拓扑节点">
          {FS_DEPLOY.map((d, i) => (
            <li key={d.id} className="flex items-stretch gap-1.5">
              <button type="button" aria-pressed={d.id === deployId}
                aria-label={`部署节点：${d.name}（${d.sub}）`}
                onClick={() => setDeployId(d.id)}
                className={`rounded-xl border px-3 py-2.5 text-left ${d.id === deployId
                  ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--on-accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"}`}>
                <span className="block text-sm font-semibold leading-snug">{d.name}</span>
                <span className={`block text-xs ${d.id === deployId ? "" : "text-[var(--dim)]"}`}>{d.sub}</span>
              </button>
              {i < FS_DEPLOY.length - 1 && <span aria-hidden="true" className="self-center text-[var(--dim)]">→</span>}
            </li>
          ))}
        </ol>
        {selDeploy && (
          <article aria-label={`${selDeploy.name}详情`}
            className="mt-3 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5">
            <h5 className="font-display text-lg font-bold">{selDeploy.name}
              <span className="ml-2 text-sm font-medium text-[var(--dim)]">{selDeploy.sub}</span></h5>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              <Field name="职责">{selDeploy.duty}</Field>
              <Field name="智答云怎么做">{selDeploy.detail}</Field>
              <Field name="关键点"><span className="font-medium text-[var(--coral)]">{selDeploy.watch}</span></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">对应知识：</span>
              <LinkChips links={selDeploy.links} label={`${selDeploy.name}对应的阶段`} />
            </div>
          </article>
        )}
        <div className="mt-4 grid gap-3 md:grid-cols-3" aria-label="三套环境">
          {FS_ENVS.map((e) => (
            <article key={e.name} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h5 className="font-mono2 font-bold">{e.name}</h5>
              <p className="mt-1 text-sm leading-6">{e.desc}</p>
              <p className="mt-1 text-sm font-semibold text-[var(--coral)]">{e.rule}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 flex flex-wrap items-center gap-1.5" aria-label="发布流程">
          <span className="text-sm font-bold">发布流程：</span>
          {FS_RELEASE.map((r, i) => (
            <span key={r} className="flex items-center gap-1.5">
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-sm font-semibold">{r}</span>
              {i < FS_RELEASE.length - 1 && <span aria-hidden="true" className="text-[var(--dim)]">→</span>}
            </span>
          ))}
        </p>
      </section>

      {/* ===== 五、产品如何持续经营 ===== */}
      <section id={q("q5").anchor} aria-label="第五问：产品如何持续经营"
        className="mt-12 scroll-mt-32 lg:scroll-mt-40">
        <QuestionHead q={q("q5")} active={activeQ === "q5"} />
        <p className="mt-3 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          上线只是拿到入场券：收费、获客、客服、迭代、成本五件事转起来，产品才活。
          对应扩展篇的出海经营十系统、经营工作台与 90 天计划，点选看智答云的经营动作。
        </p>
        <PhaseExplorer phases={FS_OPERATE} label="持续经营五件事" />
      </section>

      {/* ===== 页尾：知识映射矩阵 + 自检 ===== */}
      <section id="fs-matrix" aria-label="知识映射矩阵"
        className="mt-12 scroll-mt-32 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:scroll-mt-40 lg:p-6">
        <p className="font-mono2 text-xs text-[var(--dim)]">收束 · 五问 × 五大模块</p>
        <h3 className="font-display mt-1 text-xl font-bold lg:text-2xl">知识映射矩阵：哪块知识支撑产品哪一面</h3>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          行是知识域（阶段 0–9 与四大模块），列是产品环节。● 强支撑、◐ 有支撑、○ 弱相关；
          点任意格子跳到对应知识。纵看一列知道做这一面要补什么，横看一行知道这块知识用在哪。
        </p>
        <div className="mt-4" role="table" aria-label="知识域与产品环节映射矩阵">
          <div role="row" className="grid grid-cols-[minmax(0,1fr)_repeat(6,1.9rem)] items-center gap-0.5 sm:grid-cols-[minmax(0,1fr)_repeat(6,2.5rem)] sm:gap-1">
            <span role="columnheader" className="text-xs font-semibold text-[var(--dim)]">知识域 ＼ 环节</span>
            {FS_MATRIX_COLS.map((c) => (
              <span key={c} role="columnheader" className="text-center text-xs font-bold">{c}</span>
            ))}
          </div>
          {FS_MATRIX.map((row) => (
            <div key={row.name} role="row"
              className="mt-1 grid grid-cols-[minmax(0,1fr)_repeat(6,1.9rem)] items-center gap-0.5 sm:grid-cols-[minmax(0,1fr)_repeat(6,2.5rem)] sm:gap-1">
              <button type="button" onClick={() => navigateHash(row.hash)}
                aria-label={`进入${row.name}：${row.note}`}
                className="min-w-0 rounded-lg px-2 py-1.5 text-left hover:bg-[var(--accent-soft)]">
                <span className="block truncate text-sm font-semibold">{row.name}</span>
                <span className="block truncate text-xs text-[var(--dim)]">{row.note}</span>
              </button>
              {row.cells.map((v, ci) => (
                <button key={ci} type="button" onClick={() => navigateHash(row.hash)}
                  aria-label={`${row.name} 对${FS_MATRIX_COLS[ci]}环节：${v === 2 ? "强支撑" : v === 1 ? "有支撑" : "弱相关"}，进入${row.name}`}
                  className={`rounded-lg py-2 text-center text-base ${v === 2
                    ? "bg-[var(--accent-soft)] font-bold text-[var(--accent)]"
                    : v === 1 ? "text-[var(--text)] hover:bg-[var(--accent-soft)]"
                    : "text-[var(--dim)] opacity-50 hover:bg-[var(--accent-soft)]"}`}>
                  {v === 2 ? "●" : v === 1 ? "◐" : "○"}
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section id="fs-selfcheck" aria-label="按全栈总页自检掌握度"
        className="mt-8 scroll-mt-32 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:scroll-mt-40 lg:p-6">
        <p className="font-mono2 text-xs text-[var(--dim)]">掌握度自检 · 服务端保存</p>
        <h3 className="font-display mt-1 text-xl font-bold lg:text-2xl">按全栈总页自检：能讲清，才算掌握</h3>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          逐条自问，能不看页面讲清再打卡。打不上的那条，就是下一步去补的阶段——
          回到五问框架定位它属于哪一问，再进对应知识模块。
        </p>
        <div className="mt-3 grid gap-1.5 lg:grid-cols-2">
          {FS_SELF_CHECKS.map((c) => (
            <CheckRow key={c.id} checkId={c.id} stageNo={-1} title={c.title} badge="全栈自检" />
          ))}
        </div>
        <CheckProgress ids={FS_SELF_CHECKS.map((c) => c.id)} label="全栈自检已能讲清" />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => navigateHash("#/mine")}
            aria-label="去我的进度看复习与下一步建议"
            className="rounded-xl bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]">
            去我的进度看下一步 →
          </button>
          <button type="button" onClick={() => navigateHash("#/blueprint/knowledge-map")}
            aria-label="回学习蓝图看系统图谱"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 font-semibold">
            回蓝图看系统图谱
          </button>
        </div>
      </section>
    </div>
  );
}
