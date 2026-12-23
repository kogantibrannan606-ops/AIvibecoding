import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { ITEM_BY_ID, type Item } from "./data";
import { displayTitle } from "./architecture";
import { CheckRow, useLearning } from "./learning";
import {
  BIZ_BUDGET_ADDONS, BIZ_BUDGET_BANDS, BIZ_MODE_BY_KEY, BIZ_MODES, BIZ_OPS_DATE,
  BIZ_OPS_NEXT_REVIEW, BIZ_QUESTIONS, BIZ_SYSTEMS, BIZ_TIERS, BIZ_TOOLS,
  PAY_CHECK_IDS, PAY_COMPARE, PAY_QUESTIONS, PAY_WEBHOOK_CHECKS, PLAN90,
  PLAN90_CHECK_IDS, diagnoseBizMode, payAdvice,
  type BizModeKey, type BizTierKey,
} from "./biz-ops-data";

// 一人公司出海经营系统（P0）：模式诊断 / 十系统 / 三档工具组合与预算 /
// 全球收款决策树 / 90 天计划。打卡走 learning_checks（ops-sys-/ops-pay-/ops90-，
// stageNo=-1）独立统计；模式诊断存 ops_profile，与入学诊断分开。

export type BizSection = "ops" | "tools" | "pay" | "plan90";

const chip = (active: boolean) =>
  `rounded-full px-4 py-2 text-sm ${active
    ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
    : "border border-[var(--border)] bg-[var(--surface)]"}`;
const card = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5";
const h3 = "font-display text-2xl font-bold lg:text-3xl";

function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div role="status" aria-label={`${label} ${done}/${total}`}>
      <p className="text-sm font-semibold">{label} {done}/{total} · {pct}%</p>
      <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar"
        aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <span className="block h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

