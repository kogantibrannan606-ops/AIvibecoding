import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { useLearning } from "./learning";
import {
  BIZ_MODE_BY_KEY, BIZ_MODES, BIZ_SYSTEM_CHECK_IDS, BIZ_TIERS, BIZ_TOOLS,
  PLAN90, PLAN90_CHECK_IDS, type BizModeKey, type BizTierKey,
} from "./biz-ops-data";
import type { BizSection } from "./biz-ops";
import { NextSteps } from "./structure";

// P1 经营工作台 + P2 联动：用户自己的真实经营项目（项目/竞品/工具栈/实验/CRM/周复盘）。
// 数据全走服务端 biz_* 表，与学习进度分表；空状态不预填任何虚构经营数据，
// 表单占位符只是填写提示。导出格式 biz-workspace/2（兼容导入 v1），不含任何密钥。

type Workspace = ApiResponse<typeof api, "getWorkspace">;
type Project = Workspace["projects"][number];
type Competitor = Workspace["competitors"][number];
type ToolRow = Workspace["tools"][number];
type Experiment = Workspace["experiments"][number];
type Contact = Workspace["contacts"][number];
type Weekly = Workspace["weekly"][number];

export type WsModule = "overview" | "project" | "competitors" | "tools"
  | "experiments" | "crm" | "weekly" | "data";
export const WS_MODULES: [WsModule, string, string][] = [
  ["overview", "总览", "ws-overview"], ["project", "我的项目", "ws-project"],
  ["competitors", "竞品与市场", "ws-competitors"], ["tools", "工具栈与预算", "ws-tools"],
  ["experiments", "获客实验", "ws-experiments"], ["crm", "CRM 跟进", "ws-crm"],
  ["weekly", "周运营复盘", "ws-weekly"], ["data", "导出与导入", "ws-data"],
];
export function wsModuleFromAnchor(anchor: string | null): WsModule {
  const hit = WS_MODULES.find(([, , a]) => a === anchor);
  return hit ? hit[0] : "overview";
}

const STAGE_LABEL: Record<string, string> = {
  idea: "想法", validating: "验证中", mvp: "MVP", launched: "已上线",
  growing: "增长中", paused: "暂停",
};
const PAY_LABEL: Record<string, string> = {
  gateway: "支付网关", mor: "MoR 代收", platform: "平台代收", undecided: "未定",
};
const TIER_LABEL: Record<string, string> = { lean: "极简启动型", pro: "专业经营型", auto: "AI 自动化型" };
const TIER_BAND: Record<string, [number, number]> = { lean: [0, 50], pro: [50, 500], auto: [500, 1500] };
const CURRENCIES = ["USD", "CNY", "EUR", "GBP", "JPY", "HKD", "AUD", "CAD", "SGD"];
const modeName = (k: string) => BIZ_MODE_BY_KEY.get(k as BizModeKey)?.name ?? k;

const card = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5";
const chip = (active: boolean) =>
  `rounded-full px-3.5 py-2 text-sm ${active
    ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
    : "border border-[var(--border)] bg-[var(--surface)]"}`;
const btn = "rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60";
const btnGhost = "rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-60";
const inputCls = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[15px] outline-none focus:border-[var(--accent)]";

function fmtMoney(v: number | null | undefined, currency = "USD"): string {
  if (v === null || v === undefined) return "—";
  return `${currency} ${v.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}`;
}
function fmtRatio(num: number, den: number, digits = 2): string {
  if (!den) return "—";
  return (num / den).toLocaleString("zh-CN", { maximumFractionDigits: digits });
}
function fmtPct(num: number, den: number): string {
  if (!den) return "—";
  return `${((num / den) * 100).toFixed(1)}%`;
}
function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function daysUntil(date: string): number | null {
  if (!date) return null;
  const t = Date.parse(`${date}T00:00:00`);
  const n = Date.parse(`${todayStr()}T00:00:00`);
  if (Number.isNaN(t)) return null;
  return Math.round((t - n) / 86400000);
}
function mondayStr(): string {
  const d = new Date();
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "保存失败，请重试");

// ---------- 通用表单 ----------
interface Field {
  key: string; label: string;
  type?: "text" | "number" | "date" | "url" | "select" | "area" | "checkbox";
  options?: [string, string][]; required?: boolean; placeholder?: string;
  nullable?: boolean; hint?: string;
}
type FormValues = Record<string, string | boolean>;

