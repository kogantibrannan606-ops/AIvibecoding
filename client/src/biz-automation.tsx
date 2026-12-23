import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
import { useLearning } from "./learning";
import {
  BIZ_SYSTEM_CHECK_IDS, PLAN90, PLAN90_CHECK_IDS,
} from "./biz-ops-data";
import {
  AUTOMATION_WORKFLOWS, BIZ_TEMPLATES, MATURITY_CHECKS, MATURITY_LEVELS,
  MODE_LABEL, TEMPLATE_CATEGORIES, maturityLevel, type BizTemplate,
} from "./biz-templates-data";
import { toolMonthly } from "./biz-workspace";

// P2 模板与自动化：经营模板库（变量填充/我的模板）、自动化蓝图与成熟度、
// 行动清单（一键生成+去重）、月度经营报告。与当前经营项目联动，
// 无项目时可浏览模板与蓝图，生成/保存时引导先建项目。

type Workspace = ApiResponse<typeof api, "getWorkspace">;
type Project = Workspace["projects"][number];
type MyTemplate = Workspace["bizTemplates"][number];
type BizAction = Workspace["bizActions"][number];
type BizReport = Workspace["bizReports"][number];

export type P2Section = "templates" | "automation" | "actions" | "report";
export const P2_SECTIONS: [P2Section, string, string][] = [
  ["templates", "经营模板库", "tpl-templates"],
  ["automation", "自动化清单", "tpl-automation"],
  ["actions", "行动清单", "tpl-actions"],
  ["report", "月度经营报告", "tpl-report"],
];
export function p2SectionFromAnchor(anchor: string | null): P2Section {
  const hit = P2_SECTIONS.find(([, , a]) => a === anchor);
  if (hit) return hit[0];
  if (anchor?.startsWith("tpl-auto")) return "automation";
  if (anchor?.startsWith("tpl-act")) return "actions";
  if (anchor?.startsWith("tpl-report") || anchor?.startsWith("tpl-monthly")) return "report";
  return "templates";
}

const card = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5";
const chip = (active: boolean) =>
  `rounded-full px-3.5 py-2 text-sm ${active
    ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
    : "border border-[var(--border)] bg-[var(--surface)]"}`;
const btn = "rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60";
const btnGhost = "rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-60";
const inputCls = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[15px] outline-none focus:border-[var(--accent)]";
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "保存失败，请重试");
const PAY_LABEL: Record<string, string> = {
  gateway: "支付网关", mor: "MoR 代收", platform: "平台代收", undecided: "未定",
};
function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function mondayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fmtMoney(v: number, currency = "USD"): string {
  return `${currency} ${v.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}`;
}
async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove(); return ok;
  }
}
function downloadMd(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name.endsWith(".md") ? name : `${name}.md`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
export function templateVars(body: string): string[] {
  const seen: string[] = [];
  for (const m of body.matchAll(/\{\{([^{}]+)\}\}/g)) {
    const v = (m[1] ?? "").trim();
    if (v && !seen.includes(v)) seen.push(v);
  }
  return seen;
}
export function fillTemplate(body: string, vars: Record<string, string>): string {
  return body.replace(/\{\{([^{}]+)\}\}/g, (whole, name: string) => {
    const v = vars[name.trim()];
    return v && v.trim() ? v : whole;
  });
}
function projectVarDefaults(p: Project | null): Record<string, string> {
  const today = todayStr();
  if (!p) return { "日期": today, "月份": today.slice(0, 7), "周起始日": mondayStr() };
  return {
    "产品名": p.name, "项目名": p.name, "定位": p.positioning,
    "目标客户": p.targetCustomer, "目标市场": p.targetMarket,
    "定价模式": p.pricingModel,
    "价格": p.priceAmount !== null ? fmtMoney(p.priceAmount, p.priceCurrency) : p.pricingModel,
    "币种": p.priceCurrency, "网站": p.websiteUrl,
    "收款方案": PAY_LABEL[p.paymentRoute] ?? p.paymentRoute,
    "月目标": p.monthlyGoal, "日期": today,
    "月份": today.slice(0, 7), "周起始日": mondayStr(),
  };
}

function useWsMutation<TArgs>(fn: (a: TArgs) => Promise<unknown>,
  notify: (m: string) => void, ok: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => { notify(ok); qc.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (e) => notify(errMsg(e)),
  });
}
function NeedProject(props: { what: string }) {
  const { navigateHash } = useLearning();
  return (
    <div className={`${card} border-dashed text-center`}>
      <p className="mx-auto max-w-xl text-[15px] leading-7 text-[var(--dim)]">
        {props.what}需要先有一个经营项目：变量预填、行动与报告都挂在项目上。
        模板与自动化蓝图可以先浏览，建好项目再回来生成。
      </p>
      <button type="button" className={`${btn} mt-3`}
        onClick={() => navigateHash("#/product/ws-overview")}
        aria-label="去经营工作台新建项目">去新建经营项目 →</button>
    </div>
  );
}

