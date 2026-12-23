import { useEffect, useMemo, useState } from "react";
import { ITEM_BY_ID, KIND_LABEL, type Item } from "./data";
import { displayTitle } from "./architecture";
import { GUIDE_STAGES } from "./guide";
import { CheckRow, useLearning } from "./learning";
import {
PRODUCT_CASE, PRODUCT_CHECK_IDS, PRODUCT_FLOW_DATE, PRODUCT_PHASES, PRODUCT_STEPS,
productCheckIds, type ProductStep,
} from "./product-flow-data";

// 产品与一人公司深化：19 步产品设计生产流程（流程总图 + 逐步展开）。
// 打卡走既有 learning_checks（stageNo=-1，id 前缀 pf-check-），服务端持久化；
// 产品流程进度独立统计，不并入关口+十阶段清单分母，主体进度口径不变。

function scrollToStep(id: string) {
  window.setTimeout(() => {
    document.getElementById(`pf-step-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 60);
}

export function ProductFlow(props: {
  onOpen: (i: Item) => void;
  goStage: (no: number) => void;
  anchor: string | null;
}) {
  const { checks, navigateHash } = useLearning();
  // P1 治理：展开状态本地保留，切页回来不再只剩第 1 步；深链接步自动展开
  const [open, setOpen] = useState<Set<string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("pf-open-steps") ?? "[]") as string[];
      const valid = saved.filter((id) => PRODUCT_STEPS.some((s) => s.id === id));
      return new Set(valid.length ? valid : ["idea"]);
    } catch { return new Set(["idea"]); }
  });
  useEffect(() => {
    try { localStorage.setItem("pf-open-steps", JSON.stringify([...open])); } catch { /* ignore */ }
  }, [open]);
  // 展开步从路由锚点取，不读可能脱同步的 location.hash
  useEffect(() => {
    const m = props.anchor?.match(/^pf-step-([a-z-]+)$/);
    if (m?.[1]) setOpen((prev) => new Set(prev).add(m[1] as string));
  }, [props.anchor]);
  const [copied, setCopied] = useState("");
  const [copyFailed, setCopyFailed] = useState("");
  const done = PRODUCT_CHECK_IDS.filter((id) => checks.get(id)).length;
  const total = PRODUCT_CHECK_IDS.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const stepDone = (s: ProductStep) =>
    productCheckIds(s).filter((id) => checks.get(id)).length;
  const nextStep = useMemo(
    () => PRODUCT_STEPS.find((s) => stepDone(s) < s.checklist.length) ?? null,
    // checks 变化时重算下一步
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [checks],
  );

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  const jumpTo = (s: ProductStep) => {
    setOpen((prev) => new Set(prev).add(s.id));
    navigateHash(`#/product/pf-step-${s.id}`);
    scrollToStep(s.id);
  };
  const copyTemplate = async (s: ProductStep) => {
    try {
      await navigator.clipboard.writeText(s.template);
      setCopied(s.id);
      setCopyFailed("");
    } catch {
      // P1 治理：复制失败给明确反馈，不再静默无反应
      setCopied("");
      setCopyFailed(s.id);
    }
  };
  // 关口逐项确认（pf-gate-* 独立打卡，不并入 76 项流程分母）：
  // 打卡清单全勾 + 关口全勾才标过关，文案与实现一致。
  const gateDone = (s: ProductStep) =>
    s.gate.filter((_, i) => checks.get(`pf-gate-${s.id}-${i + 1}`)).length;
  const passed = (s: ProductStep) =>
    stepDone(s) === s.checklist.length && gateDone(s) === s.gate.length;

  return (
    <div>
      {/* 流程总图 */}
      <section aria-label="产品设计生产流程总图" className="mt-5 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-5 lg:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-2xl font-bold lg:text-3xl">
            产品设计生产流程：从灵感到落地 19 步
          </h3>
          <span className="font-mono2 text-xs text-[var(--dim)]">
            5 阶段 · 19 步 · {total} 项打卡 · {PRODUCT_FLOW_DATE} 深化
          </span>
        </div>
        <p className="mt-2 max-w-5xl text-[15px] leading-7 text-[var(--dim)]">
          一人公司不是一个人干所有活，而是同一个人轮流扮演产品、设计、开发、测试、运维、增长、客服与财务，
          每一步都有明确的输入、产出物、模板与关口验收——打卡与关口逐项确认全过才标过关。
          点任意一步展开：目标、做法、工具、可复制模板、打卡清单、常见坑，
          并与阶段 0–9 及站内条目互链。价格、费率与合规规则以官方当日页面与专业意见为准，本站不承诺收入。
        </p>

        <div className="mt-4" role="status" aria-label={`产品流程打卡进度 ${done}/${total}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold">
              我的产品流程进度 {done}/{total} · {pct}%
              {done === total && total > 0 ? " · 19 步全部打卡完成" : ""}
            </span>
            {nextStep && (
              <button type="button" onClick={() => jumpTo(nextStep)}
                aria-label={`继续产品流程下一步：第 ${nextStep.no} 步 ${nextStep.title}`}
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">
                继续第 {nextStep.no} 步 · {nextStep.title} →
              </button>
            )}
          </div>
          <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar"
            aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="产品流程打卡进度条">
            <span className="block h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
          </span>
          <p className="mt-1.5 text-xs text-[var(--dim)]">
            打卡服务端保存，刷新切页不丢；与关口 0、十阶段清单分开统计，互不稀释。
          </p>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {PRODUCT_PHASES.map((phase) => {
            const steps = phase.stepNos.map((n) => PRODUCT_STEPS[n - 1] as ProductStep);
            const phaseDone = steps.reduce((acc, s) => acc + stepDone(s), 0);
            const phaseTotal = steps.reduce((acc, s) => acc + s.checklist.length, 0);
            return (
              <div key={phase.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="font-display font-bold">{phase.name}</p>
                <p className="mt-0.5 text-[13px] font-medium text-[var(--accent)]">{phase.question}</p>
                <p className="mt-1 text-[13px] leading-5 text-[var(--dim)]">{phase.desc}</p>
                <p className="font-mono2 mt-2 text-xs text-[var(--dim)]" role="status">
                  打卡 {phaseDone}/{phaseTotal}
                </p>
                <ol className="mt-2 space-y-1.5" aria-label={`${phase.name}步骤`}>
                  {steps.map((s) => {
                    const d = stepDone(s);
                    const full = passed(s);
                    return (
                      <li key={s.id}>
                        <button type="button" onClick={() => jumpTo(s)}
                          aria-label={`展开第 ${s.no} 步 ${s.title}，打卡 ${d}/${s.checklist.length}`}
                          className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm hover:border-[var(--accent)] ${
                            full ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold" : "border-[var(--border)] bg-[var(--surface)]"
                          }`}>
                          <span className="font-mono2 shrink-0 text-xs text-[var(--accent)]">{s.no}</span>
                          <span className="min-w-0 flex-1 font-medium">{s.short}</span>
                          <span className="shrink-0 text-xs text-[var(--dim)]">
                            {full ? "✓ 过关" : `打卡 ${d}/${s.checklist.length} · 关口 ${gateDone(s)}/${s.gate.length}`}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl bg-[var(--accent-soft)] p-4 lg:p-5">
          <p className="font-display text-lg font-bold">{PRODUCT_CASE.name}</p>
          <p className="mt-1 max-w-5xl text-[15px] leading-7">{PRODUCT_CASE.intro}</p>
          <p className="mt-1 text-sm text-[var(--dim)]">{PRODUCT_CASE.persona}</p>
          <p className="mt-2 text-sm font-medium">
            每一步末尾都有案例在该步的产出物与关键决策，跟着走一遍，再换成你的产品重走。
          </p>
        </div>
      </section>

      {/* 逐步展开 */}
      {PRODUCT_PHASES.map((phase) => (
        <section key={phase.id} aria-label={phase.name} className="mt-10">
          <h3 className="font-display text-2xl font-bold lg:text-3xl">{phase.name}</h3>
          <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
            {phase.question} {phase.desc}
          </p>
          <div className="mt-4 space-y-3">
            {phase.stepNos.map((n) => {
              const s = PRODUCT_STEPS[n - 1] as ProductStep;
              const isOpen = open.has(s.id);
              const d = stepDone(s);
              const items = s.itemIds
                .map((id) => ITEM_BY_ID.get(id))
                .filter((i): i is Item => !!i);
              const prev = PRODUCT_STEPS[s.no - 2];
              const next = PRODUCT_STEPS[s.no];
              return (
                <article key={s.id} id={`pf-step-${s.id}`}
                  className="scroll-mt-40 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                  <button type="button" onClick={() => toggle(s.id)} aria-expanded={isOpen}
                    aria-label={`${isOpen ? "收起" : "展开"}第 ${s.no} 步 ${s.title}`}
                    className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-4 text-left lg:p-5">
                    <span className="font-mono2 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-sm font-bold text-[var(--on-accent)]">
                      {s.no}/19
                    </span>
                    <span className="font-display text-xl font-bold">{s.title}</span>
                    <span className="text-sm text-[var(--dim)]">{s.question}</span>
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--dim)] lg:ml-auto lg:shrink-0">
                      <span>{s.role}</span>
                      <span aria-hidden="true">·</span>
                      <span>{s.duration}</span>
                      <span className={passed(s) ? "font-semibold text-[var(--accent)]" : ""}>
                        {passed(s) ? "✓ 已过关" : `打卡 ${d}/${s.checklist.length} · 关口 ${gateDone(s)}/${s.gate.length}`}
                      </span>
                      <span aria-hidden="true">{isOpen ? "▲" : "▼"}</span>
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[var(--border)] p-4 lg:p-6">
                      <p className="max-w-5xl text-base font-medium leading-8">
                        <span className="font-semibold text-[var(--accent)]">本步目标：</span>{s.goal}
                      </p>

                      <div className="mt-4 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                        <div className="min-w-0">
                          {s.body.map((para) => (
                            <p key={para.slice(0, 24)} className="mt-3 max-w-4xl text-[15px] leading-8 first:mt-0">
                              {para}
                            </p>
                          ))}
                          <h4 className="font-display mt-6 text-lg font-bold">照着做（动作清单）</h4>
                          <ol className="mt-2 list-decimal space-y-2 pl-5 text-[15px] leading-7">
                            {s.actions.map((a) => <li key={a}>{a}</li>)}
                          </ol>

                          <h4 className="font-display mt-6 text-lg font-bold">打卡清单（做完逐项勾）</h4>
                          <div className="mt-2 space-y-1.5">
                            {s.checklist.map((c, i) => (
                              <CheckRow key={c} checkId={`pf-check-${s.id}-${i + 1}`} stageNo={-1}
                                title={c} badge={`第 ${s.no} 步`} />
                            ))}
                          </div>
                          <p role="status" className="mt-2 text-sm text-[var(--dim)]">
                            本步打卡 {d}/{s.checklist.length}
                            {d === s.checklist.length ? " · 全部完成，对照关口验收后进入下一步" : "（已保存，刷新不丢）"}
                          </p>

                          <div className="mt-6 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4">
                            <h4 className="font-display font-bold">关口验收（逐项确认，全过才标过关）</h4>
                            <p className="mt-1 text-sm text-[var(--dim)]">
                              关口已确认 {gateDone(s)}/{s.gate.length}。可以先看下一步，但没全过就标不了过关——
                              返工成本通常比在这里多停十分钟高得多。
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {s.gate.map((g, i) => (
                                <CheckRow key={g} checkId={`pf-gate-${s.id}-${i + 1}`} stageNo={-1}
                                  title={g} badge={`第 ${s.no} 步关口`} />
                              ))}
                            </div>
                          </div>

                          <h4 className="font-display mt-6 text-lg font-bold">常见坑</h4>
                          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-[var(--coral)]">
                            {s.pitfalls.map((p) => <li key={p}>{p}</li>)}
                          </ul>
                        </div>

                        <aside className="min-w-0 space-y-4" aria-label={`第 ${s.no} 步输入产出与互链`}>
                          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                            <p className="text-sm font-semibold">输入（开工前备齐）</p>
                            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-6 text-[var(--dim)]">
                              {s.inputs.map((x) => <li key={x}>{x}</li>)}
                            </ul>
                            <p className="mt-3 text-sm font-semibold">产出（本步交付物）</p>
                            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-6">
                              {s.outputs.map((x) => <li key={x}>{x}</li>)}
                            </ul>
                            <p className="mt-3 text-sm font-semibold">工具</p>
                            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{s.tools.join("；")}</p>
                          </div>

                          {s.stageNos.length > 0 && (
                            <div>
                              <p className="text-sm font-semibold">对应指南阶段（补知识回这里）</p>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {s.stageNos.map((no) => {
                                  const st = GUIDE_STAGES[no];
                                  if (!st) return null;
                                  return (
                                    <button key={no} type="button" onClick={() => props.goStage(no)}
                                      aria-label={`进入阶段 ${no} ${st.title}`}
                                      className="rounded-full border border-[var(--accent)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold hover:bg-[var(--accent-soft)]">
                                      阶段 {no} · {st.title} →
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <div>
                            <p className="text-sm font-semibold">本步互链条目（知识/工具/模板/场景）</p>
                            <div className="mt-2 space-y-1.5">
                              {items.map((item) => (
                                <button key={item.id} type="button" onClick={() => props.onOpen(item)}
                                  aria-label={`查看${KIND_LABEL[item.kind]}：${displayTitle(item)}`}
                                  className="block w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left text-sm hover:border-[var(--accent)]">
                                  <span className="font-mono2 text-xs text-[var(--dim)]">
                                    {KIND_LABEL[item.kind]} · {item.level}
                                  </span>
                                  <span className="block font-semibold leading-6">{displayTitle(item)}</span>
                                  <span className="mt-0.5 block text-[13px] leading-5 text-[var(--dim)]">{item.summary}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </aside>
                      </div>

                      <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 lg:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-display text-lg font-bold">可复制模板 · {s.templateTitle}</h4>
                          <button type="button" onClick={() => copyTemplate(s)}
                            aria-label={`复制第 ${s.no} 步模板：${s.templateTitle}`}
                            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">
                            {copied === s.id ? "已复制 ✓" : "复制模板"}
                          </button>
                        </div>
                        <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-[var(--surface)] p-4 text-[15px] leading-7">{s.template}</pre>
                        {copied === s.id && (
                          <p role="status" className="mt-2 text-sm text-[var(--dim)]">
                            已复制到剪贴板，粘贴到你的文档里逐项填。
                          </p>
                        )}
                        {copyFailed === s.id && (
                          <p role="alert" className="mt-2 text-sm font-medium text-[var(--coral)]">
                            复制失败（浏览器未授权剪贴板）：请长按或选中上方模板文本手动复制。
                          </p>
                        )}
                      </div>

                      <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 lg:p-5">
                        <h4 className="font-display text-lg font-bold">
                          贯穿案例 · 第 {s.no} 步（虚构演练，数字为假设）
                        </h4>
                        <p className="mt-2 max-w-5xl text-[15px] leading-7">{s.caseDo}</p>
                        <p className="mt-2 max-w-5xl text-[15px] leading-7">
                          <span className="font-semibold">产出物：</span>{s.caseArtifact}
                        </p>
                        <p className="mt-2 max-w-5xl text-[15px] leading-7">
                          <span className="font-semibold">关键决策：</span>{s.caseDecision}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {prev && (
                          <button type="button" onClick={() => jumpTo(prev)}
                            aria-label={`上一步：第 ${prev.no} 步 ${prev.title}`}
                            className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold">
                            ← 第 {prev.no} 步 · {prev.title}
                          </button>
                        )}
                        {next ? (
                          <button type="button" onClick={() => jumpTo(next)}
                            aria-label={`下一步：第 ${next.no} 步 ${next.title}`}
                            className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
                            {passed(s) ? `下一步 · 第 ${next.no} 步 ${next.title} →` : `先看下一步（本步关口未全过）· 第 ${next.no} 步 ${next.title} →`}
                          </button>
                        ) : (
                          <span className="rounded-xl bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-semibold" role="status">
                            19 步走完：回到第 1 步，用真实数据重走一轮，或开新产品
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