function EntityForm(props: {
  title: string; fields: Field[]; initial: FormValues;
  submitLabel: string; pending: boolean;
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<FormValues>(props.initial);
  const [error, setError] = useState("");
  // P1-7：表单实例稳定 id 随新建提交传入，保存失败重试复用同一 id，
  // 服务端同 id 走更新不重复建；编辑已有记录时调用方以记录 id 覆盖。
  const formIdRef = useRef(crypto.randomUUID());
  const set = (k: string, v: string | boolean) => setValues((p) => ({ ...p, [k]: v }));
  const submit = () => {
    const out: Record<string, unknown> = { id: formIdRef.current };
    for (const f of props.fields) {
      const raw = values[f.key];
      if (f.type === "checkbox") { out[f.key] = raw === true; continue; }
      const s = typeof raw === "string" ? raw.trim() : "";
      if (f.required && !s) { setError(`请填写「${f.label}」`); return; }
      if (f.type === "number") {
        if (s === "") { out[f.key] = f.nullable ? null : 0; continue; }
        const n = Number(s);
        if (!Number.isFinite(n) || n < 0) { setError(`「${f.label}」应为不小于 0 的数字`); return; }
        out[f.key] = n; continue;
      }
      if (f.type === "url" && s) {
        try {
          const u = new URL(s);
          if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error();
        } catch { setError(`「${f.label}」应为 http/https 开头的完整链接`); return; }
      }
      if (f.type === "date" && s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        setError(`「${f.label}」日期格式不正确`); return;
      }
      out[f.key] = s;
    }
    setError("");
    props.onSubmit(out);
  };
  return (
    <form className={`${card} border-[var(--accent)]`} aria-label={props.title}
      onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h4 className="font-display text-lg font-bold">{props.title}</h4>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {props.fields.map((f) => (
          <label key={f.key} className={`block text-sm font-medium ${f.type === "area" ? "sm:col-span-2" : ""}`}>
            {f.label}{f.required ? " *" : ""}
            {f.type === "select" ? (
              <select aria-label={f.label} className={inputCls}
                value={String(values[f.key] ?? "")}
                onChange={(e) => set(f.key, e.target.value)}>
                {(f.options ?? []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            ) : f.type === "area" ? (
              <textarea aria-label={f.label} className={inputCls} rows={3}
                placeholder={f.placeholder} value={String(values[f.key] ?? "")}
                onChange={(e) => set(f.key, e.target.value)} />
            ) : f.type === "checkbox" ? (
              <span className="mt-1 flex items-center gap-2 py-2">
                <input type="checkbox" aria-label={f.label} className="h-5 w-5"
                  checked={values[f.key] === true}
                  onChange={(e) => set(f.key, e.target.checked)} />
                <span className="text-sm text-[var(--dim)]">{f.hint ?? ""}</span>
              </span>
            ) : (
              <input aria-label={f.label} className={inputCls}
                type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "url" ? "url" : "text"}
                min={f.type === "number" ? 0 : undefined} step={f.type === "number" ? "any" : undefined}
                placeholder={f.placeholder} value={String(values[f.key] ?? "")}
                onChange={(e) => set(f.key, e.target.value)} />
            )}
            {f.hint && f.type !== "checkbox" && (
              <span className="mt-0.5 block text-xs font-normal text-[var(--dim)]">{f.hint}</span>
            )}
          </label>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[var(--coral)]">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" disabled={props.pending} className={btn}
          aria-label={props.submitLabel}>
          {props.pending ? "保存中…" : props.submitLabel}
        </button>
        <button type="button" onClick={props.onCancel} className={btnGhost}
          aria-label="取消编辑">取消</button>
      </div>
    </form>
  );
}

function RowActions(props: {
  name: string; onEdit: () => void; onDelete: () => void; deleting: boolean;
  extra?: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <span className="flex flex-wrap items-center gap-2" role="alert">
        <span className="text-sm font-semibold">确定删除「{props.name}」？不可恢复。</span>
        <button type="button" disabled={props.deleting}
          onClick={() => { props.onDelete(); setConfirming(false); }}
          aria-label={`确认删除${props.name}`}
          className="rounded-lg bg-[var(--coral)] px-3 py-1.5 text-sm font-semibold text-[var(--on-coral)] disabled:opacity-60">
          确认删除
        </button>
        <button type="button" onClick={() => setConfirming(false)}
          aria-label="取消删除"
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm">取消</button>
      </span>
    );
  }
  return (
    <span className="flex flex-wrap gap-2">
      {props.extra}
      <button type="button" onClick={props.onEdit} aria-label={`编辑${props.name}`}
        className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">编辑</button>
      <button type="button" onClick={() => setConfirming(true)} aria-label={`删除${props.name}`}
        className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--coral)]">删除</button>
    </span>
  );
}

function EmptyModule(props: { text: string; actionLabel: string; onAction: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center">
      <p className="mx-auto max-w-xl text-[15px] leading-7 text-[var(--dim)]">{props.text}</p>
      <button type="button" onClick={props.onAction} className={`${btn} mt-3`}
        aria-label={props.actionLabel}>{props.actionLabel}</button>
    </div>
  );
}

const toForm = (row: Record<string, unknown>, fields: Field[]): FormValues => {
  const v: FormValues = {};
  for (const f of fields) {
    const raw = row[f.key];
    v[f.key] = typeof raw === "boolean" ? raw
      : raw === null || raw === undefined ? "" : String(raw);
  }
  return v;
};
const blankForm = (fields: Field[], defaults: FormValues = {}): FormValues => {
  const v: FormValues = {};
  for (const f of fields) {
    v[f.key] = defaults[f.key] ?? (f.type === "checkbox" ? false
      : f.type === "select" ? (f.options?.[0]?.[0] ?? "") : "");
  }
  return v;
};

// ---------- 字段配置 ----------
const curOpts: [string, string][] = CURRENCIES.map((c) => [c, c]);
const PROJECT_FIELDS: Field[] = [
  { key: "name", label: "项目名", required: true, placeholder: "如：给独立开发者的发票助手（填写提示，不是示例数据）" },
  { key: "mode", label: "业务模式", type: "select", options: BIZ_MODES.map((m) => [m.key, m.name]) },
  { key: "tier", label: "工具档位（预算带）", type: "select",
    options: BIZ_TIERS.map((t) => [t.key, `${t.name} · ${t.budget}`]) },
  { key: "stage", label: "当前阶段", type: "select",
    options: Object.entries(STAGE_LABEL) },
  { key: "positioning", label: "一句话定位", placeholder: "给谁、解决什么、凭什么选你" },
  { key: "targetCustomer", label: "目标客户", placeholder: "如：海外独立开发者 / 中小外贸企业" },
  { key: "targetMarket", label: "目标市场 / 国家", placeholder: "如：美国、欧洲、全球英语市场" },
  { key: "productForm", label: "产品形态", placeholder: "如：SaaS / 数字模板 / 独立站实物 / 服务" },
  { key: "pricingModel", label: "定价模式", placeholder: "如：月订阅 / 一次性 / 项目费+维护费" },
  { key: "priceAmount", label: "价格（金额）", type: "number", nullable: true },
  { key: "priceCurrency", label: "价格币种", type: "select", options: curOpts },
  { key: "websiteUrl", label: "网站 / 落地页 URL", type: "url", placeholder: "https://…" },
  { key: "paymentRoute", label: "收款方案", type: "select", options: Object.entries(PAY_LABEL) },
  { key: "monthlyGoal", label: "本月目标", placeholder: "如：拿到 10 个付费用户 / 跑通第一笔真实收款" },
  { key: "monthlyBudgetCap", label: "工具月预算上限（USD，可空=按档位带上限）", type: "number", nullable: true },
  { key: "notes", label: "备注", type: "area" },
  { key: "archived", label: "已归档", type: "checkbox", hint: "归档后仍保留数据，可随时取消" },
];
const COMPETITOR_FIELDS: Field[] = [
  { key: "name", label: "竞品名", required: true },
  { key: "url", label: "URL", type: "url", placeholder: "https://…" },
  { key: "positioning", label: "定位" },
  { key: "targetCustomer", label: "目标客户" },
  { key: "pricing", label: "定价", placeholder: "如：USD 19/月起，年付 8 折" },
  { key: "channels", label: "获客渠道", placeholder: "如：SEO / Product Hunt / 社区" },
  { key: "threat", label: "威胁等级", type: "select",
    options: [["high", "高"], ["medium", "中"], ["low", "低"]] },
  { key: "lastChecked", label: "最近查看日期", type: "date" },
  { key: "strengths", label: "优势", type: "area" },
  { key: "weaknesses", label: "弱点 / 差评关键词", type: "area" },
  { key: "takeaways", label: "可借鉴点 / 我的切入点", type: "area" },
];
const TOOL_FIELDS: Field[] = [
  { key: "name", label: "工具名", required: true },
  { key: "area", label: "环节", placeholder: "如：获客 / 支付 / 客服 / 财务" },
  { key: "tier", label: "档位", type: "select", options: Object.entries(TIER_LABEL) },
  { key: "cost", label: "成本（金额）", type: "number" },
  { key: "currency", label: "币种", type: "select", options: curOpts },
  { key: "cycle", label: "计费周期", type: "select",
    options: [["monthly", "月付"], ["yearly", "年付（折月计入）"], ["oneoff", "一次性（单列）"], ["free", "免费"]] },
  { key: "renewalDate", label: "续费日", type: "date" },
  { key: "necessity", label: "必备程度", type: "select",
    options: [["essential", "必备"], ["common", "常用"], ["advanced", "进阶"], ["optional", "选修"]] },
  { key: "status", label: "状态", type: "select",
    options: [["active", "在用"], ["trial", "试用"], ["stopped", "停用（不计成本）"]] },
  { key: "alternative", label: "替代方案" },
];
const EXPERIMENT_FIELDS: Field[] = [
  { key: "name", label: "实验名", required: true, placeholder: "如：Reddit 社区帖引流到落地页" },
  { key: "channel", label: "渠道", placeholder: "如：SEO / 社区 / 广告 / 发布" },
  { key: "status", label: "状态", type: "select",
    options: [["planned", "计划"], ["running", "进行中"], ["done", "完成"], ["stopped", "停止"]] },
  { key: "audience", label: "目标人群" },
  { key: "link", label: "落地页 / 素材链接", type: "url", placeholder: "https://…" },
  { key: "startDate", label: "开始日期", type: "date" },
  { key: "endDate", label: "结束日期", type: "date" },
  { key: "budget", label: "预算", type: "number" },
  { key: "spend", label: "实际花费", type: "number" },
  { key: "currency", label: "币种", type: "select", options: curOpts },
  { key: "impressions", label: "曝光", type: "number" },
  { key: "clicks", label: "点击", type: "number" },
  { key: "signups", label: "注册 / 线索", type: "number" },
  { key: "paid", label: "付费人数", type: "number" },
  { key: "revenue", label: "收入", type: "number" },
  { key: "hypothesis", label: "假设", type: "area", placeholder: "如：如果在 X 社区发解决 Y 的帖子，注册转化率能到 Z" },
  { key: "conclusion", label: "结论", type: "area" },
  { key: "nextStep", label: "下一步", type: "area" },
];
const CONTACT_FIELDS: Field[] = [
  { key: "name", label: "联系人 / 名称", required: true },
  { key: "company", label: "公司" },
  { key: "type", label: "类型", type: "select",
    options: [["lead", "线索"], ["trial", "试用"], ["customer", "客户"], ["partner", "合作伙伴"]] },
  { key: "stage", label: "阶段", type: "select",
    options: [["new", "新线索"], ["contacted", "已联系"], ["demo", "演示"], ["negotiating", "谈判"], ["won", "成交"], ["lost", "流失"]] },
  { key: "source", label: "来源渠道" },
  { key: "country", label: "国家" },
  { key: "amount", label: "预计金额", type: "number", nullable: true },
  { key: "currency", label: "币种", type: "select", options: curOpts },
  { key: "nextFollowUp", label: "下次跟进日期", type: "date" },
  { key: "lastContact", label: "最近联系日期", type: "date" },
  { key: "notes", label: "备注（不要存密码、支付卡、身份证件等敏感信息）", type: "area" },
];
const WEEKLY_FIELDS: Field[] = [
  { key: "weekStart", label: "周起始日（建议周一）", type: "date", required: true },
  { key: "currency", label: "币种（本周统一）", type: "select", options: curOpts },
  { key: "visits", label: "访问", type: "number" },
  { key: "signups", label: "注册", type: "number" },
  { key: "paidUsers", label: "付费用户", type: "number" },
  { key: "revenue", label: "收入", type: "number" },
  { key: "expenses", label: "支出", type: "number" },
  { key: "tickets", label: "客服工单", type: "number" },
  { key: "posts", label: "发布内容数", type: "number" },
  { key: "doneText", label: "本周完成", type: "area" },
  { key: "problems", label: "问题", type: "area" },
  { key: "nextFocus", label: "下周重点", type: "area" },
];

interface ModuleProps { project: Project; notify: (m: string) => void }
function useWsMutation<TArgs>(fn: (a: TArgs) => Promise<unknown>, notify: (m: string) => void, ok: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => { notify(ok); qc.invalidateQueries({ queryKey: ["workspace"] }); },
    onError: (e) => notify(errMsg(e)),
  });
}