function ModeDiagnosis({ goPlan }: { goPlan: () => void }) {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: ["ops-profile"], queryFn: () => api.getOpsProfile({}) });
  const [answers, setAnswers] = useState<(number | null)[]>(() => BIZ_QUESTIONS.map(() => null));
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const profile = saved.data?.opsProfile ?? null;
  useEffect(() => {
    if (profile && !editing) {
      setAnswers(BIZ_QUESTIONS.map((_, i) => profile.answers[i] ?? null));
    }
    // 只在服务端结果到达时同步一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.updatedAt]);
  const complete = answers.every((a) => a !== null);
  const result = useMemo(
    () => (complete ? diagnoseBizMode(answers.map((a) => a ?? 0)) : null),
    [answers, complete],
  );
  const save = useMutation({
    mutationFn: () => {
      if (!result) throw new Error("请先答完诊断题");
      return api.saveOpsProfile({
        mode: result.mode.key, tier: result.tier,
        answers: answers.map((a) => a ?? 0),
      });
    },
    onSuccess: () => {
      setEditing(false);
      setNotice("模式诊断已保存到服务端，刷新切页不丢。");
      queryClient.invalidateQueries({ queryKey: ["ops-profile"] });
    },
    onError: () => setNotice("保存失败，请检查网络后重试（你的选择还在页面上）。"),
  });
  const savedMode = profile ? BIZ_MODE_BY_KEY.get(profile.mode as BizModeKey) : undefined;
  const showResult = result && (!profile || editing || complete);
  return (
    <section aria-label="一人公司模式诊断" id="ops-mode" className="scroll-mt-40">
      <div className={`${card} border-[var(--accent)] lg:p-7`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className={h3}>一人公司模式诊断</h3>
          <span className="font-mono2 text-xs text-[var(--dim)]">与入学诊断分开：那个测学习基础，这个测经营模式</span>
        </div>
        <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
          SaaS、数字产品、跨境电商、B2B 外贸、AI 自动化服务、综合型——模式不同，经营重点、
          工具组合与收款路径完全不同。答 6 题，给出推荐模式、工具档位与 90 天入口。
        </p>
        {saved.isLoading && <p role="status" className="mt-3 text-sm text-[var(--dim)]">正在加载已保存的诊断…</p>}
        {saved.isError && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[var(--coral)]">
            已保存诊断加载失败，仍可重新作答保存。
            <button type="button" onClick={() => saved.refetch()} aria-label="重试加载模式诊断"
              className="ml-2 rounded-lg border border-[var(--border)] px-3 py-1 text-sm">重试</button>
          </p>
        )}
        {savedMode && !editing && (
          <div className="mt-4 rounded-2xl bg-[var(--accent-soft)] p-4" role="status">
            <p className="font-display text-lg font-bold">
              已保存：{savedMode.name} · 推荐{BIZ_TIERS.find((t) => t.key === profile?.tier)?.name ?? ""}
            </p>
            <p className="mt-1 text-sm leading-6">{savedMode.tagline}。{savedMode.planEntry}。</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={goPlan} aria-label="进入 90 天出海经营计划"
                className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)]">
                按此模式进 90 天计划 →
              </button>
              <button type="button" onClick={() => setEditing(true)} aria-label="重新做模式诊断"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold">
                重新诊断
              </button>
            </div>
          </div>
        )}
        {(!savedMode || editing) && (
          <div className="mt-4 space-y-5">
            {BIZ_QUESTIONS.map((q, qi) => (
              <fieldset key={q.id}>
                <legend className="font-semibold">{qi + 1}. {q.question}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {q.options.map((opt, oi) => (
                    <button key={opt.label} type="button" aria-pressed={answers[qi] === oi}
                      aria-label={`第 ${qi + 1} 题：${opt.label}`}
                      onClick={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)))}
                      className={chip(answers[qi] === oi)}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        {showResult && result && (editing || !savedMode) && (
          <div className="mt-5 rounded-2xl border border-[var(--accent)] p-4 lg:p-5" role="status" aria-label="诊断结果">
            <p className="font-display text-xl font-bold">
              推荐模式：{result.mode.name}
              <span className="ml-2 text-base font-semibold text-[var(--accent)]">
                工具档位：{BIZ_TIERS.find((t) => t.key === result.tier)?.name}
              </span>
            </p>
            <p className="mt-1 text-[15px] leading-7">{result.mode.tagline}。</p>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div>
                <p className="font-semibold">经营重点</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6">
                  {result.mode.focus.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
              <div>
                <p className="font-semibold">风险提醒</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6">
                  {result.mode.risks.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6">
              先补的系统：{result.mode.firstSystems.join("、")}。{result.mode.planEntry}。
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={save.isPending} onClick={() => save.mutate()}
                aria-label="保存模式诊断结果"
                className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60">
                {save.isPending ? "保存中…" : "保存诊断结果"}
              </button>
              <button type="button" onClick={goPlan} aria-label="保存后进入 90 天计划"
                className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold">
                去 90 天计划 →
              </button>
            </div>
          </div>
        )}
        {notice && <p role="status" className="mt-3 text-sm font-semibold">{notice}</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {BIZ_MODES.map((m) => (
            <div key={m.key} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="font-display font-bold">{m.name}</p>
              <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{m.tagline}</p>
              <p className="mt-2 text-xs text-[var(--dim)]">先补：{m.firstSystems.join("、")}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TenSystems(props: { onOpen: (i: Item) => void; goStage: (no: number) => void; anchor: string | null }) {
  const { checks, navigateHash } = useLearning();
  const [open, setOpen] = useState<Set<string>>(new Set(["research"]));
  useEffect(() => {
    const m = props.anchor?.match(/^ops-sys-([a-z]+)$/);
    if (m?.[1]) setOpen((prev) => new Set(prev).add(m[1] as string));
  }, [props.anchor]);
  const total = BIZ_SYSTEMS.reduce((n, s) => n + s.checklist.length, 0);
  const done = BIZ_SYSTEMS.reduce((n, s) =>
    n + s.checklist.filter((_, i) => checks.get(`ops-sys-${s.id}-${i + 1}`)).length, 0);
  const toggle = (id: string) => setOpen((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  return (
    <section aria-label="出海经营十系统" className="mt-10">
      <h3 className={h3}>出海经营十系统</h3>
      <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        产品 19 步解决「怎么把一个产品做对」，十系统解决「怎么把业务长期跑起来」：
        市场研究 → 产品研发 → AI 生产力 → 品牌与网站 → 海外获客 → 销售转化 →
        支付与交付 → 客户服务 → 自动化运营 → 财务与合规。每系统含目标、输入、产出、
        最小做法、关键动作、工具、模板、常见坑与验收，并互链阶段 0–9 与产品 19 步。
      </p>
      <div className="mt-4 max-w-xl"><ProgressBar done={done} total={total} label="十系统打卡" /></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-5" aria-label="十系统总图">
        {BIZ_SYSTEMS.map((s) => {
          const d = s.checklist.filter((_, i) => checks.get(`ops-sys-${s.id}-${i + 1}`)).length;
          return (
            <button key={s.id} type="button"
              onClick={() => { setOpen((prev) => new Set(prev).add(s.id)); navigateHash(`#/product/ops-sys-${s.id}`); }}
              aria-label={`展开系统 ${s.no} ${s.name}，打卡 ${d}/${s.checklist.length}`}
              className={`rounded-2xl border p-3 text-left hover:border-[var(--accent)] ${d === s.checklist.length ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
              <span className="font-mono2 text-xs text-[var(--accent)]">{s.no}/10</span>
              <span className="font-display block font-bold">{s.name}</span>
              <span className="mt-0.5 block text-[13px] leading-5 text-[var(--dim)]">{s.question}</span>
              <span className="mt-1 block text-xs text-[var(--dim)]">打卡 {d}/{s.checklist.length}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 space-y-3">
        {BIZ_SYSTEMS.map((s) => {
          const isOpen = open.has(s.id);
          const items = s.itemIds.map((id) => ITEM_BY_ID.get(id)).filter((i): i is Item => !!i);
          return (
            <article key={s.id} id={`ops-sys-${s.id}`}
              className="scroll-mt-40 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <button type="button" onClick={() => toggle(s.id)} aria-expanded={isOpen}
                aria-label={`${isOpen ? "收起" : "展开"}系统 ${s.no} ${s.name}`}
                className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-4 text-left lg:p-5">
                <span className="font-mono2 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-sm font-bold text-[var(--on-accent)]">{s.no}</span>
                <span className="font-display text-lg font-bold">{s.name}</span>
                <span className="text-sm text-[var(--dim)]">{s.question}</span>
                <span className="ml-auto text-sm text-[var(--dim)]">{isOpen ? "收起" : "展开"}</span>
              </button>
              {isOpen && (
                <div className="border-t border-[var(--border)] p-4 lg:p-5">
                  <p className="max-w-4xl text-[15px] leading-7"><strong>目标：</strong>{s.goal}</p>
                  <div className="mt-3 grid gap-4 lg:grid-cols-2">
                    <div className="space-y-3 text-sm leading-6">
                      <p><strong>输入：</strong>{s.inputs.join("；")}<br /><strong>产出：</strong>{s.outputs.join("；")}</p>
                      <p><strong>最小做法：</strong>{s.minimal}</p>
                      <div><p className="font-semibold">关键动作</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5">{s.actions.map((a) => <li key={a}>{a}</li>)}</ul></div>
                      <p><strong>推荐工具：</strong>{s.tools.join("；")}</p>
                      <p className="rounded-xl bg-[var(--bg)] p-3"><strong>模板：</strong>{s.template}</p>
                    </div>
                    <div className="space-y-3 text-sm leading-6">
                      <div><p className="font-semibold">常见坑</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5">{s.pitfalls.map((a) => <li key={a}>{a}</li>)}</ul></div>
                      <div><p className="font-semibold">验收标准</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5">{s.acceptance.map((a) => <li key={a}>{a}</li>)}</ul></div>
                      <div>
                        <p className="font-semibold">打卡（服务端保存）</p>
                        <div className="mt-2 space-y-1.5">
                          {s.checklist.map((c, i) => (
                            <CheckRow key={c} checkId={`ops-sys-${s.id}-${i + 1}`} stageNo={-1}
                              title={c} badge={s.name} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5" aria-label={`${s.name}互链`}>
                    {s.stageNos.map((no) => (
                      <button key={no} type="button" onClick={() => props.goStage(no)}
                        aria-label={`去阶段 ${no} 补${s.name}相关知识`}
                        className="rounded-full border border-[var(--border)] px-3 py-1.5 text-sm hover:border-[var(--accent)]">
                        阶段 {no} →
                      </button>
                    ))}
                    {s.productSteps.map((no) => (
                      <button key={no} type="button"
                        onClick={() => navigateHash(`#/product/pf-step-${["idea","interview","competitor","pricing","prd","ux","tech","data-api","mvp","build","test","launch","payment","growth","analytics","iterate","support","finance-legal","scale-exit"][no - 1]}`)}
                        aria-label={`去产品生产流程第 ${no} 步`}
                        className="rounded-full border border-[var(--border)] px-3 py-1.5 text-sm hover:border-[var(--accent)]">
                        产品流程 {no}/19 →
                      </button>
                    ))}
                    {items.map((i) => (
                      <button key={i.id} type="button" onClick={() => props.onOpen(i)}
                        aria-label={`打开条目：${displayTitle(i)}`}
                        className="rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-medium">
                        {displayTitle(i)} →
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ToolTiers({ anchor }: { anchor: string | null }) {
  const [tier, setTier] = useState<BizTierKey>("lean");
  const [addons, setAddons] = useState<Set<string>>(new Set());
  useEffect(() => {
    const m = anchor?.match(/^ops-tool-(lean|pro|auto)$/);
    if (m?.[1]) setTier(m[1] as BizTierKey);
  }, [anchor]);
  const cur = BIZ_TIERS.find((t) => t.key === tier) as (typeof BIZ_TIERS)[number];
  const base: Record<BizTierKey, [number, number]> = { lean: [0, 50], pro: [50, 500], auto: [500, 1500] };
  const [blo, bhi] = base[tier];
  const extra = BIZ_BUDGET_ADDONS.filter((a) => addons.has(a.id));
  const lo = blo + extra.reduce((n, a) => n + a.low, 0);
  const hi = bhi + extra.reduce((n, a) => n + a.high, 0);
  return (
    <section aria-label="三档工具组合与预算" id="ops-tools" className="scroll-mt-40">
      <h3 className={h3}>三档工具组合与预算</h3>
      <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        工具只收主流仍维护者；自动化先讲脚本/API/Webhook/定时任务/MCP，跨系统编排工具只作选修。
        预算带是规划参考、不是报价，不含公司注册、税务顾问、广告投放、交易手续费与特殊合规支出。
        价格与资格易变，复核 {BIZ_OPS_DATE}，下次复核 {BIZ_OPS_NEXT_REVIEW}，付款前以官网为准。
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="预算带">
        {BIZ_BUDGET_BANDS.map(([stage, band, fit]) => (
          <div key={stage} className={card}>
            <p className="text-xs font-semibold text-[var(--dim)]">{stage}</p>
            <p className="font-display mt-1 text-xl font-bold">{band}</p>
            <p className="mt-1 text-sm text-[var(--dim)]">{fit}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="选择工具组合档位">
        {BIZ_TIERS.map((t) => (
          <button key={t.key} type="button" aria-pressed={tier === t.key}
            aria-label={`查看${t.name}工具组合`}
            onClick={() => setTier(t.key)} className={chip(tier === t.key)}>
            {t.name} · {t.budget}
          </button>
        ))}
      </div>
      <div className={`${card} mt-4 lg:p-7`} id={`ops-tool-${cur.key}`}>
        <p className="font-display text-xl font-bold">{cur.name}</p>
        <p className="mt-1 text-sm text-[var(--dim)]">{cur.stage} · 预算带 {cur.budget}</p>
        <p className="mt-2 max-w-4xl text-[15px] leading-7">{cur.principle}</p>
        <div className="mt-4 space-y-2">
          {cur.rows.map(([area, combo, why]) => (
            <div key={area} className="grid gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 md:grid-cols-[120px_1fr_1fr] md:gap-3">
              <p className="font-semibold">{area}</p>
              <p className="text-sm leading-6">{combo}</p>
              <p className="text-sm leading-6 text-[var(--dim)]">取舍：{why}</p>
            </div>
          ))}
        </div>
        <fieldset className="mt-5">
          <legend className="font-semibold">预算估算：勾选你打算加的付费项（规划区间，非报价）</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {BIZ_BUDGET_ADDONS.map((a) => (
              <button key={a.id} type="button" aria-pressed={addons.has(a.id)}
                aria-label={`预算加项：${a.label}，约 ${a.low}–${a.high} 美元每月`}
                onClick={() => setAddons((prev) => {
                  const next = new Set(prev);
                  if (next.has(a.id)) next.delete(a.id); else next.add(a.id);
                  return next;
                })}
                className={chip(addons.has(a.id))}>
                {a.label} +{a.low}–{a.high}
              </button>
            ))}
          </div>
          <p role="status" className="mt-3 text-[15px] font-semibold">
            估算月预算：约 {lo}–{hi} 美元/月
            <span className="ml-2 text-sm font-normal text-[var(--dim)]">
              （{cur.name}基础带 {blo}–{bhi}{extra.length ? ` + 已选 ${extra.length} 项` : ""}；不含注册/税务顾问/广告/交易费/特殊合规）
            </span>
          </p>
        </fieldset>
      </div>
      <h4 className="font-display mt-8 text-xl font-bold">重点工具逐项说明</h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        用途、必备程度、替代、成本类型、中国主体可用性提醒与数据风险；官方链接干净无跟踪参数，复核 {BIZ_OPS_DATE}。
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {BIZ_TOOLS.map((t) => (
          <article key={t.name} className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display font-bold">{t.name}</p>
              <span className="rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs">{t.necessity}</span>
            </div>
            <p className="mt-1 text-sm leading-6">{t.role}</p>
            <ul className="mt-2 space-y-1 text-[13px] leading-5 text-[var(--dim)]">
              <li>替代：{t.alternative}</li>
              <li>成本类型：{t.costType}</li>
              <li>中国主体：{t.chinaNote}</li>
              <li>数据风险：{t.dataRisk}</li>
            </ul>
            <a href={t.url} target="_blank" rel="noreferrer"
              aria-label={`${t.name} 官方页面（新窗口）`}
              className="mt-2 inline-block text-sm font-semibold text-[var(--accent)] underline">
              官方页面 →
            </a>
            <span className="ml-2 text-xs text-[var(--dim)]">复核 {BIZ_OPS_DATE}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

function PayDecision() {
  const [answers, setAnswers] = useState<(number | null)[]>(() => PAY_QUESTIONS.map(() => null));
  const complete = answers.every((a) => a !== null);
  const advice = complete ? payAdvice(answers.map((a) => a ?? 0)) : null;
  const preset = (label: string, vals: number[]) => (
    <button type="button" aria-label={`示例路径：${label}`}
      onClick={() => setAnswers(vals)}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold">
      示例：{label}
    </button>
  );
  return (
    <section aria-label="全球收款决策树" id="ops-pay" className="scroll-mt-40">
      <h3 className={h3}>全球收款决策树</h3>
      <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        先分流再选工具：主体、产品类型、客户国家、B2B/B2C、一次性/订阅、预期规模。
        再区分支付网关、Merchant of Record、多币种账户与平台代收——四类解决的是不同问题。
        费率与资格易变，复核 {BIZ_OPS_DATE}，下次复核 {BIZ_OPS_NEXT_REVIEW}；税务/法律内容非专业意见，需咨询专业人士。
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {preset("中国大陆主体卖数字产品", [0, 1, 2, 0, 0, 0])}
        {preset("海外主体卖 SaaS 订阅", [2, 0, 2, 2, 1, 1])}
        <button type="button" aria-label="清空收款决策选择"
          onClick={() => setAnswers(PAY_QUESTIONS.map(() => null))}
          className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm">
          清空重选
        </button>
      </div>
      <div className={`${card} mt-4 space-y-5 lg:p-7`}>
        {PAY_QUESTIONS.map((q, qi) => (
          <fieldset key={q.id}>
            <legend className="font-semibold">{qi + 1}. {q.question}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {q.options.map((opt, oi) => (
                <button key={opt} type="button" aria-pressed={answers[qi] === oi}
                  aria-label={`收款决策第 ${qi + 1} 题：${opt}`}
                  onClick={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)))}
                  className={chip(answers[qi] === oi)}>
                  {opt}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        {!complete && (
          <p role="status" className="text-sm text-[var(--dim)]">
            已选 {answers.filter((a) => a !== null).length}/{PAY_QUESTIONS.length}，答完给出推荐路径与核对清单。
          </p>
        )}
        {advice && (
          <div className="rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4 lg:p-5"
            role="status" aria-label="收款推荐路径">
            <p className="font-display text-xl font-bold">{advice.title}</p>
            <p className="mt-2 text-[15px] leading-7">{advice.route}</p>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              <div><p className="font-semibold">为什么</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6">{advice.why.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><p className="font-semibold">开通前逐项核</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6">{advice.verify.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><p className="font-semibold">不要做</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6">{advice.avoid.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
          </div>
        )}
      </div>
      <h4 className="font-display mt-8 text-xl font-bold">四类定位对比</h4>
      <div className="mt-3 space-y-2">
        {PAY_COMPARE.map(([label, gw, mor, acct]) => (
          <div key={label} className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 md:grid-cols-[140px_1fr_1fr_1fr]">
            <p className="font-semibold">{label}</p>
            <p className="text-sm leading-6"><span className="text-[var(--dim)]">网关：</span>{gw}</p>
            <p className="text-sm leading-6"><span className="text-[var(--dim)]">MoR：</span>{mor}</p>
            <p className="text-sm leading-6"><span className="text-[var(--dim)]">账户/平台：</span>{acct}</p>
          </div>
        ))}
      </div>
      <div className={`${card} mt-6`}>
        <p className="font-display text-lg font-bold">支付工程验收清单（打卡保存）</p>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          Webhook 验签、幂等、权益开通、退款、续费、取消、拒付、对账——以服务端验证通知为准，不以成功页为准。
        </p>
        <div className="mt-3 grid gap-1.5 lg:grid-cols-2">
          {PAY_WEBHOOK_CHECKS.map((c, i) => (
            <CheckRow key={c} checkId={PAY_CHECK_IDS[i] as string} stageNo={-1} title={c} badge="支付验收" />
          ))}
        </div>
        <p className="mt-4 rounded-xl border border-dashed border-[var(--coral)] p-3 text-sm leading-6">
          合规红线：不要为了开通支付虚构地址、借用身份或提供不真实资料。MoR 不消除创始人自身的
          所得税、记账、合同与经营义务。Airwallex 中国大陆企业开户/KYC 不等于全面在线收单资格，
          Payments 能力与支付方式受主体注册地限制。Lemon Squeezy 已关闭新店注册、2027-03-31
          停止处理付款，不作为新项目推荐。
        </p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <a className="font-semibold text-[var(--accent)] underline" target="_blank" rel="noreferrer"
            href="https://stripe.com/managed-payments" aria-label="Stripe Managed Payments 官方页面（新窗口）">
            Stripe Managed Payments 官方 →
          </a>
          <a className="font-semibold text-[var(--accent)] underline" target="_blank" rel="noreferrer"
            href="https://www.paddle.com/help/sell/tax/how-paddle-handles-vat-on-your-behalf"
            aria-label="Paddle 税务处理官方说明（新窗口）">
            Paddle 税务处理官方说明 →
          </a>
          <a className="font-semibold text-[var(--accent)] underline" target="_blank" rel="noreferrer"
            href="https://www.airwallex.com/docs/payments/payment-methods"
            aria-label="Airwallex 支付方式官方文档（新窗口）">
            Airwallex 支付方式官方文档 →
          </a>
        </p>
      </div>
    </section>
  );
}

function Plan90() {
  const { checks } = useLearning();
  const done = PLAN90_CHECK_IDS.filter((id) => checks.get(id)).length;
  const next = PLAN90.find((p) => p.tasks.some((_, i) => !checks.get(`ops90-${p.id}-${i + 1}`)));
  return (
    <section aria-label="90 天出海经营计划" id="ops-plan90" className="scroll-mt-40">
      <h3 className={h3}>90 天出海经营计划</h3>
      <p className="mt-2 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        四阶段把十系统装成可运行的商业闭环：1–15 基础设施、16–30 产品与交易、
        31–60 获客、61–90 自动化与优化。目标是闭环跑通，不承诺盈利；打卡服务端保存，
        与阶段清单、产品流程分开统计。
      </p>
      <div className="mt-4 max-w-xl">
        <ProgressBar done={done} total={PLAN90_CHECK_IDS.length} label="90 天计划打卡" />
        {next && <p role="status" className="mt-1 text-sm text-[var(--dim)]">当前阶段：{next.days} · {next.name}</p>}
        {!next && done > 0 && <p role="status" className="mt-1 text-sm font-semibold">90 天任务全部打卡完成，去做复盘决策。</p>}
      </div>
      <div className="mt-5 space-y-4">
        {PLAN90.map((p) => {
          const d = p.tasks.filter((_, i) => checks.get(`ops90-${p.id}-${i + 1}`)).length;
          return (
            <article key={p.id} id={`ops90-${p.id}`}
              className="scroll-mt-40 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-display text-xl font-bold">{p.days} · {p.name}</h4>
                <span role="status" className="text-sm font-semibold">打卡 {d}/{p.tasks.length}</span>
              </div>
              <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">{p.goal}</p>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="space-y-1.5">
                  {p.tasks.map((t, i) => (
                    <CheckRow key={t} checkId={`ops90-${p.id}-${i + 1}`} stageNo={-1}
                      title={t} badge={p.days} />
                  ))}
                </div>
                <div className="space-y-3 text-sm leading-6">
                  <div><p className="font-semibold">交付成果</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5">{p.deliverables.map((x) => <li key={x}>{x}</li>)}</ul></div>
                  <div><p className="font-semibold">过关标准</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5">{p.gate.map((x) => <li key={x}>{x}</li>)}</ul></div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function BizOps(props: {
  section: BizSection;
  onOpen: (i: Item) => void;
  goStage: (no: number) => void;
  anchor: string | null;
  goSection: (s: BizSection) => void;
}) {
  if (props.section === "tools") return <ToolTiers anchor={props.anchor} />;
  if (props.section === "pay") return <PayDecision />;
  if (props.section === "plan90") return <Plan90 />;
  return (
    <div>
      <ModeDiagnosis goPlan={() => props.goSection("plan90")} />
      <TenSystems onOpen={props.onOpen} goStage={props.goStage} anchor={props.anchor} />
    </div>
  );
}