// ---------- 模板详情：变量填充 + 预览 + 复制/下载/保存 ----------
function TemplateDetail(props: {
  title: string; category: string; body: string;
  purpose?: string; instructions?: string; notes?: string; modes?: string[];
  project: Project | null; notify: (m: string) => void;
  sourceTemplateId: string; onClose: () => void;
}) {
  const defaults = useMemo(() => projectVarDefaults(props.project), [props.project]);
  const vars = useMemo(() => templateVars(props.body), [props.body]);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    for (const name of vars) v[name] = defaults[name] ?? "";
    return v;
  });
  const [saveTitle, setSaveTitle] = useState(props.title);
  const filled = fillTemplate(props.body, values);
  const missing = vars.filter((v) => !(values[v] ?? "").trim());
  // P1-7：保存为我的模板用稳定 id，重试/重复点保存更新同一条不建副本。
  const saveIdRef = useRef(crypto.randomUUID());
  const save = useWsMutation(
    (favorite: boolean) => api.saveBizTemplate({
      id: saveIdRef.current,
      projectId: props.project?.id ?? "",
      sourceTemplateId: props.sourceTemplateId,
      title: saveTitle.trim() || props.title,
      category: props.category, body: filled, favorite,
    }),
    props.notify, "已保存到「我的模板」，刷新后仍在。");
  const doCopy = async () => {
    props.notify(await copyText(filled)
      ? `已复制填充后文本${missing.length ? `（还有 ${missing.length} 个变量未填，已保留占位符）` : ""}。`
      : "复制失败，请长按/选中预览文本手动复制。");
  };
  return (
    <article className={`${card} border-[var(--accent)] lg:p-7`} aria-label={`模板详情：${props.title}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="font-display text-xl font-bold lg:text-2xl">{props.title}</h4>
        <button type="button" onClick={props.onClose} aria-label="关闭模板详情"
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">关闭</button>
      </div>
      {props.purpose && <p className="mt-2 text-[15px] leading-7">{props.purpose}</p>}
      {props.modes && props.modes.length > 0 && (
        <p className="mt-1 text-sm text-[var(--dim)]">适用模式：{props.modes.join("、")}</p>
      )}
      {props.instructions && (
        <p className="mt-2 rounded-xl bg-[var(--bg)] p-3 text-sm leading-6">
          <strong>填写说明：</strong>{props.instructions}
        </p>
      )}
      {vars.length > 0 && (
        <div className="mt-4">
          <p className="font-display font-bold">
            变量填充{props.project ? `（已用项目「${props.project.name}」预填，可改）` : "（无项目，手动填写）"}
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {vars.map((v) => (
              <label key={v} className="block text-sm font-medium">
                {v}{(values[v] ?? "").trim() ? "" : "（未填）"}
                <input aria-label={`变量${v}`} className={`${inputCls} ${(values[v] ?? "").trim() ? "" : "border-[var(--coral)]"}`}
                  value={values[v] ?? ""} placeholder={`{{${v}}}`}
                  onChange={(e) => setValues((p) => ({ ...p, [v]: e.target.value }))} />
              </label>
            ))}
          </div>
          {missing.length > 0 && (
            <p role="status" className="mt-2 text-sm font-semibold text-[var(--coral)]">
              还有 {missing.length} 个变量未填：{missing.join("、")}（预览中以占位符高亮保留）
            </p>
          )}
        </div>
      )}
      <p className="font-display mt-4 font-bold">实时预览</p>
      <pre aria-label="模板填充后预览"
        className="mt-2 max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--bg)] p-4 text-sm leading-7">
        {filled.split(/(\{\{[^{}]+\}\})/g).map((part, i) =>
          part.startsWith("{{")
            ? <mark key={i} className="rounded bg-[var(--coral)] px-1 font-semibold text-[var(--on-coral)]">{part}</mark>
            : <span key={i}>{part}</span>)}
      </pre>
      {props.notes && (
        <p className="mt-3 text-sm leading-6 text-[var(--dim)]"><strong>注意事项：</strong>{props.notes}</p>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <button type="button" className={btn} onClick={() => void doCopy()}
          aria-label="复制填充后模板文本">复制填充后文本</button>
        <button type="button" className={btnGhost}
          onClick={() => { downloadMd(props.title, filled); props.notify("Markdown 已下载。"); }}
          aria-label="下载模板 Markdown">下载 .md</button>
        {props.project ? (
          <>
            <label className="text-sm font-medium">保存为我的模板（标题可改）
              <input {...FIELDS.saveBizTemplate.title} aria-label="我的模板标题" className={`${inputCls} mt-1 w-56`}
                value={saveTitle} onChange={(e) => setSaveTitle(e.target.value)} />
            </label>
            <button type="button" className={btnGhost} disabled={save.isPending}
              onClick={() => save.mutate(false)} aria-label="保存为我的模板">
              {save.isPending ? "保存中…" : "保存为我的模板"}</button>
            <button type="button" className={btnGhost} disabled={save.isPending}
              onClick={() => save.mutate(true)} aria-label="保存为我的模板并收藏">
              保存并收藏 ★</button>
          </>
        ) : (
          <span className="text-sm text-[var(--dim)]">建经营项目后可保存为「我的模板」并自动预填变量。</span>
        )}
      </div>
    </article>
  );
}

// ---------- 模板库 + 我的模板 ----------
function TemplatesSection(props: {
  project: Project | null; mine: MyTemplate[]; notify: (m: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("全部");
  const [mode, setMode] = useState<string>("全部");
  const [favOnly, setFavOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editingMine, setEditingMine] = useState<MyTemplate | null>(null);
  const [confirmDelMine, setConfirmDelMine] = useState<string | null>(null);
  const [favs, setFavs] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem("biz-template-favs");
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch { return new Set(); }
  });
  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem("biz-template-favs", JSON.stringify([...next])); } catch { /* ignore */ }
      return next;
    });
  };
  const delMine = useWsMutation((t: MyTemplate) => api.deleteBizTemplate({ id: t.id, projectId: t.projectId }),
    props.notify, "我的模板已删除。");
  const saveMine = useWsMutation(
    (t: MyTemplate) => api.saveBizTemplate({ ...t }),
    props.notify, "我的模板已保存。");
  const q = query.trim().toLowerCase();
  const list = BIZ_TEMPLATES.filter((t) =>
    (category === "全部" || t.category === category)
    && (mode === "全部" || t.modes.includes(mode as never))
    && (!favOnly || favs.has(t.id))
    && (!q || `${t.title} ${t.category} ${t.purpose} ${t.body}`.toLowerCase().includes(q)));
  const open = BIZ_TEMPLATES.find((t) => t.id === openId) ?? null;
  return (
    <section aria-label="经营模板库">
      <h3 className="font-display text-2xl font-bold">经营模板库</h3>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        {BIZ_TEMPLATES.length} 个可直接改用的模板：搜索、按类别与业务模式筛选、收藏常用；
        打开后用当前项目自动预填变量，实时预览，复制或下载 Markdown，也可保存为「我的模板」长期编辑。
        邮件与客服模板含英文发送版与中文对照；财务合规类为要点清单，非法律/税务意见。
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1 text-sm font-medium">搜索模板
          <input aria-label="搜索经营模板" className={inputCls} value={query}
            placeholder="如：冷邮件 / 退款 / 竞品 / 复盘"
            onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="text-sm font-medium">业务模式
          <select aria-label="按业务模式筛选模板" className={`${inputCls} w-40`} value={mode}
            onChange={(e) => setMode(e.target.value)}>
            <option value="全部">全部模式</option>
            {Object.entries(MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button type="button" aria-pressed={favOnly} onClick={() => setFavOnly(!favOnly)}
          aria-label="只看收藏的模板" className={chip(favOnly)}>★ 只看收藏</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按类别筛选模板">
        {["全部", ...TEMPLATE_CATEGORIES].map((c) => (
          <button key={c} type="button" aria-pressed={category === c}
            aria-label={`筛选${c}模板`} onClick={() => setCategory(c)}
            className={chip(category === c)}>
            {c}{c !== "全部" && ` ${BIZ_TEMPLATES.filter((t) => t.category === c).length}`}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 text-sm text-[var(--dim)]">
        共 {list.length} 个模板{props.project ? ` · 当前项目「${props.project.name}」` : " · 未选项目（可浏览，保存需先建项目）"}
      </p>
      {open && (
        <div className="mt-4">
          <TemplateDetail key={`${open.id}-${props.project?.id ?? "none"}`}
            title={open.title} category={open.category} body={open.body}
            purpose={open.purpose} instructions={open.instructions} notes={open.notes}
            modes={open.modes.map((m) => MODE_LABEL[m])}
            project={props.project} notify={props.notify}
            sourceTemplateId={open.id} onClose={() => setOpenId(null)} />
        </div>
      )}
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((t: BizTemplate) => (
          <article key={t.id} className={`${card} ${openId === t.id ? "border-[var(--accent)]" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display font-bold">{t.title}</p>
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold">{t.category}</span>
            </div>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{t.purpose}</p>
            <p className="mt-1 text-xs leading-5 text-[var(--dim)]">
              适用：{t.modes.length >= 6 ? "全部模式" : t.modes.map((m) => MODE_LABEL[m]).join("、")}
              · 变量 {templateVars(t.body).length} 个
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                aria-label={`打开模板${t.title}并填充变量`}
                onClick={() => setOpenId(openId === t.id ? null : t.id)}>
                {openId === t.id ? "收起" : "打开填充"}</button>
              <button type="button" aria-pressed={favs.has(t.id)}
                aria-label={`${favs.has(t.id) ? "取消收藏" : "收藏"}模板${t.title}`}
                onClick={() => toggleFav(t.id)}
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
                {favs.has(t.id) ? "★ 已收藏" : "☆ 收藏"}</button>
              <button type="button"
                aria-label={`复制模板${t.title}原文`}
                onClick={() => void copyText(t.body).then((ok) =>
                  props.notify(ok ? `已复制「${t.title}」原文（含变量占位符）。` : "复制失败，请打开模板后手动复制。"))}
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">复制原文</button>
            </div>
          </article>
        ))}
      </div>
      {list.length === 0 && (
        <p role="status" className="mt-4 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--dim)]">
          没有匹配的模板，换个关键词或清掉筛选试试。
        </p>
      )}

      <h4 className="font-display mt-10 text-xl font-bold">我的模板（服务端保存）</h4>
      {!props.project ? (
        <p className="mt-2 text-sm leading-6 text-[var(--dim)]">
          还没有经营项目：先建项目，再把填充好的模板保存到这里编辑复用。
        </p>
      ) : props.mine.length === 0 ? (
        <p className="mt-2 text-sm leading-6 text-[var(--dim)]">
          「{props.project.name}」还没有保存的模板。打开上方任意模板填充后点「保存为我的模板」。
        </p>
      ) : (
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[...props.mine].sort((a, b) =>
            Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt).map((t) => (
            <article key={t.id} className={card}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display font-bold">{t.favorite ? "★ " : ""}{t.title}</p>
                <span className="rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs">{t.category || "未分类"}</span>
              </div>
              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-[var(--dim)]">
                {t.body.slice(0, 180)}{t.body.length > 180 ? "…" : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-label={`编辑我的模板${t.title}`}
                  onClick={() => setEditingMine({ ...t })}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">编辑</button>
                <button type="button" aria-label={`复制我的模板${t.title}`}
                  onClick={() => void copyText(t.body).then((ok) =>
                    props.notify(ok ? `已复制「${t.title}」。` : "复制失败，请编辑打开后手动复制。"))}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">复制</button>
                <button type="button" aria-label={`下载我的模板${t.title}`}
                  onClick={() => { downloadMd(t.title, t.body); props.notify("Markdown 已下载。"); }}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">下载 .md</button>
                <button type="button" aria-pressed={t.favorite}
                  aria-label={`${t.favorite ? "取消收藏" : "收藏"}我的模板${t.title}`}
                  disabled={saveMine.isPending}
                  onClick={() => saveMine.mutate({ ...t, favorite: !t.favorite })}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
                  {t.favorite ? "★ 已收藏" : "☆ 收藏"}</button>
                {confirmDelMine === t.id ? (
                  <>
                    <button type="button" aria-label={`确认删除我的模板${t.title}`}
                      disabled={delMine.isPending}
                      onClick={() => { delMine.mutate(t); setConfirmDelMine(null); }}
                      className="rounded-lg bg-[var(--coral)] px-3 py-1.5 text-sm font-semibold text-[var(--on-coral)]">确认删除</button>
                    <button type="button" aria-label="取消删除我的模板"
                      onClick={() => setConfirmDelMine(null)}
                      className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm">取消</button>
                  </>
                ) : (
                  <button type="button" aria-label={`删除我的模板${t.title}`}
                    onClick={() => setConfirmDelMine(t.id)}
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--coral)]">删除</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {editingMine && (
        <form className={`${card} mt-4 border-[var(--accent)]`} aria-label={`编辑我的模板：${editingMine.title}`}
          onSubmit={(e) => {
            e.preventDefault();
            saveMine.mutate(editingMine, { onSuccess: () => setEditingMine(null) });
          }}>
          <h5 className="font-display text-lg font-bold">编辑我的模板</h5>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">标题（重命名）
              <input {...FIELDS.saveBizTemplate.title} aria-label="我的模板标题" className={inputCls} value={editingMine.title}
                onChange={(e) => setEditingMine({ ...editingMine, title: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">类别
              <select aria-label="我的模板类别" className={inputCls} value={editingMine.category}
                onChange={(e) => setEditingMine({ ...editingMine, category: e.target.value })}>
                <option value="">未分类</option>
                {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <label className="mt-3 block text-sm font-medium">正文
            <textarea aria-label="我的模板正文" className={`${inputCls} font-mono2`} rows={14}
              value={editingMine.body}
              onChange={(e) => setEditingMine({ ...editingMine, body: e.target.value })} />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={saveMine.isPending || !editingMine.title.trim()}
              className={btn} aria-label="保存我的模板修改">
              {saveMine.isPending ? "保存中…" : "保存修改"}</button>
            <button type="button" className={btnGhost} aria-label="取消编辑我的模板"
              onClick={() => setEditingMine(null)}>取消</button>
          </div>
        </form>
      )}
    </section>
  );
}

// ---------- 自动化蓝图 + 成熟度 ----------
function AutomationSection(props: {
  project: Project | null; doneIds: Set<string>; notify: (m: string) => void;
  goActions: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(AUTOMATION_WORKFLOWS[0]?.id ?? null);
  const qc = useQueryClient();
  const setCheck = useMutation({
    mutationFn: (a: { checkId: string; done: boolean }) =>
      api.setAutomationCheck({ projectId: props.project?.id ?? "", ...a }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workspace"] }),
    onError: (e) => props.notify(errMsg(e)),
  });
  const level = maturityLevel(props.doneIds);
  const nextItems = MATURITY_CHECKS.filter((c) => c.level === level + 1 && !props.doneIds.has(c.id));
  return (
    <section aria-label="自动化清单与工作流蓝图">
      <h3 className="font-display text-2xl font-bold">自动化清单与工作流蓝图</h3>
      <div role="alert" className="mt-3 rounded-2xl border border-[var(--coral)] bg-[var(--surface)] p-4">
        <p className="font-display font-bold text-[var(--coral)]">自动化红线（六条工作流通用）</p>
        <p className="mt-1 text-[15px] leading-7">
          付款、退款、法律承诺、敏感数据处理、对外发送——必须人工审批。
          AI 只出草稿，不自动承诺价格与功能；自动化先讲脚本 / API / Webhook / 定时任务 / MCP，
          跨系统编排工具只作选修并评估权限与维护成本。
        </p>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {AUTOMATION_WORKFLOWS.map((w) => (
          <article key={w.id} className={`${card} ${openId === w.id ? "border-[var(--accent)] lg:col-span-2" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-lg font-bold">{w.name}</p>
              <button type="button" aria-expanded={openId === w.id}
                aria-label={`${openId === w.id ? "收起" : "展开"}${w.name}蓝图`}
                onClick={() => setOpenId(openId === w.id ? null : w.id)}
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
                {openId === w.id ? "收起" : "展开蓝图"}</button>
            </div>
            <p className="mt-1 text-[15px] leading-7">{w.goal}</p>
            <p className="mt-1 text-sm text-[var(--dim)]">触发：{w.trigger}</p>
            {openId === w.id && (
              <div className="mt-3 grid gap-4 text-sm leading-7 md:grid-cols-2">
                {([
                  ["输入", w.inputs], ["步骤（脚本/API/Webhook/定时/MCP/AI 草稿）", w.steps],
                  ["输出", w.outputs], ["人工审批点", w.approvals],
                  ["失败处理", w.failures], ["权限与数据边界", w.boundaries],
                  ["验收标准", w.acceptance],
                ] as const).map(([label, items]) => (
                  <div key={label}>
                    <p className="font-display font-bold">{label}</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5">
                      {items.map((x) => <li key={x}>{x}</li>)}
                    </ul>
                  </div>
                ))}
                <div>
                  <p className="font-display font-bold">最小实现</p>
                  <p className="mt-1">{w.minimal}</p>
                  <p className="font-display mt-3 font-bold">进阶实现</p>
                  <p className="mt-1">{w.advanced}</p>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>

      <h4 className="font-display mt-10 text-xl font-bold">自动化成熟度自检</h4>
      {!props.project ? (
        <div className="mt-3"><NeedProject what="成熟度打卡" /></div>
      ) : (
        <>
          <div className={`${card} mt-3 border-[var(--accent)]`} role="status" aria-label="当前自动化成熟度等级">
            <p className="font-display text-xl font-bold">
              当前等级：{MATURITY_LEVELS[level]?.name}（{props.doneIds.size}/{MATURITY_CHECKS.length} 项）
            </p>
            <p className="mt-1 text-[15px] leading-7 text-[var(--dim)]">{MATURITY_LEVELS[level]?.desc}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              {MATURITY_LEVELS.map((l) => (
                <div key={l.level}
                  className={`rounded-xl p-3 text-sm ${l.level === level
                    ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
                    : l.level < level ? "bg-[var(--accent-soft)]" : "bg-[var(--bg)]"}`}>
                  <p className="font-display font-bold">{l.name}</p>
                  <p className="mt-0.5 leading-6">{l.desc}</p>
                </div>
              ))}
            </div>
            {level < 3 ? (
              <p className="mt-3 text-[15px] leading-7">
                下一步升到 {MATURITY_LEVELS[level + 1]?.name} 还差：
                {nextItems.map((c) => c.label.split("：")[0]).join("、")}。
                <button type="button" onClick={props.goActions}
                  aria-label="去行动清单一键生成自动化待办"
                  className="ml-2 font-semibold text-[var(--accent)] underline">
                  一键生成行动 →</button>
              </p>
            ) : (
              <p className="mt-3 text-[15px] font-semibold">已达 L3：保持演练与轮换，人只处理异常与审批。</p>
            )}
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {[1, 2, 3].map((l) => (
              <div key={l} className={card}>
                <p className="font-display font-bold">{MATURITY_LEVELS[l]?.name} 清单</p>
                <ul className="mt-2 space-y-2">
                  {MATURITY_CHECKS.filter((c) => c.level === l).map((c) => (
                    <li key={c.id}>
                      <label className="flex cursor-pointer items-start gap-2 text-sm leading-6">
                        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0"
                          aria-label={`自动化成熟度：${c.label}`}
                          checked={props.doneIds.has(c.id)}
                          disabled={setCheck.isPending}
                          onChange={(e) => setCheck.mutate({ checkId: c.id, done: e.target.checked })} />
                        <span>
                          <span className={props.doneIds.has(c.id) ? "line-through opacity-70" : ""}>{c.label}</span>
                          <span className="block text-xs text-[var(--dim)]">{c.hint}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-5 text-[var(--dim)]">
            打卡按项目服务端保存，与学习清单完全分开，不计入任何学习进度分母。
          </p>
        </>
      )}
    </section>
  );
}

// ---------- 行动清单 ----------
const ACTION_SOURCE_LABEL: Record<string, string> = {
  manual: "手动", crm: "CRM 跟进", renewal: "工具续费", experiment: "实验结论",
  weekly: "周复盘", automation: "自动化", plan90: "90 天计划",
  budget: "预算", competitor: "竞品",
};
const ACTION_MODULE_HASH: Record<string, string> = {
  crm: "#/product/ws-crm", tools: "#/product/ws-tools",
  experiments: "#/product/ws-experiments", weekly: "#/product/ws-weekly",
  competitors: "#/product/ws-competitors", overview: "#/product/ws-overview",
  automation: "#/product/tpl-automation", plan90: "#/product/ops-plan90",
  templates: "#/product/tpl-templates",
};
interface GeneratedAction {
  source: BizAction["source"]; sourceKey: string; title: string;
  priority: BizAction["priority"]; dueDate: string; module: string; notes: string;
}
export function generateActions(
  data: Workspace, project: Project, checks: Map<string, boolean>,
  automationDone: Set<string>,
): GeneratedAction[] {
  const today = todayStr();
  const mine = <T extends { projectId: string }>(rows: T[]) =>
    rows.filter((r) => r.projectId === project.id);
  const out: GeneratedAction[] = [];
  for (const c of mine(data.contacts)) {
    if (c.nextFollowUp && c.nextFollowUp <= today && c.stage !== "won" && c.stage !== "lost") {
      out.push({
        source: "crm", sourceKey: `crm:${c.id}:${c.nextFollowUp}`,
        title: `${c.nextFollowUp < today ? "逾期跟进" : "今日跟进"}：${c.name}${c.company ? `（${c.company}）` : ""}`,
        priority: c.nextFollowUp < today ? "high" : "medium",
        dueDate: today, module: "crm",
        notes: `原定 ${c.nextFollowUp}，阶段 ${c.stage}。联系后更新 CRM 下次跟进日。`,
      });
    }
  }
  for (const t of mine(data.tools)) {
    if (t.status === "stopped" || !t.renewalDate) continue;
    const days = Math.round((Date.parse(`${t.renewalDate}T00:00:00`)
      - Date.parse(`${today}T00:00:00`)) / 86400000);
    if (days <= 30) {
      out.push({
        source: "renewal", sourceKey: `renewal:${t.id}:${t.renewalDate}`,
        title: `工具续费确认：${t.name}（${t.renewalDate}${days < 0 ? "，已过期" : days === 0 ? "，今天" : `，${days} 天后`}）`,
        priority: days <= 7 ? "high" : "medium",
        dueDate: days < 0 ? today : t.renewalDate, module: "tools",
        notes: `成本 ${fmtMoney(t.cost, t.currency)}。续费前确认还在用，不用就停。`,
      });
    }
  }
  for (const e of mine(data.experiments)) {
    if ((e.status === "done" || e.status === "stopped") && !e.conclusion) {
      out.push({
        source: "experiment", sourceKey: `exp:${e.id}`,
        title: `补实验结论：${e.name}`,
        priority: "medium", dueDate: today, module: "experiments",
        notes: "写清继续/放大/砍掉及依据，没有结论的实验等于白花钱。",
      });
    }
  }
  const weekly = mine(data.weekly).sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  const lastWeek = weekly[weekly.length - 1];
  if (!lastWeek || lastWeek.weekStart < mondayStr()) {
    out.push({
      source: "weekly", sourceKey: `weekly:${mondayStr()}`,
      title: lastWeek ? `补周复盘（最近停在 ${lastWeek.weekStart}）` : "填第一周周复盘",
      priority: "medium", dueDate: today, module: "weekly",
      notes: "数据为 0 也记完成、问题与下周重点，月报靠它汇总。",
    });
  }
  const level = maturityLevel(automationDone);
  for (const c of MATURITY_CHECKS.filter((x) => x.level === level + 1 && !automationDone.has(x.id))) {
    out.push({
      source: "automation", sourceKey: `auto:${c.id}`,
      title: `自动化 L${level + 1}：${c.label}`,
      priority: "low", dueDate: "", module: "automation", notes: c.hint,
    });
  }
  outer: for (const phase of PLAN90) {
    for (let i = 0; i < phase.tasks.length; i += 1) {
      const checkId = `ops90-${phase.id}-${i + 1}`;
      if (!checks.get(checkId)) {
        out.push({
          source: "plan90", sourceKey: `plan90:${checkId}`,
          title: `90 天计划（${phase.days} ${phase.name}）：${phase.tasks[i] ?? ""}`,
          priority: "medium", dueDate: "", module: "plan90",
          notes: "完成后回 90 天计划打卡。",
        });
        break outer;
      }
    }
  }
  const usdMonthly = mine(data.tools).filter((t) => t.currency === "USD")
    .reduce((n, t) => n + toolMonthly(t), 0);
  const cap = project.monthlyBudgetCap ?? { lean: 50, pro: 500, auto: 1500 }[project.tier] ?? 50;
  if (usdMonthly > cap) {
    out.push({
      source: "budget", sourceKey: `budget:${today.slice(0, 7)}`,
      title: `工具超支处理：月成本 ${fmtMoney(usdMonthly)} 超预算 ${fmtMoney(cap)}`,
      priority: "high", dueDate: today, module: "tools",
      notes: "砍停用与重复订阅，或上调预算并写明理由。",
    });
  }
  if (mine(data.competitors).length < 3) {
    out.push({
      source: "competitor", sourceKey: "competitor:min3",
      title: `补竞品记录到 3–5 家（当前 ${mine(data.competitors).length} 家）`,
      priority: "low", dueDate: "", module: "competitors",
      notes: "用模板库「竞品拆解表」逐家拆，定位定价才有依据。",
    });
  }
  return out;
}

function ActionsSection(props: {
  project: Project | null; data: Workspace; rows: BizAction[];
  automationDone: Set<string>; notify: (m: string) => void;
}) {
  const { checks, navigateHash } = useLearning();
  const [filter, setFilter] = useState<"open" | "todo" | "doing" | "done" | "all">("open");
  const [editing, setEditing] = useState<BizAction | "new" | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const qc = useQueryClient();
  const generate = useMutation({
    mutationFn: () => api.addBizActions({
      projectId: props.project?.id ?? "",
      actions: props.project
        ? generateActions(props.data, props.project, checks, props.automationDone)
          .map((a) => ({ ...a, status: "todo" as const }))
        : [],
    }),
    onSuccess: (r) => {
      props.notify(r.added
        ? `已生成 ${r.added} 条行动${r.skipped ? `，跳过 ${r.skipped} 条已存在的未完成行动（去重）` : ""}。`
        : `没有新行动可生成（${r.skipped} 条已存在且未完成，已去重）。`);
      qc.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (e) => props.notify(errMsg(e)),
  });
  const save = useWsMutation(
    (a: Record<string, unknown>) => api.saveBizAction(
      { ...a, projectId: props.project?.id ?? "" } as Parameters<typeof api.saveBizAction>[0]),
    props.notify, "行动已保存。");
  const del = useWsMutation((a: BizAction) => api.deleteBizAction({ id: a.id, projectId: a.projectId }),
    props.notify, "行动已删除。");
  if (!props.project) {
    return (
      <section aria-label="行动清单">
        <h3 className="font-display text-2xl font-bold">行动清单</h3>
        <div className="mt-4"><NeedProject what="行动清单生成" /></div>
      </section>
    );
  }
  const today = todayStr();
  const open = props.rows.filter((a) => a.status !== "done");
  const overdue = open.filter((a) => a.dueDate && a.dueDate < today);
  const dueToday = open.filter((a) => a.dueDate === today);
  const priRank: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const rows = props.rows
    .filter((a) => filter === "all" ? true : filter === "open" ? a.status !== "done" : a.status === filter)
    .sort((a, b) =>
      Number(a.status === "done") - Number(b.status === "done")
      || (priRank[a.priority] ?? 1) - (priRank[b.priority] ?? 1)
      || (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
  const statusLabel: Record<string, string> = { todo: "待办", doing: "进行中", done: "完成" };
  const priLabel: Record<string, string> = { high: "高", medium: "中", low: "低" };
  return (
    <section aria-label="行动清单">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-bold">行动清单</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} disabled={generate.isPending}
            onClick={() => generate.mutate()} aria-label="从工作台数据一键生成行动">
            {generate.isPending ? "生成中…" : "一键生成行动"}</button>
          <button type="button" className={btnGhost} onClick={() => setEditing("new")}
            aria-label="手动新增行动">＋ 手动新增</button>
        </div>
      </div>
      <p className="mt-1 max-w-4xl text-[15px] leading-7 text-[var(--dim)]">
        从逾期 CRM、临近续费、实验待结论、周复盘缺失、自动化未完成项、90 天下一项、
        工具超支与竞品不足自动生成；同来源同标题未完成不重复生成。
      </p>
      <p role="status" className="mt-3 text-[15px] font-semibold">
        未完成 {open.length} 条 · 今日到期 {dueToday.length} 条
        {overdue.length > 0 && <span className="text-[var(--coral)]"> · 已逾期 {overdue.length} 条，先处理</span>}
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按行动状态筛选">
        {([["open", "未完成"], ["todo", "待办"], ["doing", "进行中"], ["done", "已完成"], ["all", "全部"]] as const)
          .map(([v, l]) => (
            <button key={v} type="button" aria-pressed={filter === v}
              aria-label={`筛选${l}行动`} onClick={() => setFilter(v)}
              className={chip(filter === v)}>{l}</button>
          ))}
      </div>
      {editing && (
        <ActionForm key={editing === "new" ? "new" : editing.id}
          action={editing === "new" ? null : editing} pending={save.isPending}
          onCancel={() => setEditing(null)}
          onSubmit={(v) => save.mutate(
            editing === "new" ? v : { ...v, id: editing.id },
            { onSuccess: () => setEditing(null) })} />
      )}
      <div className="mt-4 space-y-3">
        {rows.map((a) => {
          const isOverdue = a.status !== "done" && a.dueDate && a.dueDate < today;
          return (
            <article key={a.id}
              className={`${card} ${isOverdue ? "border-[var(--coral)]" : ""} ${a.status === "done" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className={`font-display font-bold ${a.status === "done" ? "line-through" : ""}`}>{a.title}</p>
                <span className="flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className={`rounded-full px-2.5 py-0.5 ${a.priority === "high"
                    ? "bg-[var(--coral)] text-[var(--on-coral)]" : "bg-[var(--surface2)]"}`}>
                    优先级{priLabel[a.priority] ?? a.priority}</span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5">
                    {ACTION_SOURCE_LABEL[a.source] ?? a.source} · {statusLabel[a.status] ?? a.status}</span>
                </span>
              </div>
              <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
                {a.dueDate
                  ? <span className={isOverdue ? "font-semibold text-[var(--coral)]" : ""}>
                      截止 {a.dueDate}{isOverdue ? "（已逾期）" : a.dueDate === today ? "（今天）" : ""}</span>
                  : "无截止日"}
                {a.notes && <> · {a.notes}</>}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {a.status !== "done" ? (
                  <>
                    {a.status === "todo" && (
                      <button type="button" aria-label={`开始行动：${a.title}`} disabled={save.isPending}
                        onClick={() => save.mutate({ ...a, status: "doing" })}
                        className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">开始</button>
                    )}
                    <button type="button" aria-label={`完成行动：${a.title}`} disabled={save.isPending}
                      onClick={() => save.mutate({ ...a, status: "done" })}
                      className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]">完成 ✓</button>
                  </>
                ) : (
                  <button type="button" aria-label={`重开行动：${a.title}`} disabled={save.isPending}
                    onClick={() => save.mutate({ ...a, status: "todo" })}
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">重开</button>
                )}
                {ACTION_MODULE_HASH[a.module] && (
                  <button type="button" aria-label={`去处理：${a.title}`}
                    onClick={() => navigateHash(ACTION_MODULE_HASH[a.module] ?? "#/product/ws-overview")}
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">去处理 →</button>
                )}
                <button type="button" aria-label={`编辑行动：${a.title}`}
                  onClick={() => setEditing(a)}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">编辑</button>
                {confirmDel === a.id ? (
                  <>
                    <button type="button" aria-label={`确认删除行动：${a.title}`} disabled={del.isPending}
                      onClick={() => { del.mutate(a); setConfirmDel(null); }}
                      className="rounded-lg bg-[var(--coral)] px-3 py-1.5 text-sm font-semibold text-[var(--on-coral)]">确认删除</button>
                    <button type="button" aria-label="取消删除行动" onClick={() => setConfirmDel(null)}
                      className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm">取消</button>
                  </>
                ) : (
                  <button type="button" aria-label={`删除行动：${a.title}`}
                    onClick={() => setConfirmDel(a.id)}
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--coral)]">删除</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {rows.length === 0 && !editing && (
        <div className="mt-4 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center">
          <p className="mx-auto max-w-xl text-[15px] leading-7 text-[var(--dim)]">
            {filter === "done" ? "还没有完成的行动。" : "行动清单空着。点「一键生成行动」，把工作台里到期、逾期、待补的事项变成待办。"}
          </p>
          {filter !== "done" && (
            <button type="button" className={`${btn} mt-3`} disabled={generate.isPending}
              onClick={() => generate.mutate()} aria-label="一键生成行动清单">一键生成行动</button>
          )}
        </div>
      )}
    </section>
  );
}
function ActionForm(props: {
  action: BizAction | null; pending: boolean;
  onSubmit: (v: Record<string, unknown>) => void; onCancel: () => void;
}) {
  const [title, setTitle] = useState(props.action?.title ?? "");
  const [priority, setPriority] = useState(props.action?.priority ?? "medium");
  const [dueDate, setDueDate] = useState(props.action?.dueDate ?? todayStr());
  const [status, setStatus] = useState(props.action?.status ?? "todo");
  const [notes, setNotes] = useState(props.action?.notes ?? "");
  const [error, setError] = useState("");
  // P1-7：新建行动稳定 id，失败重试不重复建；编辑时父级以记录 id 覆盖。
  const formIdRef = useRef(crypto.randomUUID());
  return (
    <form className={`${card} mt-4 border-[var(--accent)]`}
      aria-label={props.action ? "编辑行动" : "手动新增行动"}
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) { setError("请填写行动标题"); return; }
        props.onSubmit({
          id: formIdRef.current,
          title: title.trim(), priority, dueDate, status, notes,
          source: props.action?.source ?? "manual",
          sourceKey: props.action?.sourceKey ?? "",
          module: props.action?.module ?? "",
        });
      }}>
      <h4 className="font-display text-lg font-bold">{props.action ? "编辑行动" : "手动新增行动"}</h4>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium sm:col-span-2">标题 *
          <input {...FIELDS.saveBizAction.title} aria-label="行动标题" className={inputCls} value={title}
            placeholder="如：给 3 位试用用户发激活邮件"
            onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">优先级
          <select aria-label="行动优先级" className={inputCls} value={priority}
            onChange={(e) => setPriority(e.target.value as BizAction["priority"])}>
            <option value="high">高</option><option value="medium">中</option><option value="low">低</option>
          </select>
        </label>
        <label className="block text-sm font-medium">截止日
          <input aria-label="行动截止日" type="date" className={inputCls} value={dueDate}
            onChange={(e) => setDueDate(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">状态
          <select aria-label="行动状态" className={inputCls} value={status}
            onChange={(e) => setStatus(e.target.value as BizAction["status"])}>
            <option value="todo">待办</option><option value="doing">进行中</option><option value="done">完成</option>
          </select>
        </label>
        <label className="block text-sm font-medium">备注
          <input {...FIELDS.saveBizAction.notes} aria-label="行动备注" className={inputCls} value={notes}
            onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--coral)]">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" disabled={props.pending} className={btn} aria-label="保存行动">
          {props.pending ? "保存中…" : "保存行动"}</button>
        <button type="button" className={btnGhost} aria-label="取消编辑行动"
          onClick={props.onCancel}>取消</button>
      </div>
    </form>
  );
}

// ---------- 月度经营报告 ----------
function shiftMonth(month: string, delta: number): string {
  const [y = 2026, m = 1] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function ReportSection(props: {
  project: Project | null; data: Workspace; reports: BizReport[];
  automationDone: Set<string>; notify: (m: string) => void;
}) {
  const { checks, navigateHash } = useLearning();
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const saved = props.reports.find((r) => r.month === month) ?? null;
  const [doneText, setDoneText] = useState("");
  const [problems, setProblems] = useState("");
  const [nextFocus, setNextFocus] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const loadKey = `${props.project?.id ?? ""}:${month}:${saved?.id ?? ""}:${saved?.updatedAt ?? 0}`;
  useEffect(() => {
    if (loadedKey !== loadKey) {
      setLoadedKey(loadKey);
      setDoneText(saved?.doneText ?? "");
      setProblems(saved?.problems ?? "");
      setNextFocus(saved?.nextFocus ?? "");
    }
  }, [loadKey, loadedKey, saved]);
  const save = useWsMutation(
    (snapshot: string) => api.saveBizReport({
      projectId: props.project?.id ?? "", month, doneText, problems, nextFocus, snapshot,
    }),
    props.notify, "月度报告快照已保存（同月重新生成覆盖快照，编辑文本保留）。");

  const computed = useMemo(() => {
    if (!props.project) return null;
    const p = props.project;
    const mine = <T extends { projectId: string }>(rows: T[]) =>
      rows.filter((r) => r.projectId === p.id);
    const weekly = mine(props.data.weekly);
    const sumMonth = (m: string) => {
      const rows = weekly.filter((w) => w.weekStart.startsWith(m));
      const byCur = new Map<string, { revenue: number; expenses: number }>();
      for (const w of rows) {
        const cur = byCur.get(w.currency) ?? { revenue: 0, expenses: 0 };
        cur.revenue += w.revenue; cur.expenses += w.expenses;
        byCur.set(w.currency, cur);
      }
      return {
        rows, byCur,
        visits: rows.reduce((n, w) => n + w.visits, 0),
        signups: rows.reduce((n, w) => n + w.signups, 0),
        paid: rows.reduce((n, w) => n + w.paidUsers, 0),
        tickets: rows.reduce((n, w) => n + w.tickets, 0),
        posts: rows.reduce((n, w) => n + w.posts, 0),
      };
    };
    const cur = sumMonth(month);
    const prev = sumMonth(shiftMonth(month, -1));
    const primaryCur = [...cur.byCur.entries()].sort((a, b) => b[1].revenue - a[1].revenue)[0]?.[0]
      ?? weekly[weekly.length - 1]?.currency ?? "USD";
    const curMoney = cur.byCur.get(primaryCur) ?? { revenue: 0, expenses: 0 };
    const prevMoney = prev.byCur.get(primaryCur) ?? { revenue: 0, expenses: 0 };
    const tools = mine(props.data.tools);
    const usdMonthly = tools.filter((t) => t.currency === "USD")
      .reduce((n, t) => n + toolMonthly(t), 0);
    const cap = p.monthlyBudgetCap ?? { lean: 50, pro: 500, auto: 1500 }[p.tier] ?? 50;
    const exps = mine(props.data.experiments).filter((e) =>
      (e.startDate || "").startsWith(month) || (e.endDate || "").startsWith(month));
    const expSpend = exps.reduce((n, e) => n + e.spend, 0);
    const expRevenue = exps.reduce((n, e) => n + e.revenue, 0);
    const expPaid = exps.reduce((n, e) => n + e.paid, 0);
    const byChannel = new Map<string, { spend: number; revenue: number; paid: number }>();
    for (const e of exps) {
      const k = e.channel || "未填渠道";
      const v = byChannel.get(k) ?? { spend: 0, revenue: 0, paid: 0 };
      v.spend += e.spend; v.revenue += e.revenue; v.paid += e.paid;
      byChannel.set(k, v);
    }
    const bestChannel = [...byChannel.entries()]
      .sort((a, b) => (b[1].revenue - b[1].spend) - (a[1].revenue - a[1].spend))[0] ?? null;
    const contacts = mine(props.data.contacts);
    const stageCount = (s: string) => contacts.filter((c) => c.stage === s).length;
    const pipelineAmount = contacts
      .filter((c) => c.stage !== "won" && c.stage !== "lost" && c.amount !== null)
      .reduce((n, c) => n + (c.amount ?? 0), 0);
    const wonAmount = contacts.filter((c) => c.stage === "won" && c.amount !== null)
      .reduce((n, c) => n + (c.amount ?? 0), 0);
    const competitors = mine(props.data.competitors);
    const compChanged = competitors.filter((c) => {
      const d = new Date(c.updatedAt);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` === month;
    });
    const plan90Done = PLAN90_CHECK_IDS.filter((id) => checks.get(id)).length;
    const sysDone = BIZ_SYSTEM_CHECK_IDS.filter((id) => checks.get(id)).length;
    const trend = [5, 4, 3, 2, 1, 0].map((back) => {
      const m = shiftMonth(month, -back);
      const s = sumMonth(m);
      const money = s.byCur.get(primaryCur) ?? { revenue: 0, expenses: 0 };
      return { month: m, revenue: money.revenue, net: money.revenue - money.expenses, paid: s.paid };
    });
    const missing: { text: string; hash: string; label: string }[] = [];
    if (cur.rows.length === 0) missing.push({
      text: `${month} 还没有周复盘，核心指标无法汇总`, hash: "#/product/ws-weekly", label: "去填周复盘" });
    else if (cur.rows.length < 4) missing.push({
      text: `${month} 只有 ${cur.rows.length} 周复盘（整月约 4–5 周），汇总可能不完整`,
      hash: "#/product/ws-weekly", label: "补周复盘" });
    if (prev.rows.length === 0) missing.push({
      text: `上月（${shiftMonth(month, -1)}）无周复盘，无法做环比对比`,
      hash: "#/product/ws-weekly", label: "补上月周报" });
    if (tools.length === 0) missing.push({
      text: "工具栈为空，工具成本为 0 不代表真实成本", hash: "#/product/ws-tools", label: "去记工具栈" });
    if (exps.length === 0) missing.push({
      text: "本月无获客实验记录", hash: "#/product/ws-experiments", label: "去记实验" });
    if (contacts.length === 0) missing.push({
      text: "CRM 为空，无管线数据", hash: "#/product/ws-crm", label: "去录 CRM" });
    if (competitors.length === 0) missing.push({
      text: "无竞品记录", hash: "#/product/ws-competitors", label: "去记竞品" });
    return {
      cur, prev, primaryCur, curMoney, prevMoney, usdMonthly, cap,
      exps, expSpend, expRevenue, expPaid, bestChannel,
      contacts, stageCount, pipelineAmount, wonAmount,
      competitors, compChanged, plan90Done, sysDone, trend, missing,
    };
  }, [props.project, props.data, month, checks]);

  if (!props.project || !computed) {
    return (
      <section aria-label="月度经营报告">
        <h3 className="font-display text-2xl font-bold">月度经营报告</h3>
        <div className="mt-4"><NeedProject what="月度报告生成" /></div>
      </section>
    );
  }
  const p = props.project;
  const c = computed;
  const delta = (curV: number, prevV: number) =>
    prevV === 0 ? "上月为 0/无数据" : `${curV >= prevV ? "↑" : "↓"} ${Math.abs(((curV - prevV) / prevV) * 100).toFixed(1)}%`;
  const level = maturityLevel(props.automationDone);
  const markdown = () => {
    const lines = [
      `# 月度经营报告：${p.name}（${month}）`,
      "",
      `模式：${MODE_LABEL[p.mode as keyof typeof MODE_LABEL] ?? p.mode}｜定位：${p.positioning || "（未填）"}｜本月目标：${p.monthlyGoal || "（未填）"}`,
      "",
      "## 核心指标（汇总当月周复盘）",
      `- 周复盘 ${c.cur.rows.length} 周：访问 ${c.cur.visits}（环比 ${delta(c.cur.visits, c.prev.visits)}）、注册 ${c.cur.signups}（${delta(c.cur.signups, c.prev.signups)}）、付费 ${c.cur.paid}（${delta(c.cur.paid, c.prev.paid)}）`,
      `- 收入 ${fmtMoney(c.curMoney.revenue, c.primaryCur)}（环比 ${delta(c.curMoney.revenue, c.prevMoney.revenue)}）、支出 ${fmtMoney(c.curMoney.expenses, c.primaryCur)}、净收入 ${fmtMoney(c.curMoney.revenue - c.curMoney.expenses, c.primaryCur)}`,
      `- 客服工单 ${c.cur.tickets}，发布内容 ${c.cur.posts} 篇`,
      "",
      "## 工具成本与预算",
      `- 工具月成本（USD）${fmtMoney(c.usdMonthly)} / 预算上限 ${fmtMoney(c.cap)}${c.usdMonthly > c.cap ? "（已超支）" : ""}`,
      "",
      "## 获客实验",
      `- 本月实验 ${c.exps.length} 个，花费 ${fmtMoney(c.expSpend)}，收入 ${fmtMoney(c.expRevenue)}，付费 ${c.expPaid}，CAC ${c.expPaid ? fmtMoney(c.expSpend / c.expPaid) : "—"}`,
      `- 最佳渠道：${c.bestChannel ? `${c.bestChannel[0]}（收入 ${fmtMoney(c.bestChannel[1].revenue)} / 花费 ${fmtMoney(c.bestChannel[1].spend)}）` : "无数据"}`,
      "",
      "## CRM 管线",
      `- 新线索 ${c.stageCount("new")}、已联系 ${c.stageCount("contacted")}、演示 ${c.stageCount("demo")}、谈判 ${c.stageCount("negotiating")}、成交 ${c.stageCount("won")}、流失 ${c.stageCount("lost")}`,
      `- 在谈预计金额 ${fmtMoney(pipelineAmountSafe(c))}，成交金额 ${fmtMoney(c.wonAmount)}`,
      "",
      "## 竞品变化",
      `- 竞品共 ${c.competitors.length} 家，本月新增/更新 ${c.compChanged.length} 家${c.compChanged.length ? `：${c.compChanged.map((x) => x.name).join("、")}` : ""}`,
      "",
      "## 进度",
      `- 90 天计划 ${c.plan90Done}/${PLAN90_CHECK_IDS.length}，出海经营十系统 ${c.sysDone}/${BIZ_SYSTEM_CHECK_IDS.length}，自动化成熟度 ${MATURITY_LEVELS[level]?.name}（${props.automationDone.size}/${MATURITY_CHECKS.length}）`,
      "",
      "## 本月完成", doneText || "（未填）",
      "", "## 问题", problems || "（未填）",
      "", "## 下月重点", nextFocus || "（未填）",
    ];
    if (c.missing.length) {
      lines.push("", "## 数据缺失（未造数）", ...c.missing.map((m) => `- ${m.text}`));
    }
    return lines.join("\n");
  };
  const maxTrend = Math.max(1, ...c.trend.map((t) => Math.max(t.revenue, Math.abs(t.net))));
  const stat = (label: string, value: string, sub: string) => (
    <div key={label} className={card}>
      <p className="text-xs font-semibold text-[var(--dim)]">{label}</p>
      <p className="font-display mt-1 text-xl font-bold">{value}</p>
      <p className="mt-1 text-xs leading-5 text-[var(--dim)]">{sub}</p>
    </div>
  );
  return (
    <section aria-label="月度经营报告">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold">月度经营报告</h3>
          <p className="mt-1 max-w-3xl text-[15px] leading-7 text-[var(--dim)]">
            按项目+月份汇总周复盘、实验、CRM、工具与进度；数据不足明确标缺失不造数。
            写完三段文字保存快照，可复制/下载 Markdown。
          </p>
        </div>
        <label className="text-sm font-medium">报告月份
          <input aria-label="选择报告月份" type="month" className={`${inputCls} w-44`}
            value={month} onChange={(e) => { if (e.target.value) setMonth(e.target.value); }} />
        </label>
      </div>
      <p role="status" className="mt-3 text-sm font-semibold">
        {p.name} · {month}
        {saved ? ` · 已有保存快照（${new Date(saved.updatedAt).toLocaleString("zh-CN")}）` : " · 尚未保存快照"}
      </p>
      {c.missing.length > 0 && (
        <div className="mt-3 rounded-2xl border border-dashed border-[var(--coral)] p-4" role="status">
          <p className="font-display font-bold">数据缺失项（报告按现有数据生成，不造数）</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-6">
            {c.missing.map((m) => (
              <li key={m.text} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1">{m.text}</span>
                <button type="button" aria-label={m.label}
                  onClick={() => navigateHash(m.hash)}
                  className="shrink-0 rounded-lg border border-[var(--border)] px-3 py-1 text-sm font-semibold">
                  {m.label} →</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stat("访问 / 注册 / 付费", `${c.cur.visits} / ${c.cur.signups} / ${c.cur.paid}`,
          `环比 ${delta(c.cur.visits, c.prev.visits)} / ${delta(c.cur.signups, c.prev.signups)} / ${delta(c.cur.paid, c.prev.paid)}（${c.cur.rows.length} 周汇总）`)}
        {stat("收入 / 支出 / 净收入",
          `${fmtMoney(c.curMoney.revenue, c.primaryCur)} / ${fmtMoney(c.curMoney.expenses, c.primaryCur)}`,
          `净收入 ${fmtMoney(c.curMoney.revenue - c.curMoney.expenses, c.primaryCur)} · 收入环比 ${delta(c.curMoney.revenue, c.prevMoney.revenue)}`)}
        {stat("工具成本 vs 预算", `${fmtMoney(c.usdMonthly)} / ${fmtMoney(c.cap)}`,
          c.usdMonthly > c.cap ? "已超支，去工具栈砍停用与重复" : "在预算内")}
        {stat("获客实验", `${c.exps.length} 个 · 花费 ${fmtMoney(c.expSpend)}`,
          `收入 ${fmtMoney(c.expRevenue)} · CAC ${c.expPaid ? fmtMoney(c.expSpend / c.expPaid) : "—"} · 最佳渠道 ${c.bestChannel?.[0] ?? "无数据"}`)}
        {stat("CRM 管线", `在谈 ${c.stageCount("new") + c.stageCount("contacted") + c.stageCount("demo") + c.stageCount("negotiating")} · 成交 ${c.stageCount("won")}`,
          `在谈预计 ${fmtMoney(c.pipelineAmount)} · 成交金额 ${fmtMoney(c.wonAmount)}`)}
        {stat("竞品变化", `共 ${c.competitors.length} 家 · 本月更新 ${c.compChanged.length}`,
          c.compChanged.length ? c.compChanged.map((x) => x.name).join("、") : "本月无竞品更新记录")}
        {stat("90 天 / 十系统", `${c.plan90Done}/${PLAN90_CHECK_IDS.length} · ${c.sysDone}/${BIZ_SYSTEM_CHECK_IDS.length}`,
          "打卡进度与工作台数据互补")}
        {stat("自动化成熟度", MATURITY_LEVELS[level]?.name ?? "L0",
          `${props.automationDone.size}/${MATURITY_CHECKS.length} 项打卡`)}
      </div>
      <div className={`${card} mt-4`} aria-label="近 6 个月趋势">
        <p className="font-display font-bold">近 6 个月趋势（收入 / 净收入 / 付费，币种 {c.primaryCur}）</p>
        <div className="mt-3 flex items-end gap-2 overflow-x-auto pb-1" role="img"
          aria-label={c.trend.map((t) => `${t.month} 收入 ${t.revenue} 净收入 ${t.net} 付费 ${t.paid}`).join("；")}>
          {c.trend.map((t) => (
            <div key={t.month} className="flex min-w-16 flex-1 flex-col items-center gap-1">
              <span className="text-xs font-semibold">{fmtMoney(t.revenue, c.primaryCur)}</span>
              <div className="flex h-28 items-end gap-0.5">
                <span className="w-3 rounded-t bg-[var(--accent)]" title={`收入 ${fmtMoney(t.revenue, c.primaryCur)}`}
                  style={{ height: `${Math.max(3, (t.revenue / maxTrend) * 100)}%` }} />
                <span className={`w-3 rounded-t ${t.net < 0 ? "bg-[var(--coral)]" : "bg-[var(--dim)]"}`}
                  title={`净收入 ${fmtMoney(t.net, c.primaryCur)}`}
                  style={{ height: `${Math.max(3, (Math.abs(t.net) / maxTrend) * 100)}%` }} />
              </div>
              <span className="text-xs text-[var(--dim)]">{t.month.slice(2)} · 付费 {t.paid}</span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-xs text-[var(--dim)]">
          <span className="font-semibold text-[var(--accent)]">■</span> 收入
          <span className="ml-2 font-semibold">■</span> 净收入（负数为红）
        </p>
      </div>
      <div className={`${card} mt-4`}>
        <p className="font-display font-bold">本月文字（可编辑，保存进报告快照）</p>
        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          {([
            ["本月完成", doneText, setDoneText, "对照本月目标写完成项"],
            ["问题", problems, setProblems, "最关键的问题与证据"],
            ["下月重点", nextFocus, setNextFocus, "1–3 件，写验收标准"],
          ] as const).map(([label, value, setter, ph]) => (
            <label key={label} className="block text-sm font-medium">{label}
              <textarea aria-label={`月报${label}`} className={inputCls} rows={4}
                placeholder={ph} value={value}
                onChange={(e) => setter(e.target.value)} />
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btn} disabled={save.isPending}
            onClick={() => save.mutate(markdown())} aria-label="保存月度报告快照">
            {save.isPending ? "保存中…" : saved ? "重新生成并保存快照" : "保存报告快照"}</button>
          <button type="button" className={btnGhost}
            onClick={() => void copyText(markdown()).then((ok) =>
              props.notify(ok ? "月度报告 Markdown 已复制。" : "复制失败，请下载 .md。"))}
            aria-label="复制月度报告 Markdown">复制 Markdown</button>
          <button type="button" className={btnGhost}
            onClick={() => { downloadMd(`${p.name}-${month}-月度经营报告`, markdown()); props.notify("月度报告 .md 已下载。"); }}
            aria-label="下载月度报告 Markdown">下载 .md</button>
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold" aria-label="预览月度报告 Markdown">
            预览报告 Markdown
          </summary>
          <pre aria-label="月度报告预览"
            className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--bg)] p-4 text-sm leading-7">
            {markdown()}
          </pre>
        </details>
      </div>
      {props.reports.length > 0 && (
        <div className="mt-4">
          <p className="font-display font-bold">已保存的报告快照</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...props.reports].sort((a, b) => b.month.localeCompare(a.month)).map((r) => (
              <button key={r.id} type="button" aria-pressed={r.month === month}
                aria-label={`查看${r.month}月度报告`}
                onClick={() => setMonth(r.month)} className={chip(r.month === month)}>
                {r.month}</button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
function pipelineAmountSafe(c: { pipelineAmount: number }): number { return c.pipelineAmount; }

// ---------- 根 ----------
export function BizTemplatesAutomation(props: { anchor: string | null }) {
  const { navigateHash } = useLearning();
  const ws = useQuery({ queryKey: ["workspace"], queryFn: () => api.getWorkspace({}) });
  const [notice, setNotice] = useState("");
  const [section, setSection] = useState<P2Section>(() => p2SectionFromAnchor(props.anchor));
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    try { return localStorage.getItem("biz-workspace-project"); } catch { return null; }
  });
  useEffect(() => { setSection(p2SectionFromAnchor(props.anchor)); }, [props.anchor]);
  const data = ws.data;
  const projects = useMemo(() => [...(data?.projects ?? [])]
    .sort((a, b) => Number(a.archived) - Number(b.archived) || b.updatedAt - a.updatedAt),
  [data]);
  const current = projects.find((p) => p.id === selectedId)
    ?? projects.find((p) => !p.archived) ?? projects[0] ?? null;
  const select = (id: string) => {
    setSelectedId(id);
    try { localStorage.setItem("biz-workspace-project", id); } catch { /* ignore */ }
  };
  const goSection = (s: P2Section) => {
    setSection(s);
    navigateHash(`#/product/${P2_SECTIONS.find(([k]) => k === s)?.[2] ?? "tpl-templates"}`);
  };
  if (ws.isLoading) {
    return <p role="status" className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--dim)]">
      正在加载模板与自动化…
    </p>;
  }
  if (ws.isError || !data) {
    return (
      <div role="alert" className="rounded-2xl border border-dashed border-[var(--coral)] p-6 text-center">
        <p className="text-sm font-semibold">模板与自动化加载失败</p>
        <p className="mt-1 text-sm text-[var(--dim)]">可能是网络中断，你的经营数据在服务端，不会丢。</p>
        <button type="button" onClick={() => ws.refetch()} aria-label="重试加载模板与自动化"
          className={`${btn} mt-3`}>重试加载</button>
      </div>
    );
  }
  const mine = <T extends { projectId: string }>(rows: T[]) =>
    current ? rows.filter((r) => r.projectId === current.id) : [];
  const automationDone = new Set(
    mine(data.automationChecks).filter((c) => c.done).map((c) => c.checkId));
  const openActions = mine(data.bizActions).filter((a) => a.status !== "done");
  const today = todayStr();
  const dueActions = openActions.filter((a) => a.dueDate && a.dueDate <= today).length;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold lg:text-3xl">模板与自动化</h3>
          <p className="mt-1 max-w-3xl text-[15px] leading-7 text-[var(--dim)]">
            工作台从记录数据升级为生成行动：模板填充即用、自动化蓝图照着搭、
            行动清单一键生成、月度报告自动汇总。
          </p>
        </div>
        {projects.length > 0 && current && (
          <label className="text-sm font-medium">当前项目
            <select aria-label="切换当前经营项目（模板与自动化）" value={current.id}
              onChange={(e) => select(e.target.value)}
              className="ml-2 max-w-56 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}{p.archived ? "（已归档）" : ""}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {notice && (
        <p role="status" className="mt-3 rounded-xl bg-[var(--accent-soft)] p-3 text-sm font-semibold">
          {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="关闭提示"
            className="ml-2 text-[var(--dim)]">✕</button>
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="模板与自动化子区">
        {P2_SECTIONS.map(([s, label]) => (
          <button key={s} type="button" aria-pressed={section === s}
            aria-label={`打开${label}`} onClick={() => goSection(s)}
            className={chip(section === s)}>
            {label}{s === "actions" && dueActions > 0 ? `（到期 ${dueActions}）` : ""}
          </button>
        ))}
      </div>
      <div className="mt-5" id={P2_SECTIONS.find(([s]) => s === section)?.[2]}>
        {section === "templates" ? (
          <TemplatesSection project={current} mine={mine(data.bizTemplates)} notify={setNotice} />
        ) : section === "automation" ? (
          <AutomationSection project={current} doneIds={automationDone}
            notify={setNotice} goActions={() => goSection("actions")} />
        ) : section === "actions" ? (
          <ActionsSection project={current} data={data} rows={mine(data.bizActions)}
            automationDone={automationDone} notify={setNotice} />
        ) : (
          <ReportSection project={current} data={data} reports={mine(data.bizReports)}
            automationDone={automationDone} notify={setNotice} />
        )}
      </div>
    </div>
  );
}