// ---------- 竞品 ----------
function CompetitorsModule(props: ModuleProps & { rows: Competitor[] }) {
  const [editing, setEditing] = useState<Competitor | "new" | null>(null);
  const [sort, setSort] = useState<"threat" | "date" | "name">("threat");
  const save = useWsMutation(
    (v: Record<string, unknown>) => api.saveCompetitor(
      { ...v, projectId: props.project.id } as Parameters<typeof api.saveCompetitor>[0]),
    props.notify, "竞品已保存。");
  const del = useWsMutation((id: string) => api.deleteCompetitor({ id, projectId: props.project.id }), props.notify, "竞品已删除。");
  const threatRank: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const rows = [...props.rows].sort((a, b) =>
    sort === "threat" ? (threatRank[a.threat] ?? 1) - (threatRank[b.threat] ?? 1)
      : sort === "date" ? (b.lastChecked || "").localeCompare(a.lastChecked || "")
        : a.name.localeCompare(b.name));
  return (
    <section aria-label="竞品与市场记录">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-bold">竞品与市场</h3>
        <div className="flex flex-wrap gap-2">
          <label className="text-sm">排序
            <select aria-label="竞品排序" className="ml-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5"
              value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="threat">按威胁等级</option>
              <option value="date">按最近查看</option>
              <option value="name">按名称</option>
            </select>
          </label>
          <button type="button" className={btn} onClick={() => setEditing("new")}
            aria-label="新增竞品">＋ 新增竞品</button>
        </div>
      </div>
      <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
        对照出海经营系统 1「市场研究」：竞品、定价、渠道、差评弱点与你的切入点，一家一行持续更新。
      </p>
      {editing && (
        <div className="mt-4">
          <EntityForm key={`${props.project.id}:${editing === "new" ? "new" : editing.id}`}
          title={editing === "new" ? "新增竞品" : `编辑竞品：${editing.name}`}
            fields={COMPETITOR_FIELDS}
            initial={editing === "new"
              ? blankForm(COMPETITOR_FIELDS, { lastChecked: todayStr() })
              : toForm(editing as unknown as Record<string, unknown>, COMPETITOR_FIELDS)}
            submitLabel="保存竞品" pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(v) => save.mutate(
              editing === "new" ? v : { ...v, id: editing.id },
              { onSuccess: () => setEditing(null) })} />
        </div>
      )}
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {rows.map((r) => (
          <article key={r.id} className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-lg font-bold">{r.name}</p>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.threat === "high"
                ? "bg-[var(--coral)] text-[var(--on-coral)]"
                : "bg-[var(--surface2)]"}`}>
                威胁{r.threat === "high" ? "高" : r.threat === "low" ? "低" : "中"}
              </span>
            </div>
            <dl className="mt-2 space-y-1 text-sm leading-6">
              {r.positioning && <div><dt className="inline font-semibold">定位：</dt><dd className="inline">{r.positioning}</dd></div>}
              {r.targetCustomer && <div><dt className="inline font-semibold">目标客户：</dt><dd className="inline">{r.targetCustomer}</dd></div>}
              {r.pricing && <div><dt className="inline font-semibold">定价：</dt><dd className="inline">{r.pricing}</dd></div>}
              {r.channels && <div><dt className="inline font-semibold">获客渠道：</dt><dd className="inline">{r.channels}</dd></div>}
              {r.strengths && <div><dt className="inline font-semibold">优势：</dt><dd className="inline">{r.strengths}</dd></div>}
              {r.weaknesses && <div><dt className="inline font-semibold">弱点：</dt><dd className="inline">{r.weaknesses}</dd></div>}
              {r.takeaways && <div><dt className="inline font-semibold">可借鉴 / 切入点：</dt><dd className="inline">{r.takeaways}</dd></div>}
            </dl>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--dim)]">
                {r.lastChecked ? `最近查看 ${r.lastChecked}` : "未记录查看日期"}
                {r.url && <> · <a href={r.url} target="_blank" rel="noreferrer"
                  aria-label={`${r.name} 官网（新窗口）`}
                  className="font-semibold text-[var(--accent)] underline">官网 →</a></>}
              </span>
              <RowActions name={r.name} deleting={del.isPending}
                onEdit={() => setEditing(r)} onDelete={() => del.mutate(r.id)} />
            </div>
          </article>
        ))}
      </div>
      {rows.length === 0 && !editing && (
        <div className="mt-4">
          <EmptyModule text="还没有竞品记录。先记 3–5 家最直接的竞品：定价、渠道、差评弱点和你的切入点，定位才有依据。"
            actionLabel="新增第一家竞品" onAction={() => setEditing("new")} />
        </div>
      )}
    </section>
  );
}

// ---------- 工具栈与预算 ----------
export function toolMonthly(t: ToolRow): number {
  if (t.status === "stopped" || t.cycle === "free" || t.cycle === "oneoff") return 0;
  return t.cycle === "yearly" ? t.cost / 12 : t.cost;
}
const TIER_PRESET: Record<BizTierKey, string[]> = {
  lean: ["Google Trends", "Google Search Console", "Cloudflare", "Notion / 文档库", "Paddle"],
  pro: ["Google Trends", "Google Search Console", "Cloudflare", "Resend", "Brevo / MailerLite",
    "HubSpot CRM", "Crisp / Help Scout", "Paddle", "Airwallex（空中云汇）", "Notion / 文档库",
    "Plausible / PostHog", "Sentry"],
  auto: ["Google Search Console", "Ahrefs / Semrush（二选一）", "Cloudflare", "Resend",
    "Brevo / MailerLite", "HubSpot CRM", "Intercom", "Stripe Managed Payments",
    "Airwallex（空中云汇）", "Notion / 文档库", "Xero / QuickBooks / Zoho Books",
    "Plausible / PostHog", "Sentry"],
};
function ToolsModule(props: ModuleProps & { rows: ToolRow[]; goTools: () => void }) {
  const [editing, setEditing] = useState<ToolRow | "new" | null>(null);
  const save = useWsMutation(
    (v: Record<string, unknown>) => api.saveTool(
      { ...v, projectId: props.project.id } as Parameters<typeof api.saveTool>[0]),
    props.notify, "工具已保存。");
  const del = useWsMutation((id: string) => api.deleteTool({ id, projectId: props.project.id }), props.notify, "工具已删除。");
  const qc = useQueryClient();
  const preset = useMutation({
    mutationFn: () => {
      const tier = props.project.tier as BizTierKey;
      const tools = (TIER_PRESET[tier] ?? []).map((name) => {
        const meta = BIZ_TOOLS.find((t) => t.name === name);
        return {
          name, area: meta?.role ?? "", tier,
          cost: 0, currency: "USD" as const,
          cycle: meta?.costType === "免费" ? "free" as const : "monthly" as const,
          renewalDate: "",
          necessity: meta?.necessity === "必备" ? "essential" as const
            : meta?.necessity === "进阶" ? "advanced" as const
              : meta?.necessity === "选修" ? "optional" as const : "common" as const,
          alternative: meta?.alternative ?? "", status: "active" as const,
        };
      });
      return api.addWorkspaceTools({ projectId: props.project.id, tools });
    },
    onSuccess: (r) => {
      props.notify(`已带入 ${r.added} 个工具${r.skipped ? `，跳过 ${r.skipped} 个已有` : ""}。成本默认为 0，请按实际账单逐项填写后汇总才准确。`);
      qc.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (e) => props.notify(errMsg(e)),
  });
  const byCurrency = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of props.rows) m.set(t.currency, (m.get(t.currency) ?? 0) + toolMonthly(t));
    return [...m.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  }, [props.rows]);
  const usdMonthly = byCurrency.find(([c]) => c === "USD")?.[1] ?? 0;
  const band = TIER_BAND[props.project.tier] ?? [0, 50];
  const cap = props.project.monthlyBudgetCap ?? band[1];
  const over = usdMonthly > cap;
  const oneoffs = props.rows.filter((t) => t.cycle === "oneoff" && t.status !== "stopped");
  const renewals = props.rows
    .filter((t) => t.status !== "stopped" && t.renewalDate)
    .map((t) => ({ t, days: daysUntil(t.renewalDate) }))
    .filter((x) => x.days !== null && x.days <= 30)
    .sort((a, b) => (a.days ?? 0) - (b.days ?? 0));
  const statusLabel: Record<string, string> = { active: "在用", trial: "试用", stopped: "停用" };
  const cycleLabel: Record<string, string> = { monthly: "月付", yearly: "年付", oneoff: "一次性", free: "免费" };
  return (
    <section aria-label="我的工具栈与预算">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-bold">工具栈与预算</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} disabled={preset.isPending}
            onClick={() => preset.mutate()}
            aria-label={`从${TIER_LABEL[props.project.tier]}组合一键带入工具`}>
            {preset.isPending ? "带入中…" : `一键带入${TIER_LABEL[props.project.tier]}组合`}
          </button>
          <button type="button" className={btn} onClick={() => setEditing("new")}
            aria-label="手动添加工具">＋ 添加工具</button>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={card}>
          <p className="text-xs font-semibold text-[var(--dim)]">月度等效成本（在用+试用，年付折月）</p>
          {byCurrency.length === 0
            ? <p className="font-display mt-1 text-2xl font-bold">USD 0</p>
            : byCurrency.map(([c, v]) => (
              <p key={c} className="font-display mt-1 text-xl font-bold">{fmtMoney(v, c)}<span className="text-sm font-normal text-[var(--dim)]"> /月</span></p>
            ))}
          <p className="mt-1 text-xs leading-5 text-[var(--dim)]">
            年化 {byCurrency.length ? byCurrency.map(([c, v]) => fmtMoney(v * 12, c)).join(" · ") : "USD 0"}
            ；多币种分开汇总，不做汇率换算。
          </p>
        </div>
        <div className={`${card} ${over ? "border-[var(--coral)]" : ""}`}>
          <p className="text-xs font-semibold text-[var(--dim)]">预算带对比（{TIER_LABEL[props.project.tier]}）</p>
          <p className="font-display mt-1 text-2xl font-bold">{fmtMoney(usdMonthly)}<span className="text-sm font-normal text-[var(--dim)]"> / 上限 {fmtMoney(cap)}</span></p>
          <p role="status" className={`mt-1 text-sm font-semibold ${over ? "text-[var(--coral)]" : ""}`}>
            {over ? `已超支 ${fmtMoney(usdMonthly - cap)}/月，先砍停用与重复工具`
              : `在预算内，还剩 ${fmtMoney(cap - usdMonthly)}/月（档位带 ${band[0]}–${band[1]} 美元/月）`}
          </p>
          <button type="button" onClick={props.goTools}
            aria-label="查看三档工具组合与预算说明"
            className="mt-1 text-sm font-semibold text-[var(--accent)] underline">三档组合说明 →</button>
        </div>
        <div className={card}>
          <p className="text-xs font-semibold text-[var(--dim)]">一次性费用（单列，不混入月成本）</p>
          {oneoffs.length === 0
            ? <p className="mt-1 text-sm text-[var(--dim)]">暂无</p>
            : oneoffs.map((t) => (
              <p key={t.id} className="mt-1 text-sm">{t.name}：{fmtMoney(t.cost, t.currency)}</p>
            ))}
        </div>
        <div className={card}>
          <p className="text-xs font-semibold text-[var(--dim)]">30 天内续费</p>
          {renewals.length === 0
            ? <p className="mt-1 text-sm text-[var(--dim)]">暂无临近续费（填了续费日的工具会出现在这里）</p>
            : renewals.map(({ t, days }) => (
              <p key={t.id} className={`mt-1 text-sm ${(days ?? 0) < 0 ? "font-semibold text-[var(--coral)]" : ""}`}>
                {t.name}：{t.renewalDate}（{(days ?? 0) < 0 ? `已过 ${-(days ?? 0)} 天` : days === 0 ? "今天" : `${days} 天后`}）· {fmtMoney(t.cost, t.currency)}
              </p>
            ))}
        </div>
      </div>
      {editing && (
        <div className="mt-4">
          <EntityForm key={`${props.project.id}:${editing === "new" ? "new" : editing.id}`}
          title={editing === "new" ? "添加工具" : `编辑工具：${editing.name}`}
            fields={TOOL_FIELDS}
            initial={editing === "new"
              ? blankForm(TOOL_FIELDS, { tier: props.project.tier, currency: "USD" })
              : toForm(editing as unknown as Record<string, unknown>, TOOL_FIELDS)}
            submitLabel="保存工具" pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(v) => save.mutate(
              editing === "new" ? v : { ...v, id: editing.id },
              { onSuccess: () => setEditing(null) })} />
        </div>
      )}
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {props.rows.map((t) => (
          <article key={t.id} className={`${card} ${t.status === "stopped" ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display font-bold">{t.name}</p>
              <span className="rounded bg-[var(--surface2)] px-1.5 py-0.5 text-xs">
                {statusLabel[t.status] ?? t.status} · {cycleLabel[t.cycle] ?? t.cycle}
              </span>
            </div>
            <p className="mt-1 text-sm leading-6">
              {t.area && <>{t.area}<br /></>}
              成本 {fmtMoney(t.cost, t.currency)}
              {t.cycle === "yearly" && t.status !== "stopped" && <>（折月 {fmtMoney(t.cost / 12, t.currency)}）</>}
              {t.renewalDate && <> · 续费 {t.renewalDate}</>}
              {t.alternative && <><br />替代：{t.alternative}</>}
            </p>
            <div className="mt-2">
              <RowActions name={t.name} deleting={del.isPending}
                onEdit={() => setEditing(t)} onDelete={() => del.mutate(t.id)} />
            </div>
          </article>
        ))}
      </div>
      {props.rows.length === 0 && !editing && (
        <div className="mt-4">
          <EmptyModule text={`还没有工具记录。可以从「${TIER_LABEL[props.project.tier]}」组合一键带入（成本先记 0，按实际账单再填），或手动添加你正在用的工具。`}
            actionLabel="一键带入工具组合" onAction={() => preset.mutate()} />
        </div>
      )}
    </section>
  );
}

// ---------- 获客实验 ----------
const EXP_STATUS: Record<string, string> = {
  planned: "计划", running: "进行中", done: "完成", stopped: "停止",
};
function ExperimentsModule(props: ModuleProps & { rows: Experiment[] }) {
  const [editing, setEditing] = useState<Experiment | "new" | null>(null);
  const [filter, setFilter] = useState("all");
  const save = useWsMutation(
    (v: Record<string, unknown>) => api.saveExperiment(
      { ...v, projectId: props.project.id } as Parameters<typeof api.saveExperiment>[0]),
    props.notify, "实验已保存。");
  const del = useWsMutation((id: string) => api.deleteExperiment({ id, projectId: props.project.id }), props.notify, "实验已删除。");
  const rows = props.rows.filter((r) => filter === "all" || r.status === filter);
  return (
    <section aria-label="获客实验">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-bold">获客实验</h3>
        <button type="button" className={btn} onClick={() => setEditing("new")}
          aria-label="新建获客实验">＋ 新建实验</button>
      </div>
      <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
        一个渠道一个实验：假设、花费、曝光→点击→注册→付费全程记录，CTR/CPC/转化率/CAC/ROAS 自动算（分母为 0 显示 —）。
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按实验状态筛选">
        {[["all", "全部"], ...Object.entries(EXP_STATUS)].map(([v, l]) => (
          <button key={v} type="button" aria-pressed={filter === v}
            aria-label={`筛选${l}实验`} onClick={() => setFilter(v ?? "all")} className={chip(filter === v)}>
            {l}{v !== "all" && ` ${props.rows.filter((r) => r.status === v).length}`}
          </button>
        ))}
      </div>
      {editing && (
        <div className="mt-4">
          <EntityForm key={`${props.project.id}:${editing === "new" ? "new" : editing.id}`}
          title={editing === "new" ? "新建获客实验" : `编辑实验：${editing.name}`}
            fields={EXPERIMENT_FIELDS}
            initial={editing === "new"
              ? blankForm(EXPERIMENT_FIELDS, { currency: "USD", startDate: todayStr() })
              : toForm(editing as unknown as Record<string, unknown>, EXPERIMENT_FIELDS)}
            submitLabel="保存实验" pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(v) => {
              if (v.startDate && v.endDate && String(v.endDate) < String(v.startDate)) {
                props.notify("结束日期不能早于开始日期，请修正后再保存。"); return;
              }
              save.mutate(editing === "new" ? v : { ...v, id: editing.id },
                { onSuccess: () => setEditing(null) });
            }} />
        </div>
      )}
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {rows.map((r) => (
          <article key={r.id} className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-lg font-bold">{r.name}</p>
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold">
                {EXP_STATUS[r.status] ?? r.status}{r.channel ? ` · ${r.channel}` : ""}
              </span>
            </div>
            {r.hypothesis && <p className="mt-1 text-sm leading-6"><strong>假设：</strong>{r.hypothesis}</p>}
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
              {r.startDate || "—"} → {r.endDate || "—"} · 预算 {fmtMoney(r.budget, r.currency)} · 花费 {fmtMoney(r.spend, r.currency)}
              {r.audience && <> · 人群：{r.audience}</>}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
              {([
                ["曝光→点击 CTR", fmtPct(r.clicks, r.impressions)],
                ["CPC", r.clicks ? fmtMoney(r.spend / r.clicks, r.currency) : "—"],
                ["点击→注册", fmtPct(r.signups, r.clicks)],
                ["CAC（每付费）", r.paid ? fmtMoney(r.spend / r.paid, r.currency) : "—"],
                ["ROAS", fmtRatio(r.revenue, r.spend)],
              ] as const).map(([l, v]) => (
                <div key={l} className="rounded-xl bg-[var(--bg)] p-2">
                  <p className="text-xs text-[var(--dim)]">{l}</p>
                  <p className="font-display font-bold">{v}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm leading-6">
              曝光 {r.impressions.toLocaleString()} · 点击 {r.clicks.toLocaleString()} ·
              注册/线索 {r.signups.toLocaleString()} · 付费 {r.paid.toLocaleString()} ·
              收入 {fmtMoney(r.revenue, r.currency)}
            </p>
            {r.conclusion && <p className="mt-1 text-sm leading-6"><strong>结论：</strong>{r.conclusion}</p>}
            {r.nextStep && <p className="mt-1 text-sm leading-6"><strong>下一步：</strong>{r.nextStep}</p>}
            {!r.conclusion && (r.status === "done" || r.status === "stopped") && (
              <p role="status" className="mt-1 text-sm font-semibold text-[var(--coral)]">
                已结束但还没写结论——没有结论的实验等于白花钱。
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--dim)]">
                {r.link && <a href={r.link} target="_blank" rel="noreferrer"
                  aria-label={`${r.name} 落地页（新窗口）`}
                  className="font-semibold text-[var(--accent)] underline">落地页 →</a>}
              </span>
              <RowActions name={r.name} deleting={del.isPending}
                onEdit={() => setEditing(r)} onDelete={() => del.mutate(r.id)} />
            </div>
          </article>
        ))}
      </div>
      {rows.length === 0 && !editing && (
        <div className="mt-4">
          <EmptyModule text={filter === "all"
            ? "还没有获客实验。先选一个主渠道写清假设和预算，跑完必须留结论：继续、放大还是砍掉。"
            : "这个状态下暂无实验。"}
            actionLabel="新建第一个实验" onAction={() => setEditing("new")} />
        </div>
      )}
    </section>
  );
}

// ---------- CRM ----------
const CRM_STAGE: Record<string, string> = {
  new: "新线索", contacted: "已联系", demo: "演示",
  negotiating: "谈判", won: "成交", lost: "流失",
};
const CRM_TYPE: Record<string, string> = {
  lead: "线索", trial: "试用", customer: "客户", partner: "合作伙伴",
};
function CrmModule(props: ModuleProps & { rows: Contact[] }) {
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const [filter, setFilter] = useState("all");
  const save = useWsMutation(
    (v: Record<string, unknown>) => api.saveContact(
      { ...v, projectId: props.project.id } as Parameters<typeof api.saveContact>[0]),
    props.notify, "联系人已保存。");
  const del = useWsMutation((id: string) => api.deleteContact({ id, projectId: props.project.id }), props.notify, "联系人已删除。");
  const today = todayStr();
  const due = props.rows
    .filter((r) => r.nextFollowUp && r.nextFollowUp <= today && r.stage !== "won" && r.stage !== "lost")
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  const rows = props.rows.filter((r) => filter === "all" || r.stage === filter);
  return (
    <section aria-label="轻量 CRM">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-bold">CRM 跟进</h3>
        <button type="button" className={btn} onClick={() => setEditing("new")}
          aria-label="新增 CRM 联系人">＋ 新增联系人</button>
      </div>
      <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
        线索、试用、客户、合作伙伴一处跟进：阶段、预计金额、下次跟进日。不要在这里存密码、支付卡、身份证件等敏感信息。
      </p>
      <div className={`mt-4 ${card} ${due.length ? "border-[var(--coral)]" : ""}`} role="status" aria-label="今日待跟进">
        <p className="font-display font-bold">
          今日待跟进 {due.length} 个
          {due.some((r) => r.nextFollowUp < today) &&
            <span className="text-[var(--coral)]">（含逾期 {due.filter((r) => r.nextFollowUp < today).length} 个）</span>}
        </p>
        {due.length === 0
          ? <p className="mt-1 text-sm text-[var(--dim)]">没有到期跟进。给每个活跃线索排下次跟进日，别靠记忆。</p>
          : (
            <ul className="mt-2 space-y-1 text-sm leading-6">
              {due.map((r) => (
                <li key={r.id} className={r.nextFollowUp < today ? "font-semibold text-[var(--coral)]" : ""}>
                  {r.nextFollowUp < today ? "逾期" : "今天"} {r.nextFollowUp} · {r.name}
                  {r.company && `（${r.company}）`} · {CRM_STAGE[r.stage] ?? r.stage}
                  {r.amount !== null && ` · ${fmtMoney(r.amount, r.currency)}`}
                </li>
              ))}
            </ul>
          )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按 CRM 阶段筛选">
        {[["all", "全部"], ...Object.entries(CRM_STAGE)].map(([v, l]) => (
          <button key={v} type="button" aria-pressed={filter === v}
            aria-label={`筛选${l}联系人`} onClick={() => setFilter(v ?? "all")} className={chip(filter === v)}>
            {l}{v !== "all" && ` ${props.rows.filter((r) => r.stage === v).length}`}
          </button>
        ))}
      </div>
      {editing && (
        <div className="mt-4">
          <EntityForm key={`${props.project.id}:${editing === "new" ? "new" : editing.id}`}
          title={editing === "new" ? "新增联系人" : `编辑联系人：${editing.name}`}
            fields={CONTACT_FIELDS}
            initial={editing === "new"
              ? blankForm(CONTACT_FIELDS, { currency: "USD", lastContact: todayStr() })
              : toForm(editing as unknown as Record<string, unknown>, CONTACT_FIELDS)}
            submitLabel="保存联系人" pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(v) => save.mutate(
              editing === "new" ? v : { ...v, id: editing.id },
              { onSuccess: () => setEditing(null) })} />
        </div>
      )}
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((r) => {
          const overdue = r.nextFollowUp && r.nextFollowUp < today && r.stage !== "won" && r.stage !== "lost";
          const dueToday = r.nextFollowUp === today && r.stage !== "won" && r.stage !== "lost";
          return (
            <article key={r.id}
              className={`${card} ${overdue ? "border-[var(--coral)]" : dueToday ? "border-[var(--accent)]" : ""}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display font-bold">{r.name}{r.company && <span className="text-sm font-normal text-[var(--dim)]"> · {r.company}</span>}</p>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold">
                  {CRM_TYPE[r.type] ?? r.type} · {CRM_STAGE[r.stage] ?? r.stage}
                </span>
              </div>
              <p className="mt-1 text-sm leading-6">
                {r.source && <>来源 {r.source}</>}{r.country && <> · {r.country}</>}
                {r.amount !== null && <><br />预计 {fmtMoney(r.amount, r.currency)}</>}
                {r.lastContact && <><br />最近联系 {r.lastContact}</>}
                {r.nextFollowUp && (
                  <><br /><span className={overdue ? "font-semibold text-[var(--coral)]" : dueToday ? "font-semibold" : ""}>
                    下次跟进 {r.nextFollowUp}{overdue ? "（已逾期）" : dueToday ? "（今天）" : ""}
                  </span></>
                )}
              </p>
              {r.notes && <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{r.notes}</p>}
              <div className="mt-2">
                <RowActions name={r.name} deleting={del.isPending}
                  onEdit={() => setEditing(r)} onDelete={() => del.mutate(r.id)} />
              </div>
            </article>
          );
        })}
      </div>
      {rows.length === 0 && !editing && (
        <div className="mt-4">
          <EmptyModule text={filter === "all"
            ? "CRM 还空着。把现有线索、试用用户和客户录进来，每人排一个下次跟进日，报价后 2/5/10 天提醒自己。"
            : "这个阶段暂无联系人。"}
            actionLabel="新增第一个联系人" onAction={() => setEditing("new")} />
        </div>
      )}
    </section>
  );
}

// ---------- 周运营复盘 ----------
function WeeklyModule(props: ModuleProps & { rows: Weekly[] }) {
  const [editing, setEditing] = useState<Weekly | "new" | null>(null);
  const save = useWsMutation(
    (v: Record<string, unknown>) => api.saveWeekly(
      { ...v, projectId: props.project.id } as Parameters<typeof api.saveWeekly>[0]),
    props.notify, "周复盘已保存（同周自动覆盖，不重复）。");
  const del = useWsMutation((id: string) => api.deleteWeekly({ id, projectId: props.project.id }), props.notify, "周复盘已删除。");
  const rows = [...props.rows].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const wow = (cur: number, before: number | undefined) =>
    before === undefined || before === 0 ? "—"
      : `${cur >= before ? "↑" : "↓"} ${Math.abs(((cur - before) / before) * 100).toFixed(1)}%`;
  const trend = rows.slice(-12);
  const maxRev = Math.max(1, ...trend.map((r) => r.revenue));
  const maxReg = Math.max(1, ...trend.map((r) => r.signups));
  const maxPaid = Math.max(1, ...trend.map((r) => r.paidUsers));
  return (
    <section aria-label="周运营复盘">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-bold">周运营复盘</h3>
        <button type="button" className={btn} onClick={() => setEditing("new")}
          aria-label="填写本周复盘">＋ 填一周复盘</button>
      </div>
      <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
        每周一行：访问、注册、付费、收入、支出、工单、内容。自动算环比、付费转化与净收入；同一周重复填写会覆盖。
      </p>
      {last && (
        <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="最近一周核心指标">
          {([
            [`最近一周 ${last.weekStart}`, `访问 ${last.visits.toLocaleString()}`, `环比 ${wow(last.visits, prev?.visits)}`],
            ["注册 / 付费", `${last.signups} / ${last.paidUsers}`, `付费转化 ${fmtPct(last.paidUsers, last.signups)} · 注册环比 ${wow(last.signups, prev?.signups)}`],
            ["收入 / 支出", `${fmtMoney(last.revenue, last.currency)} / ${fmtMoney(last.expenses, last.currency)}`, `收入环比 ${wow(last.revenue, prev?.revenue)}`],
            ["净收入", fmtMoney(last.revenue - last.expenses, last.currency), `工单 ${last.tickets} · 内容 ${last.posts} 篇`],
          ] as const).map(([l, v, sub]) => (
            <div key={l} className={card}>
              <p className="text-xs font-semibold text-[var(--dim)]">{l}</p>
              <p className="font-display mt-1 text-xl font-bold">{v}</p>
              <p className="mt-1 text-xs leading-5 text-[var(--dim)]">{sub}</p>
            </div>
          ))}
        </div>
      )}
      {trend.length > 1 && (
        <div className={`${card} mt-4`} aria-label={`近 ${trend.length} 周趋势`}>
          <p className="font-display font-bold">近 {trend.length} 周趋势（收入 / 注册 / 付费）</p>
          <div className="mt-3 flex items-end gap-2 overflow-x-auto pb-1" role="img"
            aria-label={trend.map((r) => `${r.weekStart} 收入 ${r.revenue} 注册 ${r.signups} 付费 ${r.paidUsers}`).join("；")}>
            {trend.map((r) => (
              <div key={r.id} className="flex min-w-12 flex-1 flex-col items-center gap-1">
                <div className="flex h-28 items-end gap-0.5">
                  <span className="w-2.5 rounded-t bg-[var(--accent)]" title={`收入 ${fmtMoney(r.revenue, r.currency)}`}
                    style={{ height: `${Math.max(3, (r.revenue / maxRev) * 100)}%` }} />
                  <span className="w-2.5 rounded-t bg-[var(--coral)]" title={`注册 ${r.signups}`}
                    style={{ height: `${Math.max(3, (r.signups / maxReg) * 100)}%` }} />
                  <span className="w-2.5 rounded-t bg-[var(--dim)]" title={`付费 ${r.paidUsers}`}
                    style={{ height: `${Math.max(3, (r.paidUsers / maxPaid) * 100)}%` }} />
                </div>
                <span className="text-[11px] leading-4 text-[var(--dim)]">{r.weekStart.slice(5)}</span>
              </div>
            ))}
          </div>
          <p className="mt-1 text-xs text-[var(--dim)]">
            <span className="font-semibold text-[var(--accent)]">■</span> 收入
            <span className="ml-2 font-semibold text-[var(--coral)]">■</span> 注册
            <span className="ml-2 font-semibold">■</span> 付费用户（各按自身最大值缩放，看走势不比绝对值）
          </p>
        </div>
      )}
      {editing && (
        <div className="mt-4">
          <EntityForm key={`${props.project.id}:${editing === "new" ? "new" : editing.id}`}
          title={editing === "new" ? "填写周复盘" : `编辑周复盘：${editing.weekStart}`}
            fields={WEEKLY_FIELDS}
            initial={editing === "new"
              ? blankForm(WEEKLY_FIELDS, { weekStart: mondayStr(), currency: last?.currency ?? "USD" })
              : toForm(editing as unknown as Record<string, unknown>, WEEKLY_FIELDS)}
            submitLabel="保存周复盘" pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(v) => save.mutate(
              editing === "new" ? v : { ...v, id: editing.id },
              { onSuccess: () => setEditing(null) })} />
        </div>
      )}
      <div className="mt-4 space-y-3">
        {[...rows].reverse().slice(0, 8).map((r, i, arr) => {
          const before = rows[rows.indexOf(r) - 1];
          return (
            <article key={r.id} className={card}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display font-bold">{r.weekStart} 那周{i === 0 ? "（最近）" : ""}</p>
                <span className="text-sm font-semibold">
                  净收入 {fmtMoney(r.revenue - r.expenses, r.currency)}
                </span>
              </div>
              <p className="mt-1 text-sm leading-6">
                访问 {r.visits.toLocaleString()}（环比 {wow(r.visits, before?.visits)}）·
                注册 {r.signups}（{wow(r.signups, before?.signups)}）· 付费 {r.paidUsers}（{wow(r.paidUsers, before?.paidUsers)}）·
                付费转化 {fmtPct(r.paidUsers, r.signups)}<br />
                收入 {fmtMoney(r.revenue, r.currency)}（{wow(r.revenue, before?.revenue)}）·
                支出 {fmtMoney(r.expenses, r.currency)} · 工单 {r.tickets} · 内容 {r.posts} 篇
              </p>
              {r.doneText && <p className="mt-1 text-sm leading-6"><strong>完成：</strong>{r.doneText}</p>}
              {r.problems && <p className="mt-1 text-sm leading-6"><strong>问题：</strong>{r.problems}</p>}
              {r.nextFocus && <p className="mt-1 text-sm leading-6"><strong>下周重点：</strong>{r.nextFocus}</p>}
              <div className="mt-2">
                <RowActions name={`${r.weekStart} 周复盘`} deleting={del.isPending}
                  onEdit={() => setEditing(r)} onDelete={() => del.mutate(r.id)} />
              </div>
              {i === 3 && arr.length > 4 && (
                <p className="mt-2 text-xs text-[var(--dim)]">以上为最近 4 周，更早的周在趋势图与导出里。</p>
              )}
            </article>
          );
        })}
      </div>
      {rows.length === 0 && !editing && (
        <div className="mt-4">
          <EmptyModule text="还没有周复盘。从本周开始记：哪怕访问和收入都是 0，也把完成、问题和下周重点写下来，趋势从第一行开始。"
            actionLabel="填写第一周复盘" onAction={() => setEditing("new")} />
        </div>
      )}
    </section>
  );
}

// ---------- 项目 ----------
function ProjectForm(props: {
  project: Project | null; defaults?: FormValues; notify: (m: string) => void;
  onDone: (id: string) => void; onCancel: () => void;
}) {
  const save = useWsMutation(
    (v: Record<string, unknown>) => api.saveProject(v as Parameters<typeof api.saveProject>[0]),
    props.notify, props.project ? "项目已保存。" : "项目已创建，去总览看下一步建议。");
  return (
    <EntityForm key={props.project?.id ?? "new"} title={props.project ? `编辑项目：${props.project.name}` : "新建经营项目"}
      fields={PROJECT_FIELDS}
      initial={props.project
        ? toForm(props.project as unknown as Record<string, unknown>, PROJECT_FIELDS)
        : blankForm(PROJECT_FIELDS, { priceCurrency: "USD", ...(props.defaults ?? {}) })}
      submitLabel={props.project ? "保存项目" : "创建项目"} pending={save.isPending}
      onCancel={props.onCancel}
      onSubmit={(v) => save.mutate(
        props.project ? { ...v, id: props.project.id } : { ...v, intent: "create" },
        { onSuccess: (r) => props.onDone((r as { row: Project }).row.id) })} />
  );
}

function ProjectsModule(props: {
  projects: Project[]; current: Project; select: (id: string) => void;
  notify: (m: string) => void; defaults?: FormValues;
  counts: Map<string, string>;
}) {
  const [editing, setEditing] = useState<Project | "new" | null>(null);
  const del = useWsMutation((id: string) => api.deleteProject({ id }),
    props.notify, "项目及其全部记录已删除。");
  const archive = useWsMutation(
    (p: Project) => api.saveProject({ ...p, archived: !p.archived } as Parameters<typeof api.saveProject>[0]),
    props.notify, "项目归档状态已更新。");
  return (
    <section aria-label="我的经营项目">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl font-bold">我的项目</h3>
        <button type="button" className={btn} onClick={() => setEditing("new")}
          aria-label="新建经营项目">＋ 新建项目</button>
      </div>
      {editing && (
        <div className="mt-4">
          <ProjectForm key={editing === "new" ? "new" : editing.id}
            project={editing === "new" ? null : editing}
            defaults={props.defaults} notify={props.notify}
            onCancel={() => setEditing(null)}
            onDone={(id) => { setEditing(null); props.select(id); }} />
        </div>
      )}
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {props.projects.map((p) => (
          <article key={p.id}
            className={`${card} ${p.id === props.current.id ? "border-[var(--accent)]" : ""} ${p.archived ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-lg font-bold">
                {p.name}{p.id === props.current.id && <span className="ml-2 text-sm text-[var(--accent)]">当前项目</span>}
                {p.archived && <span className="ml-2 text-sm text-[var(--dim)]">已归档</span>}
              </p>
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold">
                {modeName(p.mode)} · {STAGE_LABEL[p.stage] ?? p.stage}
              </span>
            </div>
            <p className="mt-1 text-sm leading-6">
              {p.positioning || "（未填一句话定位）"}
              {p.targetMarket && <><br />市场：{p.targetMarket}</>}
              {p.targetCustomer && <> · 客户：{p.targetCustomer}</>}
              {p.monthlyGoal && <><br />本月目标：{p.monthlyGoal}</>}
              <br /><span className="text-[var(--dim)]">{props.counts.get(p.id) ?? ""}</span>
            </p>
            <div className="mt-3">
              <RowActions name={p.name} deleting={del.isPending}
                onEdit={() => setEditing(p)} onDelete={() => del.mutate(p.id)}
                extra={(
                  <>
                    {p.id !== props.current.id && (
                      <button type="button" onClick={() => props.select(p.id)}
                        aria-label={`切换到项目${p.name}`}
                        className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]">
                        切换到此项目
                      </button>
                    )}
                    <button type="button" disabled={archive.isPending}
                      onClick={() => archive.mutate(p)}
                      aria-label={`${p.archived ? "取消归档" : "归档"}项目${p.name}`}
                      className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-semibold">
                      {p.archived ? "取消归档" : "归档"}
                    </button>
                  </>
                )} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// ---------- 总览 ----------
function OverviewModule(props: {
  project: Project; data: Workspace; goModule: (m: WsModule) => void;
  goSection: (s: BizSection) => void;
}) {
  const { checks, navigateHash } = useLearning();
  const p = props.project;
  const mine = <T extends { projectId: string }>(rows: T[]) =>
    rows.filter((r) => r.projectId === p.id);
  const tools = mine(props.data.tools);
  const experiments = mine(props.data.experiments);
  const contacts = mine(props.data.contacts);
  const weekly = mine(props.data.weekly).sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  const competitors = mine(props.data.competitors);
  const usdMonthly = tools.filter((t) => t.currency === "USD")
    .reduce((n, t) => n + toolMonthly(t), 0);
  const band = TIER_BAND[p.tier] ?? [0, 50];
  const cap = p.monthlyBudgetCap ?? band[1];
  const month = todayStr().slice(0, 7);
  const monthExp = experiments.filter((e) =>
    (e.startDate || "").startsWith(month) || (e.endDate || "").startsWith(month)
    || e.status === "running");
  const running = experiments.filter((e) => e.status === "running");
  const expSpend = monthExp.reduce((n, e) => n + e.spend, 0);
  const expRevenue = monthExp.reduce((n, e) => n + e.revenue, 0);
  const today = todayStr();
  const dueContacts = contacts.filter((c) =>
    c.nextFollowUp && c.nextFollowUp <= today && c.stage !== "won" && c.stage !== "lost");
  const overdue = dueContacts.filter((c) => c.nextFollowUp < today);
  const lastWeek = weekly[weekly.length - 1];
  const prevWeek = weekly[weekly.length - 2];
  const wow = lastWeek && prevWeek && prevWeek.revenue !== 0
    ? `${lastWeek.revenue >= prevWeek.revenue ? "↑" : "↓"} ${Math.abs(((lastWeek.revenue - prevWeek.revenue) / prevWeek.revenue) * 100).toFixed(1)}%`
    : "—";
  const plan90Done = PLAN90_CHECK_IDS.filter((id) => checks.get(id)).length;
  const plan90Next = PLAN90.find((ph) =>
    ph.tasks.some((_, i) => !checks.get(`ops90-${ph.id}-${i + 1}`)));
  const sysDone = BIZ_SYSTEM_CHECK_IDS.filter((id) => checks.get(id)).length;
  const bizActions = mine(props.data.bizActions);
  const openActions = bizActions.filter((a) => a.status !== "done");
  const dueActions = openActions.filter((a) => a.dueDate && a.dueDate <= today);
  const overdueActions = dueActions.filter((a) => a.dueDate < today);
  const stat = (label: string, value: string, sub: string, m: WsModule) => (
    <button key={label} type="button" onClick={() => props.goModule(m)}
      aria-label={`${label}：${value}，打开对应模块`}
      className={`${card} text-left hover:border-[var(--accent)]`}>
      <p className="text-xs font-semibold text-[var(--dim)]">{label}</p>
      <p className="font-display mt-1 text-xl font-bold">{value}</p>
      <p className="mt-1 text-xs leading-5 text-[var(--dim)]">{sub}</p>
    </button>
  );
  return (
    <section aria-label="经营工作台总览">
      <div className={`${card} border-[var(--accent)] lg:p-7`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-2xl font-bold lg:text-3xl">{p.name}</h3>
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-sm font-semibold">
            {modeName(p.mode)} · {STAGE_LABEL[p.stage] ?? p.stage} · 收款{PAY_LABEL[p.paymentRoute] ?? p.paymentRoute}
          </span>
        </div>
        <p className="mt-2 max-w-4xl text-[15px] leading-7">
          {p.positioning || "还没填一句话定位——去「我的项目」补上：给谁、解决什么、凭什么选你。"}
        </p>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          {p.targetCustomer && <>目标客户 {p.targetCustomer} · </>}
          {p.targetMarket && <>市场 {p.targetMarket} · </>}
          {p.productForm && <>形态 {p.productForm} · </>}
          {p.pricingModel && <>定价 {p.pricingModel}{p.priceAmount !== null ? ` ${fmtMoney(p.priceAmount, p.priceCurrency)}` : ""} · </>}
          工具档位 {TIER_LABEL[p.tier] ?? p.tier}
          {p.websiteUrl && <> · <a href={p.websiteUrl} target="_blank" rel="noreferrer"
            aria-label={`${p.name} 网站（新窗口）`}
            className="font-semibold text-[var(--accent)] underline">网站 →</a></>}
        </p>
        <p className="mt-2 rounded-xl bg-[var(--accent-soft)] p-3 text-[15px] font-semibold">
          本月目标：{p.monthlyGoal || "（未填，去「我的项目」写一个可验收的本月目标）"}
        </p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stat("工具月成本 vs 预算", `${fmtMoney(usdMonthly)} / ${fmtMoney(cap)}`,
          usdMonthly > cap ? "已超支，先砍停用与重复工具" : `${TIER_LABEL[p.tier]}预算带 ${band[0]}–${band[1]} 美元/月`, "tools")}
        {stat("获客实验", `进行中 ${running.length} 个`,
          `本月相关实验花费 ${fmtMoney(expSpend)} · 收入 ${fmtMoney(expRevenue)}`, "experiments")}
        {stat("CRM 待跟进", `${dueContacts.length} 个到期`,
          overdue.length ? `其中逾期 ${overdue.length} 个，先处理` : "无逾期，保持节奏", "crm")}
        {stat("最近一周", lastWeek ? `收入 ${fmtMoney(lastWeek.revenue, lastWeek.currency)}` : "暂无周报",
          lastWeek
            ? `${lastWeek.weekStart} 那周 · 注册 ${lastWeek.signups} · 付费 ${lastWeek.paidUsers} · 收入环比 ${wow}`
            : "填第一周复盘后这里显示核心指标", "weekly")}
        {stat("竞品记录", `${competitors.length} 家`,
          competitors.length >= 3 ? "定位与定价有对照了" : "建议记满 3–5 家直接竞品", "competitors")}
        <button type="button" onClick={() => props.goSection("plan90")}
          aria-label={`90 天计划打卡 ${plan90Done}/${PLAN90_CHECK_IDS.length}，打开计划`}
          className={`${card} text-left hover:border-[var(--accent)]`}>
          <p className="text-xs font-semibold text-[var(--dim)]">90 天计划</p>
          <p className="font-display mt-1 text-xl font-bold">{plan90Done}/{PLAN90_CHECK_IDS.length} 打卡</p>
          <p className="mt-1 text-xs leading-5 text-[var(--dim)]">
            {plan90Next ? `当前 ${plan90Next.days} · ${plan90Next.name}` : "全部完成，去做复盘决策"}
          </p>
        </button>
        <button type="button" onClick={() => props.goSection("ops")}
          aria-label={`出海经营十系统打卡 ${sysDone}/${BIZ_SYSTEM_CHECK_IDS.length}，打开十系统`}
          className={`${card} text-left hover:border-[var(--accent)]`}>
          <p className="text-xs font-semibold text-[var(--dim)]">出海经营十系统</p>
          <p className="font-display mt-1 text-xl font-bold">{sysDone}/{BIZ_SYSTEM_CHECK_IDS.length} 打卡</p>
          <p className="mt-1 text-xs leading-5 text-[var(--dim)]">缺哪补哪，与工作台数据互补</p>
        </button>
        <button type="button" onClick={() => navigateHash("#/product/tpl-actions")}
          aria-label={`行动清单未完成 ${openActions.length} 条，今日到期 ${dueActions.length} 条，打开行动清单`}
          className={`${card} text-left ${overdueActions.length ? "border-[var(--coral)]" : "hover:border-[var(--accent)]"}`}>
          <p className="text-xs font-semibold text-[var(--dim)]">行动清单</p>
          <p className="font-display mt-1 text-xl font-bold">未完成 {openActions.length} 条</p>
          <p className="mt-1 text-xs leading-5 text-[var(--dim)]">
            {overdueActions.length ? `逾期 ${overdueActions.length} 条，先处理`
              : dueActions.length ? `今日到期 ${dueActions.length} 条`
              : "一键从逾期 CRM/续费/实验生成行动"}
          </p>
        </button>
        <button type="button" onClick={() => navigateHash("#/product/tpl-report")}
          aria-label="打开月度经营报告"
          className={`${card} text-left hover:border-[var(--accent)]`}>
          <p className="text-xs font-semibold text-[var(--dim)]">月度经营报告</p>
          <p className="font-display mt-1 text-xl font-bold">
            {mine(props.data.bizReports).length} 份快照</p>
          <p className="mt-1 text-xs leading-5 text-[var(--dim)]">汇总周报/实验/CRM，缺失项明确标注</p>
        </button>
        <button type="button" onClick={() => navigateHash("#/product/ops-pay")}
          aria-label="打开全球收款决策树"
          className={`${card} text-left hover:border-[var(--accent)]`}>
          <p className="text-xs font-semibold text-[var(--dim)]">收款方案</p>
          <p className="font-display mt-1 text-xl font-bold">{PAY_LABEL[p.paymentRoute] ?? p.paymentRoute}</p>
          <p className="mt-1 text-xs leading-5 text-[var(--dim)]">拿不准就走一遍全球收款决策树</p>
        </button>
      </div>
      <NextSteps projectId={p.id} />
    </section>
  );
}

// ---------- 导出 / 导入 / 清空 ----------
function stripRow(row: Record<string, unknown>): Record<string, unknown> {
  const { id: _id, projectId: _p, createdAt: _c, updatedAt: _u, ...rest } = row;
  return rest;
}
function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0] as Record<string, unknown>);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return `\uFEFF${keys.join(",")}\n${rows.map((r) => keys.map((k) => esc(r[k])).join(",")).join("\n")}`;
}
function DataModule(props: {
  project: Project | null; data: Workspace; notify: (m: string) => void;
  select: (id: string) => void;
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<{
    name: string; counts: string; payload: Record<string, unknown>;
    // P1-7：同一次导入的幂等键，选文件时生成，失败重试复用。
    requestId: string;
  } | null>(null);
  const [importMode, setImportMode] = useState<"new" | "overwrite">("new");
  const [confirmClear, setConfirmClear] = useState(false);
  const p = props.project;
  const mine = <T extends { projectId: string }>(rows: T[]) =>
    p ? rows.filter((r) => r.projectId === p.id) : [];
  const payload = p ? {
    version: "biz-workspace/2",
    exportedAt: new Date().toISOString(),
    project: stripRow(p as unknown as Record<string, unknown>),
    competitors: mine(props.data.competitors).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    tools: mine(props.data.tools).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    experiments: mine(props.data.experiments).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    contacts: mine(props.data.contacts).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    weekly: mine(props.data.weekly).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    bizTemplates: mine(props.data.bizTemplates).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    bizActions: mine(props.data.bizActions).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    bizReports: mine(props.data.bizReports).map((r) => stripRow(r as unknown as Record<string, unknown>)),
    automationChecks: mine(props.data.automationChecks).map((r) => stripRow(r as unknown as Record<string, unknown>)),
  } : null;
  const importMut = useMutation({
    mutationFn: () => api.importWorkspace({
      mode: importMode,
      targetProjectId: importMode === "overwrite" ? p?.id : undefined,
      requestId: pendingImport?.requestId,
      data: pendingImport?.payload as never,
    }),
    onSuccess: (r) => {
      props.notify(importMode === "overwrite"
        ? "导入完成：当前项目数据已被导入文件覆盖。"
        : `导入完成：已创建新项目（竞品 ${r.counts.competitors ?? 0}、工具 ${r.counts.tools ?? 0}、实验 ${r.counts.experiments ?? 0}、CRM ${r.counts.contacts ?? 0}、周报 ${r.counts.weekly ?? 0}、模板 ${r.counts.bizTemplates ?? 0}、行动 ${r.counts.bizActions ?? 0}、月报 ${r.counts.bizReports ?? 0}、自动化打卡 ${r.counts.automationChecks ?? 0}）。`);
      setPendingImport(null);
      qc.invalidateQueries({ queryKey: ["workspace"] });
      props.select(r.projectId);
    },
    onError: (e) => props.notify(errMsg(e)),
  });
  const clearMut = useMutation({
    mutationFn: () => api.clearWorkspace({}),
    onSuccess: (r) => {
      props.notify(`经营工作台数据已清空（${r.cleared} 个项目）。学习进度不受影响。`);
      setConfirmClear(false);
      qc.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (e) => props.notify(errMsg(e)),
  });
  const onFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const version = String(parsed.version ?? "");
      if (!/^biz-workspace\/[12](\b|$)/.test(version)) {
        props.notify(`导入失败：不是 biz-workspace/1 或 /2 格式（版本：${version || "缺失"}）。请导入本工作台导出的 JSON。`);
        return;
      }
      const proj = parsed.project as Record<string, unknown> | undefined;
      if (!proj || typeof proj.name !== "string" || !proj.name.trim()) {
        props.notify("导入失败：文件里缺少项目名，结构不完整。");
        return;
      }
      const count = (k: string) => Array.isArray(parsed[k]) ? (parsed[k] as unknown[]).length : 0;
      setPendingImport({
        name: proj.name,
        counts: `竞品 ${count("competitors")}、工具 ${count("tools")}、实验 ${count("experiments")}、CRM ${count("contacts")}、周报 ${count("weekly")}、模板 ${count("bizTemplates")}、行动 ${count("bizActions")}、月报 ${count("bizReports")}、自动化打卡 ${count("automationChecks")}`,
        payload: parsed,
        requestId: crypto.randomUUID(),
      });
      setImportMode("new");
    } catch {
      props.notify("导入失败：文件不是有效的 JSON。");
    }
  };
  const csvBtn = (label: string, key: string, rows: Record<string, unknown>[]) => (
    <button key={key} type="button" disabled={!p}
      onClick={() => {
        download(`${p?.name ?? "项目"}-${label}.csv`, toCsv(rows), "text/csv;charset=utf-8");
        props.notify(`${label} CSV 已导出（${rows.length} 行）。`);
      }}
      aria-label={`导出${label} CSV`}
      className={btnGhost}>{label} CSV</button>
  );
  return (
    <section aria-label="经营数据导出与导入">
      <h3 className="font-display text-2xl font-bold">导出与导入</h3>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-[var(--dim)]">
        导出当前项目全部数据（格式 biz-workspace/2，含模板/行动/月报/自动化打卡，不含任何密钥与学习进度；旧版 biz-workspace/1 文件仍可导入）。
        JSON 可完整导入恢复；CSV 按模块导出，方便进表格分析。建议定期导出备份。
      </p>
      <div className={`${card} mt-4`}>
        <p className="font-display font-bold">导出{p ? `「${p.name}」` : ""}</p>
        {!p && <p className="mt-1 text-sm text-[var(--dim)]">还没有项目可导出；先新建项目，或在下方导入已有备份。</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!payload} className={btn}
            aria-label="导出当前项目 JSON 全量备份"
            onClick={() => {
              if (!payload || !p) return;
              download(`${p.name}-经营工作台.json`, JSON.stringify(payload, null, 2), "application/json");
              props.notify("JSON 全量备份已导出。");
            }}>JSON 全量导出</button>
          {payload && csvBtn("竞品", "competitors", payload.competitors)}
          {payload && csvBtn("工具栈", "tools", payload.tools)}
          {payload && csvBtn("获客实验", "experiments", payload.experiments)}
          {payload && csvBtn("CRM", "contacts", payload.contacts)}
          {payload && csvBtn("周复盘", "weekly", payload.weekly)}
          {payload && csvBtn("我的模板", "bizTemplates", payload.bizTemplates)}
          {payload && csvBtn("行动清单", "bizActions", payload.bizActions)}
        </div>
      </div>
      <div className={`${card} mt-4`}>
        <p className="font-display font-bold">导入 JSON 恢复</p>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          选择本工作台导出的 JSON，先校验结构再确认：可导入为新项目（不影响现有数据），
          或覆盖当前项目（当前项目的竞品/工具/实验/CRM/周报/模板/行动/月报会被替换，不可恢复）。
        </p>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
          aria-label="选择要导入的 JSON 文件"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
            e.target.value = "";
          }} />
        <button type="button" className={`${btnGhost} mt-3`}
          onClick={() => fileRef.current?.click()}
          aria-label="选择 JSON 文件导入">选择 JSON 文件…</button>
        {pendingImport && (
          <div className="mt-3 rounded-xl border border-[var(--accent)] p-4" role="status">
            <p className="font-semibold">待导入项目：{pendingImport.name}</p>
            <p className="mt-1 text-sm text-[var(--dim)]">{pendingImport.counts}</p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="导入方式">
              <button type="button" aria-pressed={importMode === "new"}
                aria-label="导入为新项目" onClick={() => setImportMode("new")}
                className={chip(importMode === "new")}>导入为新项目（推荐）</button>
              <button type="button" aria-pressed={importMode === "overwrite"} disabled={!p}
                aria-label="覆盖当前项目导入" onClick={() => setImportMode("overwrite")}
                className={chip(importMode === "overwrite")}>
                覆盖当前项目{p ? `「${p.name}」` : ""}
              </button>
            </div>
            {importMode === "overwrite" && (
              <p role="alert" className="mt-2 text-sm font-semibold text-[var(--coral)]">
                警告：当前项目的全部经营记录将被导入文件替换，不可恢复。建议先导出当前项目备份。
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={importMut.isPending} className={btn}
                aria-label="确认导入" onClick={() => importMut.mutate()}>
                {importMut.isPending ? "导入中…" : "确认导入"}
              </button>
              <button type="button" className={btnGhost} aria-label="取消导入"
                onClick={() => setPendingImport(null)}>取消</button>
            </div>
          </div>
        )}
      </div>
      <div className={`${card} mt-4 border-dashed`}>
        <p className="font-display font-bold">清空经营数据</p>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          删除全部经营项目及其竞品、工具、实验、CRM、周报、模板、行动、月报与自动化打卡，不可恢复。
          学习清单、测验、打卡与诊断不在此列（在「我的进度」单独清空，互不影响）。
        </p>
        {confirmClear ? (
          <div className="mt-3 flex flex-wrap items-center gap-2" role="alert">
            <span className="text-sm font-semibold">确定清空全部经营数据？建议先导出备份。</span>
            <button type="button" disabled={clearMut.isPending}
              onClick={() => clearMut.mutate()} aria-label="确认清空全部经营数据"
              className="rounded-lg bg-[var(--coral)] px-3 py-1.5 text-sm font-semibold text-[var(--on-coral)] disabled:opacity-60">
              确认清空
            </button>
            <button type="button" onClick={() => setConfirmClear(false)}
              aria-label="取消清空经营数据"
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm">取消</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmClear(true)}
            aria-label="清空全部经营数据"
            className="mt-3 text-sm font-semibold text-[var(--coral)] underline">
            清空全部经营数据
          </button>
        )}
      </div>
    </section>
  );
}

// ---------- 工作台根 ----------
export function BizWorkspace(props: {
  anchor: string | null;
  goSection: (s: BizSection) => void;
}) {
  const { navigateHash } = useLearning();
  const ws = useQuery({ queryKey: ["workspace"], queryFn: () => api.getWorkspace({}) });
  const opsProfile = useQuery({ queryKey: ["ops-profile"], queryFn: () => api.getOpsProfile({}) });
  const [notice, setNotice] = useState("");
  const [module, setModule] = useState<WsModule>(() => wsModuleFromAnchor(props.anchor));
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    try { return localStorage.getItem("biz-workspace-project"); } catch { return null; }
  });
  useEffect(() => { setModule(wsModuleFromAnchor(props.anchor)); }, [props.anchor]);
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
  const goModule = (m: WsModule) => {
    setModule(m);
    const anchor = WS_MODULES.find(([k]) => k === m)?.[2] ?? "ws-overview";
    navigateHash(`#/product/${anchor}`);
  };
  const diag = opsProfile.data?.opsProfile ?? null;
  const diagDefaults: FormValues | undefined = diag
    ? { mode: diag.mode, tier: diag.tier } : undefined;
  const counts = useMemo(() => {
    const m = new Map<string, string>();
    if (!data) return m;
    for (const p of data.projects) {
      const n = (rows: { projectId: string }[]) => rows.filter((r) => r.projectId === p.id).length;
      m.set(p.id, `竞品 ${n(data.competitors)} · 工具 ${n(data.tools)} · 实验 ${n(data.experiments)} · CRM ${n(data.contacts)} · 周报 ${n(data.weekly)} · 模板 ${n(data.bizTemplates)} · 行动 ${n(data.bizActions)}`);
    }
    return m;
  }, [data]);

  if (ws.isLoading) {
    return <p role="status" className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--dim)]">
      正在加载经营工作台…
    </p>;
  }
  if (ws.isError || !data) {
    return (
      <div role="alert" className="rounded-2xl border border-dashed border-[var(--coral)] p-6 text-center">
        <p className="text-sm font-semibold">经营工作台加载失败</p>
        <p className="mt-1 text-sm text-[var(--dim)]">可能是网络中断，你的经营数据在服务端，不会丢。</p>
        <button type="button" onClick={() => ws.refetch()} aria-label="重试加载经营工作台"
          className={`${btn} mt-3`}>重试加载</button>
      </div>
    );
  }

  const moduleProps = current ? { project: current, notify: setNotice } : null;
  const mine = <T extends { projectId: string }>(rows: T[]) =>
    current ? rows.filter((r) => r.projectId === current.id) : [];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold lg:text-3xl">我的经营工作台</h3>
          <p className="mt-1 max-w-3xl text-[15px] leading-7 text-[var(--dim)]">
            把出海经营系统落到你自己的项目上：竞品、工具栈预算、获客实验、CRM 跟进、周复盘，
            全部服务端保存。学习进度与经营数据分开存放，互不影响。
          </p>
        </div>
        {projects.length > 0 && current && (
          <label className="text-sm font-medium">当前项目
            <select aria-label="切换当前经营项目" value={current.id}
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
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="经营工作台模块">
        {WS_MODULES.map(([m, label]) => (
          <button key={m} type="button" aria-pressed={module === m}
            aria-label={`打开工作台${label}`} onClick={() => goModule(m)}
            className={chip(module === m)}>{label}</button>
        ))}
      </div>

      <div className="mt-5" id={WS_MODULES.find(([m]) => m === module)?.[2]}>
        {!current && module !== "data" ? (
          <div>
            <div className={`${card} border-[var(--accent)] lg:p-7`}>
              <h4 className="font-display text-xl font-bold">还没有经营项目</h4>
              <p className="mt-2 max-w-3xl text-[15px] leading-7 text-[var(--dim)]">
                工作台记录的是你自己的真实项目，不预填任何虚构数据。两条路：
                先做模式诊断（6 题定模式与工具档位），新建项目时自动带入；
                或直接新建项目，边经营边补。
              </p>
              {diag && (
                <p role="status" className="mt-2 rounded-xl bg-[var(--accent-soft)] p-3 text-sm font-semibold">
                  已有模式诊断：{modeName(diag.mode)} · {TIER_LABEL[diag.tier] ?? diag.tier}，
                  新建项目会自动带入。
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => setCreating(true)}
                  aria-label="新建第一个经营项目">新建我的项目</button>
                <button type="button" className={btnGhost}
                  onClick={() => props.goSection("ops")}
                  aria-label="先做一人公司模式诊断">
                  {diag ? "查看模式诊断" : "先做模式诊断"} →
                </button>
                <button type="button" className={btnGhost}
                  onClick={() => goModule("data")}
                  aria-label="导入已有经营数据备份">导入已有备份</button>
              </div>
            </div>
            {creating && (
              <div className="mt-4">
                <ProjectForm project={null} defaults={diagDefaults} notify={setNotice}
                  onCancel={() => setCreating(false)}
                  onDone={(id) => { setCreating(false); select(id); goModule("overview"); }} />
              </div>
            )}
          </div>
        ) : module === "data" ? (
          <DataModule project={current} data={data} notify={setNotice} select={select} />
        ) : !current || !moduleProps ? null
          : module === "overview" ? (
            <OverviewModule project={current} data={data}
              goModule={goModule} goSection={props.goSection} />
          ) : module === "project" ? (
            <ProjectsModule key={current.id} projects={projects} current={current} select={select}
              notify={setNotice} defaults={diagDefaults} counts={counts} />
          ) : module === "competitors" ? (
            <CompetitorsModule key={current.id} {...moduleProps} rows={mine(data.competitors)} />
          ) : module === "tools" ? (
            <ToolsModule key={current.id} {...moduleProps} rows={mine(data.tools)}
              goTools={() => props.goSection("tools")} />
          ) : module === "experiments" ? (
            <ExperimentsModule key={current.id} {...moduleProps} rows={mine(data.experiments)} />
          ) : module === "crm" ? (
            <CrmModule key={current.id} {...moduleProps} rows={mine(data.contacts)} />
          ) : (
            <WeeklyModule key={current.id} {...moduleProps} rows={mine(data.weekly)} />
          )}
      </div>
    </div>
  );
}
