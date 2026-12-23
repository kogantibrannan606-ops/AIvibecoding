// 一人公司出海经营系统（P0，2026-12-21）：基于用户上传调研
// 《一人公司如何打造独立出海的效率工具箱》重组织入扩展篇 B，
// 不原样搬运：清除重复/utm 跟踪/Mermaid 垃圾，工具只收主流仍维护者，
// 已删工作流工具（n8n/Zapier/Make/Dify 等）不回推荐位，自动化先讲
// 脚本/API/Webhook/定时任务/MCP。价格/资格/法规为易变层：标复核日期，
// 不写死结论、不承诺中国大陆可直接注册或收款，以官方当日页面为准。
import type { Item } from "./data";

export const BIZ_OPS_DATE = "2026-12-21";
export const BIZ_OPS_NEXT_REVIEW = "2027-01-21";
export const BIZ_OPS_SOURCE =
  "一人公司出海经营系统（2026-12-21 P0：模式诊断+十系统+三档工具组合+全球收款决策树+90 天计划；易变层复核 2026-12-21，下次复核 2027-01-21）";

// ---------- 1) 一人公司模式诊断 ----------
export type BizModeKey = "saas" | "digital" | "ecommerce" | "b2b" | "service" | "mixed";
export type BizTierKey = "lean" | "pro" | "auto";

export interface BizMode {
  key: BizModeKey; name: string; tagline: string;
  focus: string[]; risks: string[]; firstSystems: string[];
  tier: BizTierKey; planEntry: string;
}
export const BIZ_MODES: BizMode[] = [
  { key: "saas", name: "SaaS 软件订阅", tagline: "卖持续可用的软件服务，靠订阅续费活下去",
    focus: ["激活与留存优先于拉新：先让第一批用户每周回来", "订阅全生命周期：试用、续费、取消、欠费重试、权益回收", "客服与状态页是产品的一部分，不是附属品"],
    risks: ["没人续费时获客越猛亏得越快", "支付/税务/拒付处理不当会冻结现金流", "功能堆叠替代留存验证"],
    firstSystems: ["产品研发", "支付与交付", "客户服务"], tier: "pro",
    planEntry: "90 天计划第 16–30 天先跑通订阅与权益，再进获客阶段" },
  { key: "digital", name: "数字产品", tagline: "模板、课程、插件、电子书：一次生产、多次交付",
    focus: ["独立站与 SEO/内容是主要货架，平台只是补充渠道", "MoR 代收与自动交付（下载/授权/邮件）先跑通", "用免费样品与邮件订阅沉淀自己的受众资产"],
    risks: ["盗版与退款滥用，需要授权与退款政策前置", "只靠平台流量，规则一变收入归零", "低价产品被交易费率吃掉毛利"],
    firstSystems: ["品牌与网站", "支付与交付", "海外获客"], tier: "lean",
    planEntry: "90 天计划第 1–15 天先建独立站与邮件订阅，再上架收费" },
  { key: "ecommerce", name: "跨境电商", tagline: "实体商品出海：供应链、物流、退货决定生死",
    focus: ["选品与供应链验证先于建站：先小单测真实退货率", "关税/进口税/物流时效写进定价，不要事后补", "平台代收与独立站分工：平台测款，独立站沉淀品牌"],
    risks: ["库存与退货占用现金流，一人公司最怕压货", "清关与合规（标签、认证）一单卡住全盘停", "广告成本失控且无复购"],
    firstSystems: ["市场研究", "销售转化", "财务与合规"], tier: "pro",
    planEntry: "90 天计划先做市场研究与小单验证，交易系统用平台代收起步" },
  { key: "b2b", name: "B2B 外贸 / 企业服务", tagline: "卖给企业：合同、发票、跟进节奏比流量重要",
    focus: ["CRM 与跟进节奏是核心系统：线索、报价、合同、回款", "英文独立站与案例页是信任凭证，不是获客主渠道", "收款走对公路径：电汇/多币种账户/平台结算先核资格"],
    risks: ["回款周期长，现金流被大客户拖死", "合同与税务主体不清，纠纷无据", "把 B2C 的支付工具硬套到 B2B 场景"],
    firstSystems: ["销售转化", "财务与合规", "品牌与网站"], tier: "lean",
    planEntry: "90 天计划第 1–15 天先立 CRM 与报价/合同模板，再谈获客" },
  { key: "service", name: "AI 自动化服务", tagline: "卖结果不卖工时：为客户交付自动化流程与系统",
    focus: ["先产品化一个窄场景：固定范围、固定价、固定验收", "交付物沉淀为模板与 SOP，第二次交付成本减半", "权限与数据边界写进合同：AI 不碰资金与删除类操作"],
    risks: ["定制需求无限膨胀，变成廉价外包", "客户数据与账号权限事故一票否决", "只卖工时无法规模化，也无法休假"],
    firstSystems: ["AI 生产力", "自动化运营", "销售转化"], tier: "lean",
    planEntry: "90 天计划先用自己的业务跑通一条自动化，再卖给第一个客户" },
  { key: "mixed", name: "综合型一人公司", tagline: "产品+内容+服务组合：多条收入线互相喂养",
    focus: ["先有一条能独立活下去的主线，再加第二条", "内容/受众资产是各条线共用的地基", "统一资料库与财务账，避免每条线一套工具"],
    risks: ["什么都做、什么都不深，精力被切碎", "工具订阅叠加成固定成本黑洞", "收入结构复杂导致记账与税务混乱"],
    firstSystems: ["市场研究", "品牌与网站", "财务与合规"], tier: "pro",
    planEntry: "90 天计划按主线模式走一遍，第二条线第 61 天后再加" },
];
export const BIZ_MODE_BY_KEY = new Map(BIZ_MODES.map((m) => [m.key, m]));

export interface BizQuestion {
  id: string; question: string;
  options: { label: string; scores: Partial<Record<BizModeKey, number>> }[];
}
export const BIZ_QUESTIONS: BizQuestion[] = [
  { id: "sell", question: "你主要卖什么？", options: [
    { label: "持续更新的软件/在线工具", scores: { saas: 3 } },
    { label: "模板、课程、插件、电子书等数字内容", scores: { digital: 3 } },
    { label: "实体商品，寄到海外客户手里", scores: { ecommerce: 3 } },
    { label: "给企业的产品/服务，要签合同开发票", scores: { b2b: 3 } },
    { label: "帮客户搭自动化/AI 流程，交付结果", scores: { service: 3 } },
    { label: "还没定，几样都想做", scores: { mixed: 3 } },
  ] },
  { id: "delivery", question: "交付方式最接近哪种？", options: [
    { label: "用户自助注册、在线使用", scores: { saas: 2, digital: 1 } },
    { label: "付款后自动发下载/授权/账号", scores: { digital: 2, saas: 1 } },
    { label: "打包发货、国际物流、处理退货", scores: { ecommerce: 3 } },
    { label: "对接采购/老板，报价谈判后交付", scores: { b2b: 3 } },
    { label: "进客户的系统里配置、培训、验收", scores: { service: 3 } },
  ] },
  { id: "customer", question: "客户主要是谁？", options: [
    { label: "海外个人用户（B2C）", scores: { digital: 2, saas: 1, ecommerce: 1 } },
    { label: "海外小团队/中小企业", scores: { saas: 2, service: 1, b2b: 1 } },
    { label: "海外企业采购/经销商", scores: { b2b: 3 } },
    { label: "平台上的消费者（亚马逊/独立站等）", scores: { ecommerce: 2, digital: 1 } },
  ] },
  { id: "revenue", question: "希望的收入形态？", options: [
    { label: "月/年订阅，细水长流", scores: { saas: 3 } },
    { label: "一次性付款，卖一份赚一份", scores: { digital: 2, ecommerce: 1 } },
    { label: "订单制，客单价较高、回款慢", scores: { b2b: 2, ecommerce: 1 } },
    { label: "项目费 + 后续维护费", scores: { service: 3 } },
    { label: "多条线组合，不押单一收入", scores: { mixed: 3 } },
  ] },
  { id: "strength", question: "你现在最强的底牌是？", options: [
    { label: "能独立做软件产品", scores: { saas: 2, digital: 1 } },
    { label: "有内容/专业知识可打包", scores: { digital: 2, mixed: 1 } },
    { label: "有供应链/货源优势", scores: { ecommerce: 3, b2b: 1 } },
    { label: "有行业客户资源与外贸经验", scores: { b2b: 3 } },
    { label: "擅长把流程自动化、交付快", scores: { service: 3 } },
  ] },
  { id: "stage", question: "你现在处于哪个阶段？（决定工具档位）", options: [
    { label: "还没收入，先验证想法", scores: {} },
    { label: "已有产品/首批客户，准备正式经营", scores: {} },
    { label: "已有稳定收入，想自动化提效", scores: {} },
  ] },
];
export const BIZ_STAGE_TIER: BizTierKey[] = ["lean", "pro", "auto"];
export function diagnoseBizMode(answers: number[]): { mode: BizMode; tier: BizTierKey } {
  const score = new Map<BizModeKey, number>(BIZ_MODES.map((m) => [m.key, 0]));
  BIZ_QUESTIONS.forEach((q, qi) => {
    const opt = q.options[answers[qi] ?? -1];
    if (!opt) return;
    for (const [k, v] of Object.entries(opt.scores)) {
      score.set(k as BizModeKey, (score.get(k as BizModeKey) ?? 0) + (v ?? 0));
    }
  });
  const mode = [...BIZ_MODES].sort((a, b) =>
    (score.get(b.key) ?? 0) - (score.get(a.key) ?? 0))[0] as BizMode;
  const stageIdx = answers[BIZ_QUESTIONS.length - 1] ?? 0;
  return { mode, tier: BIZ_STAGE_TIER[stageIdx] ?? mode.tier };
}

// ---------- 2) 出海经营十系统 ----------
export interface BizSystem {
  id: string; no: number; name: string; question: string;
  goal: string; inputs: string[]; outputs: string[];
  minimal: string; actions: string[]; tools: string[];
  template: string; pitfalls: string[]; acceptance: string[];
  checklist: string[]; stageNos: number[]; productSteps: number[]; itemIds: string[];
}
export const BIZ_SYSTEMS: BizSystem[] = [
  { id: "research", no: 1, name: "市场研究", question: "海外到底谁在为什么问题付钱？",
    goal: "用真实信号（搜索、抱怨、竞品差评、付费行为）代替想象，选出一个窄市场与切入点。",
    inputs: ["你的技能/货源/行业经验", "候选方向清单"], outputs: ["竞品数据库", "用户抱怨清单", "一句话定位与切入点"],
    minimal: "免费工具起步：Google Trends 看趋势、Reddit/社区挖抱怨、竞品官网与差评做矩阵，一周内出结论。",
    actions: ["趋势与关键词：Trends 对比 3–5 个候选词的国家与走势", "抱怨挖掘：在 Reddit、Product Hunt、G2/应用商店差评里找「现方案哪里难用」", "竞品矩阵：产品/定价/流量来源/差评/未满足需求/你的切入点", "付费信号验证：有人为同类东西付钱，才算市场存在"],
    tools: ["Google Trends（免费）", "Reddit / Product Hunt / G2（社区与评论）", "Ahrefs 或 Semrush（二选一，验证后再买）"],
    template: "竞品行：产品｜目标客户｜定价｜获客渠道｜差评关键词｜未满足需求｜我的切入点｜证据链接",
    pitfalls: ["只看工具榜单不看付费行为", "市场选太宽，一人公司打不穿", "把中文市场的经验直接平移到海外"],
    acceptance: ["能说清目标客户、他的原话抱怨与现付费方案", "竞品矩阵 ≥5 家且有证据链接", "切入点一句话能讲清与竞品的差别"],
    checklist: ["建竞品数据库（≥5 家，含定价与差评）", "收集 ≥20 条用户原话抱怨并归类", "写出一句话定位与切入点"],
    stageNos: [1], productSteps: [1, 2, 3], itemIds: ["pf-k-idea", "pf-k-competitor", "pf-tpl-competitor-matrix"] },
  { id: "product", no: 2, name: "产品研发", question: "怎么小步做出能收费的版本？",
    goal: "把验证过的需求做成可收费的最小产品，研发节奏服务于经营闭环而非功能完整度。",
    inputs: ["定位与切入点", "访谈/预售证据"], outputs: ["MVP", "版本路线", "可演示的真实流程"],
    minimal: "先手工/半自动交付一次（Concierge MVP），再把重复部分写成软件；阶段 0–9 与产品 19 步是这里的施工图。",
    actions: ["PRD/Spec 先行：范围、非目标、验收写清再让 AI 动手", "数据模型与 API 先于界面细节", "测试与上线门禁：支付、权限、备份先于新功能"],
    tools: ["AI 编程工具（见工具生态）", "GitHub（代码与版本）", "Supabase / 自有后端（按阶段选型）"],
    template: "MVP 范围：核心流程一条｜非目标清单｜收费点｜验收标准｜砍掉的功能及理由",
    pitfalls: ["没验证就闭关开发三个月", "为想象中的规模提前上复杂架构", "只做功能不做收费与交付链路"],
    acceptance: ["陌生用户能独立走完核心流程", "收费点真实可付、权益真实开通", "有回滚与备份，不是一次性演示"],
    checklist: ["写 MVP Spec（范围/非目标/验收）", "核心流程可被陌生用户独立走完", "收费与权益开通真实跑通一次"],
    stageNos: [2, 3, 4, 7], productSteps: [5, 6, 7, 8, 9, 10, 11, 12], itemIds: ["pf-k-mvp", "pf-k-prd", "sc-aitool"] },
  { id: "ai", no: 3, name: "AI 生产力", question: "一个人怎么干出一个团队的产出？",
    goal: "把 AI 用在研究、写作、设计、编程、客服草稿上，但资金、法律承诺与删除类操作永远人工审批。",
    inputs: ["经营资料库（产品/客户/竞品/品牌规范）", "SOP 与模板"], outputs: ["可复用的提示与工作流", "AI 经营中枢资料库"],
    minimal: "一个主力模型 + 一套资料库：先让 AI 读你的产品资料再干活，产出必须过人工检查清单。",
    actions: ["建 AI 经营中枢：产品资料、客户画像、竞品、定价、SOP、客服知识库统一存放", "研究/写作/设计/编程分工，不迷信单一工具", "所有对外承诺（价格、退款、合同）人工确认后才发出"],
    tools: ["主力大模型（研究与写作）", "AI 编程工具（见阶段 8）", "Notion / 文档库（经营中枢）"],
    template: "AI 任务卡：目标｜资料来源｜输出格式｜检查清单｜人工审批点",
    pitfalls: ["把客户敏感数据整包喂给不明服务", "AI 编造价格/法规直接对外发送", "工具越买越多，资料库却不存在"],
    acceptance: ["核心资料一处存放、AI 能引用", "对外内容有人工审批记录", "重复任务有模板而非每次重问"],
    checklist: ["建经营资料库（产品/客户/竞品/定价/SOP）", "给 3 个高频任务写 AI 任务卡与检查清单", "定下人工审批红线清单"],
    stageNos: [8], productSteps: [10, 16], itemIds: ["pf-k-build", "pf-k-support"] },
  { id: "brand", no: 4, name: "品牌与网站", question: "客户在哪里找到你、凭什么信你？",
    goal: "独立站是自己的货架与信任凭证：域名、邮箱、产品页、定价页、帮助中心、隐私与条款齐全。",
    inputs: ["定位与产品", "品牌名与域名候选"], outputs: ["独立站", "企业邮箱", "必备页面全套"],
    minimal: "自有域名 + 企业邮箱 + 一页说清「给谁、解决什么、多少钱、怎么开始」，先上线再美化。",
    actions: ["域名与 DNS 托管一处管理，开启自动续费与锁定", "必备页面：首页/产品/定价/关于/联系/隐私/条款/退款政策/帮助中心", "速度与移动端先行，SEO 基础（标题、结构、sitemap）一次做对"],
    tools: ["Cloudflare（DNS/CDN）", "自有站点（Next.js/Astro/WordPress 等按能力选）", "企业邮箱（域名邮箱服务）"],
    template: "首页五段：给谁｜痛点｜方案｜证据｜价格与下一步动作",
    pitfalls: ["只在平台开店，没有自己的域名与受众", "隐私/条款/退款页缺失，支付审核被卡", "域名注册在个人名下且无续费提醒"],
    acceptance: ["陌生人 30 秒看懂卖什么、多少钱", "必备页面齐全且可达", "企业邮箱能收发、SPF/DKIM 配置正确"],
    checklist: ["注册域名并配 DNS/HTTPS/自动续费", "上线独立站必备页面全套", "企业邮箱收发与 SPF/DKIM 验证通过"],
    stageNos: [2, 6], productSteps: [6, 12, 14], itemIds: ["sc-site", "pf-k-ux", "pf-k-launch"] },
  { id: "acquisition", no: 5, name: "海外获客", question: "客户从哪里来，成本可控吗？",
    goal: "选一个主渠道打透（SEO/内容/社区/发布/邮件），用实验表记录成本与转化，不撒胡椒面。",
    inputs: ["定位与独立站", "目标客户聚集地"], outputs: ["渠道实验表", "内容资产", "邮件订阅名单"],
    minimal: "Search Console + 一篇解决真实问题的英文内容 + 一个社区真诚参与，先有第一个自然访问再谈规模。",
    actions: ["SEO：围绕用户原话问题写内容，Search Console 看真实查询", "社区与发布：Reddit/Product Hunt/行业社区先贡献后推广", "邮件订阅：免费样品换邮箱，名单是自己的资产", "渠道实验：每渠道记成本/访问/注册/付费/结论"],
    tools: ["Google Search Console（免费）", "邮件服务（见工具组合）", "Ahrefs/Semrush（二选一，后期）"],
    template: "渠道实验行：渠道｜内容｜成本(时/钱)｜访问｜注册｜付费｜结论（继续/砍掉）",
    pitfalls: ["五渠道同时开、每个都半途而废", "只看访问不看注册与付费", "买流量掩盖产品没人要"],
    acceptance: ["有一个渠道带来真实注册/付费", "实验表有数据有结论", "邮件名单在增长且可导出"],
    checklist: ["接 Search Console 并提交 sitemap", "上线邮件订阅入口与欢迎邮件", "跑完第一轮渠道实验并记录结论"],
    stageNos: [2, 9], productSteps: [14, 15], itemIds: ["pf-k-growth", "pf-tr-no-traffic", "pf-k-growth"] },
  { id: "sales", no: 6, name: "销售转化", question: "感兴趣的人怎么变成付费客户？",
    goal: "从线索到成交有记录、有跟进节奏：CRM 最小字段、报价模板、异议处理、成交后交付衔接。",
    inputs: ["线索与咨询", "定价与报价模板"], outputs: ["CRM 客户库", "跟进节奏", "成交记录"],
    minimal: "一张表也能起步：客户/来源/需求/阶段/下次跟进日/金额；B2B 与服务模式从第一天就要记。",
    actions: ["CRM 最小字段与阶段定义（新线索→已沟通→已报价→成交/流失）", "跟进节奏：报价后 2/5/10 天提醒，不靠记忆", "转化页要素：价格透明、退款政策、社会证明、明确下一步"],
    tools: ["HubSpot CRM（免费档起步）或表格", "Attio / Pipedrive（B2B 备选）", "报价/合同模板（自有文档）"],
    template: "CRM 行：客户｜来源｜需求原话｜阶段｜金额｜下次跟进｜流失原因",
    pitfalls: ["线索记在聊天记录里，换手机全丢", "报价不写范围与验收，交付时扯皮", "只追新线索不跟进旧报价"],
    acceptance: ["每个线索有阶段与下次跟进日", "报价模板含范围/价格/验收/付款条件", "能算出线索→成交转化率"],
    checklist: ["建 CRM（或表格）并定阶段与字段", "写报价模板与跟进节奏", "把现有线索全部录入并排跟进日"],
    stageNos: [9], productSteps: [4, 14], itemIds: ["pf-k-pricing", "soc-unit-ltv-cac", "sc-freelance"] },
  { id: "payment", no: 7, name: "支付与交付", question: "钱怎么收进来、权益怎么自动开通？",
    goal: "按主体与产品类型选对收款路径（网关/MoR/多币种账户/平台代收），支付通知驱动权益开通与回收。",
    inputs: ["经营主体信息", "产品类型与客户国家"], outputs: ["收款通道", "自动交付链路", "退款/取消流程"],
    minimal: "先走通一笔真实小额交易：付款→服务端验证通知→开通权益→退款回收，全程可对账。",
    actions: ["用下方全球收款决策树分流，不先注册海外公司再想业务", "Webhook 验签+幂等：以服务端通知为准，不以成功页为准", "退款/续费/取消/拒付/对账流程先写 SOP 再上线"],
    tools: ["Paddle / Stripe Managed Payments（MoR，资格逐项核）", "Stripe（网关，主体资格受限）", "Airwallex / Wise / PayPal（账户与收付款，定位不同）"],
    template: "支付验收：测试付款｜通知验签｜重复通知幂等｜权益开通｜退款回收｜对账导出",
    pitfalls: ["虚构地址/借身份开通支付，账户与资金全灭", "以成功页开通权益，被伪造请求白嫖", "把「能开账户」当「能全面在线收单」"],
    acceptance: ["真实小额交易全链路跑通", "重复/伪造通知不会重复开通", "退款后权益自动回收且可对账"],
    checklist: ["走决策树定收款路径并核资格", "Webhook 验签+幂等+权益开通上线", "退款/取消/拒付 SOP 写好并演练"],
    stageNos: [3, 9], productSteps: [13, 17], itemIds: ["pf-k-payment", "sc-paid", "pf-tr-refund-dispute"] },
  { id: "support", no: 8, name: "客户服务", question: "一个人怎么扛住客户问题？",
    goal: "三级服务体系：FAQ/知识库自助 → AI 草稿辅助 → 人工处理；响应时限与退款政策公开透明。",
    inputs: ["高频问题清单", "退款政策"], outputs: ["帮助中心", "回复模板库", "工单记录"],
    minimal: "先把前 10 个问题写成 FAQ 页 + 一个支持邮箱，承诺响应时限并真的做到。",
    actions: ["知识库：安装/付款/退款/取消/故障五类先行", "AI 只起草、人工发送；涉及退款与承诺必须人工", "每个新问题沉淀回知识库，客服变资产"],
    tools: ["Crisp / Help Scout（共享收件箱与知识库）", "Intercom（产品内支持，规模后）", "支持邮箱 + FAQ 页（极简起步）"],
    template: "回复骨架：确认问题｜已查记录｜处理结果｜下一步与时限｜相关帮助链接",
    pitfalls: ["承诺 24 小时在线，一人根本做不到", "AI 自动回复退款与法律问题", "问题解决在私聊里，知识不沉淀"],
    acceptance: ["前 10 高频问题有公开答案", "响应时限公开且达标", "退款处理有记录可查"],
    checklist: ["上线 FAQ/帮助中心（前 10 问）", "定响应时限与退款政策并公开", "建回复模板库与问题沉淀习惯"],
    stageNos: [9], productSteps: [17], itemIds: ["pf-k-support", "pf-k-support", "sc-kb"] },
  { id: "automation", no: 9, name: "自动化运营", question: "哪些重复劳动可以交给机器？",
    goal: "先用脚本/API/Webhook/定时任务/MCP 跑通自动化；跨系统编排工具只作选修，权限与维护成本算清。",
    inputs: ["重复任务清单", "各系统 API/Webhook"], outputs: ["自动化工作流", "经营数据看板", "告警"],
    minimal: "从一条最痛的重复链开始：如付款通知→开通权益→欢迎邮件→CRM 记录，全程留日志可回滚。",
    actions: ["六条候选流：市场研究/内容生产/获客/销售跟进/客服草稿/经营分析", "付款、退款、法律承诺、敏感数据：人工审批不自动化", "每条自动化有日志、失败告警与手动开关"],
    tools: ["脚本 + 定时任务 + Webhook（首选）", "MCP（连接 AI 与工具）", "跨系统编排工具（选修：自托管/权限/维护成本先评估）"],
    template: "自动化卡：触发｜动作｜数据范围｜审批点｜失败告警｜手动回滚",
    pitfalls: ["为自动化而自动化，维护比手动还累", "给自动化过宽权限，事故半径无限", "没有日志，出错不知道哪一步"],
    acceptance: ["至少一条核心链自动化且有日志", "失败能告警、能手动接管", "敏感动作保留人工审批"],
    checklist: ["列重复任务清单并选第一条自动化", "上线并配日志/告警/手动开关", "写自动化权限与审批红线"],
    stageNos: [7, 8, 9], productSteps: [15, 16], itemIds: ["sc-auto", "pf-k-analytics"] },
  { id: "finance", no: 10, name: "财务与合规", question: "账算得清吗？风险兜得住吗？",
    goal: "记账、合同、税务与数据合规有清单有节奏；MoR 不消除创始人自身的所得税、记账与经营义务。",
    inputs: ["收入与支出记录", "合同与发票"], outputs: ["月度账", "合规清单", "成本看板"],
    minimal: "一张月度表：收入/交易费/工具订阅/广告/税费预留/净利润；每月固定一天对账。",
    actions: ["记账工具与银行/支付流水对账，凭证留档", "合同与电子签名：范围、付款、知识产权、责任上限", "GDPR/VAT/跨境数据：按客户国家与数据流向逐项核，非专业意见需咨询专业人士"],
    tools: ["Xero / QuickBooks / Zoho Books（按主体地区选）", "电子签名服务（合同）", "表格月度账（极简起步）"],
    template: "月度账：收入｜交易费｜工具｜广告｜外包｜税费预留｜净利润｜现金余额",
    pitfalls: ["收入进个人账户与经营混在一起", "以为用了 MoR 就不用记账报税", "合同口头约定，纠纷无据"],
    acceptance: ["每月能算出真实净利润", "收入与成本凭证可追溯", "合规清单有负责人与复核日期"],
    checklist: ["建月度账并完成第一次对账", "合同模板与电子签名流程就绪", "合规清单（税务/隐私/数据）逐项核对"],
    stageNos: [9], productSteps: [18, 19], itemIds: ["pf-k-finance-legal", "soc-unit-margin", "pf-tpl-pricing-sheet"] },
];
export const BIZ_SYSTEM_CHECK_IDS = BIZ_SYSTEMS.flatMap((s) =>
  s.checklist.map((_, i) => `ops-sys-${s.id}-${i + 1}`));

// ---------- 3) 三档工具组合与预算 ----------
export interface BizTool {
  name: string; role: string; necessity: "必备" | "常用" | "进阶" | "选修";
  alternative: string; costType: string; chinaNote: string; dataRisk: string; url: string;
}
export const BIZ_TOOLS: BizTool[] = [
  { name: "Google Trends", role: "市场趋势与需求发现", necessity: "必备", alternative: "关键词工具/社区观察", costType: "免费", chinaNote: "公开网页工具，访问条件以当地网络为准", dataRisk: "低：不上传业务数据", url: "https://trends.google.com/" },
  { name: "Google Search Console", role: "SEO 真实查询与收录监控", necessity: "必备", alternative: "Bing Webmaster Tools", costType: "免费", chinaNote: "需 Google 账号与站点验证", dataRisk: "中：站点数据在 Google 账号下", url: "https://search.google.com/search-console/" },
  { name: "Ahrefs / Semrush（二选一）", role: "关键词、竞品与外链研究", necessity: "进阶", alternative: "Search Console + Trends 免费组合", costType: "订阅（较高）", chinaNote: "注册与付款方式以官网为准", dataRisk: "低：查询型工具", url: "https://ahrefs.com/" },
  { name: "Cloudflare", role: "域名 DNS、CDN 与基础防护", necessity: "必备", alternative: "域名商自带 DNS", costType: "免费档起", chinaNote: "账号注册以官网政策为准", dataRisk: "中：流量经其网络，配置错误影响全站", url: "https://www.cloudflare.com/" },
  { name: "Resend", role: "交易邮件（验证码/收据/通知）", necessity: "常用", alternative: "Postmark / 自建 SMTP", costType: "按量/订阅", chinaNote: "注册与发信域名审核以官网为准", dataRisk: "中：收件人邮箱经其发送", url: "https://resend.com/" },
  { name: "Brevo / MailerLite", role: "营销邮件与订阅名单", necessity: "常用", alternative: "Kit / Mailchimp", costType: "按联系人订阅", chinaNote: "账号审核与发信合规以官网为准", dataRisk: "高：客户邮箱名单，须可导出与退订合规", url: "https://www.brevo.com/" },
  { name: "HubSpot CRM", role: "客户与商机跟进", necessity: "常用", alternative: "表格 / Attio / Pipedrive", costType: "免费档起，升级跳价明显", chinaNote: "注册与数据存放地区以官网为准", dataRisk: "高：客户资料集中存放，先定导出与删除流程", url: "https://www.hubspot.com/products/crm" },
  { name: "Crisp / Help Scout", role: "共享收件箱与知识库客服", necessity: "常用", alternative: "支持邮箱 + FAQ 页", costType: "订阅（按工作区/坐席）", chinaNote: "注册以官网为准", dataRisk: "高：客户对话内容，AI 功能注意数据条款", url: "https://crisp.chat/" },
  { name: "Intercom", role: "产品内支持与 AI 客服", necessity: "进阶", alternative: "Crisp / Help Scout", costType: "订阅 + AI 按量", chinaNote: "注册与付款以官网为准", dataRisk: "高：产品内用户数据接入", url: "https://www.intercom.com/" },
  { name: "Paddle", role: "数字产品/SaaS 的 MoR 代收与间接税", necessity: "常用", alternative: "Stripe Managed Payments", costType: "交易费率（以官网为准）", chinaNote: "卖家资格、产品类别与结算逐项核对，不承诺大陆主体可直接开通", dataRisk: "中：交易与客户账单数据", url: "https://www.paddle.com/" },
  { name: "Stripe", role: "支付网关与订阅计费", necessity: "常用", alternative: "Paddle 等 MoR", costType: "交易费率（以官网为准）", chinaNote: "开户主体资格受注册地限制，大陆主体通常不能直接开户，勿虚构资料", dataRisk: "中：支付数据由其托管，密钥须严管", url: "https://stripe.com/payments/pricing" },
  { name: "Stripe Managed Payments", role: "Stripe 的 MoR 方案（数字产品）", necessity: "进阶", alternative: "Paddle", costType: "成功交易另加 3.5%（另加标准处理费，2026-12-21 核）", chinaNote: "资格受主体与产品限制，以官方资格页为准", dataRisk: "中：同 Stripe", url: "https://stripe.com/managed-payments" },
  { name: "Airwallex（空中云汇）", role: "多币种企业账户、收付款与换汇", necessity: "常用", alternative: "Wise Business / 银行跨境汇款", costType: "账户与交易费用（以官网为准）", chinaNote: "大陆企业有开户/KYC 路径，但不等于全面在线收单资格，Payments 能力受主体注册地限制", dataRisk: "高：企业资金账户，权限与审批须分级", url: "https://www.airwallex.com/" },
  { name: "Wise Business", role: "多币种账户与国际付款", necessity: "选修", alternative: "Airwallex / 银行电汇", costType: "换汇与转账费用", chinaNote: "开户资格按主体注册地核对", dataRisk: "高：资金账户", url: "https://wise.com/business/" },
  { name: "PayPal", role: "补充收款方式（部分客户偏好）", necessity: "选修", alternative: "MoR/网关的本地支付方式", costType: "交易费率（以官网为准）", chinaNote: "账户类型与提现规则按地区核对", dataRisk: "中：冻结与争议规则须预读", url: "https://www.paypal.com/" },
  { name: "Shopify", role: "实体商品独立站与平台代收", necessity: "常用", alternative: "WooCommerce 自建", costType: "订阅 + 交易费", chinaNote: "店铺主体与收款通道资格逐项核", dataRisk: "中：订单与客户数据在平台", url: "https://www.shopify.com/" },
  { name: "Notion / 文档库", role: "经营中枢：资料、SOP、知识库", necessity: "必备", alternative: "本地 Markdown + Git", costType: "免费档起", chinaNote: "账号与访问条件以官网为准", dataRisk: "中：核心资料须定期导出备份", url: "https://www.notion.com/" },
  { name: "Xero / QuickBooks / Zoho Books", role: "记账与对账", necessity: "常用", alternative: "表格月度账 + 会计顾问", costType: "订阅", chinaNote: "按主体注册地与税务要求选，国内主体先问会计", dataRisk: "高：财务数据，权限最小化", url: "https://www.xero.com/" },
  { name: "Plausible / PostHog", role: "网站与产品数据分析", necessity: "常用", alternative: "Google Analytics", costType: "订阅/自托管", chinaNote: "注册与数据地区以官网为准", dataRisk: "中：用户行为数据，注意隐私合规", url: "https://plausible.io/" },
  { name: "Sentry", role: "错误监控与告警", necessity: "常用", alternative: "日志 + 手动巡检", costType: "免费档起", chinaNote: "注册以官网为准", dataRisk: "中：错误堆栈可能含用户信息，须脱敏", url: "https://sentry.io/pricing/" },
];

export interface BizTier {
  key: BizTierKey; name: string; stage: string; budget: string;
  principle: string; rows: [string, string, string][];
}
export const BIZ_TIERS: BizTier[] = [
  { key: "lean", name: "极简启动型", stage: "验证期：还没收入或刚有首批客户", budget: "0–50 美元/月",
    principle: "先验证再花钱：免费档与表格能撑的环节不买订阅，固定成本压到最低。",
    rows: [
      ["市场研究", "Google Trends + Reddit/Product Hunt + 竞品矩阵表", "免费信号足够判断方向"],
      ["品牌网站", "自有域名 + Cloudflare + 自建/静态站 + 企业邮箱", "独立站是资产，域名钱不能省"],
      ["获客", "Search Console + 内容 + 社区 + 邮件订阅免费档", "先有自然流量再买 SEO 工具"],
      ["销售", "表格 CRM（字段与跟进日齐全）", "线索少时表格比 CRM 更快"],
      ["支付交付", "MoR 或平台代收（按决策树核资格）+ 自动交付", "交易费随收入走，无固定负担"],
      ["客服", "FAQ 页 + 支持邮箱 + 回复模板", "先承诺做得到的响应时限"],
      ["财务", "表格月度账 + 凭证留档", "先养成对账习惯再买软件"],
    ] },
  { key: "pro", name: "专业经营型", stage: "正式启动到专业运营：有稳定收入", budget: "50–500 美元/月（启动 50–150，专业运营 150–500）",
    principle: "为已验证的瓶颈付费：哪个环节开始漏钱/漏客户，就升级哪个环节。",
    rows: [
      ["市场研究", "Ahrefs 或 Semrush 二选一 + 竞品数据库", "SEO 成主渠道后再买，只买一个"],
      ["品牌网站", "独立站 + 帮助中心 + 数据分析（Plausible/PostHog）", "转化与留存开始可测"],
      ["获客", "营销邮件（Brevo/MailerLite）+ 交易邮件（Resend）分开", "交易与营销邮件必须分流保送达"],
      ["销售", "HubSpot CRM 免费/入门档或 Attio/Pipedrive", "线索量上来后表格会漏跟进"],
      ["支付交付", "MoR/网关 + 多币种账户（Airwallex 等）+ 对账", "收款与资金管理分开治理"],
      ["客服", "Crisp/Help Scout 共享收件箱 + 知识库", "问题量超过邮箱可承受时升级"],
      ["财务", "Xero/QuickBooks/Zoho Books + 电子签名", "记账与合同正规化"],
    ] },
  { key: "auto", name: "AI 自动化型", stage: "增长期：收入稳定、重复劳动成瓶颈", budget: "500–1500 美元/月（增长阶段预算带）",
    principle: "自动化已跑通的流程，不自动化混乱：脚本/API/Webhook/定时任务/MCP 优先，编排工具选修。",
    rows: [
      ["AI 生产力", "主力模型 + 经营中枢资料库 + AI 任务卡体系", "资料库质量决定 AI 产出质量"],
      ["获客", "内容复用流水线 + 渠道实验自动化报表", "人定选题与终审，机器做分发"],
      ["销售", "CRM 自动跟进提醒 + 报价/合同半自动生成", "承诺类内容人工确认"],
      ["支付交付", "权益/续费/欠费重试/对账全自动 + 异常告警", "资金链路自动化必须有日志"],
      ["客服", "知识库 + AI 草稿（人工发送）或 Intercom", "AI 不自动处理退款与承诺"],
      ["运营", "经营看板（访问/激活/转化/收入/退款/成本）", "每周看数做决策"],
      ["自动化", "脚本/API/Webhook/定时/MCP；跨系统编排选修并评估权限与维护", "不为工具而工具"],
    ] },
];
export const BIZ_BUDGET_BANDS: [string, string, string][] = [
  ["极简验证期", "0–50 美元/月", "产品构想与早期验证"],
  ["正式启动期", "50–150 美元/月", "官网、AI、邮件、基本运营"],
  ["专业运营期", "150–500 美元/月", "多产品、数据分析、自动化"],
  ["增长阶段", "500–1500 美元/月", "专业营销、付费数据、更多基础设施"],
];
export const BIZ_BUDGET_ADDONS: { id: string; label: string; low: number; high: number }[] = [
  { id: "seo", label: "专业 SEO 工具（Ahrefs/Semrush 二选一）", low: 80, high: 200 },
  { id: "crm", label: "付费 CRM", low: 15, high: 60 },
  { id: "support", label: "客服系统（共享收件箱/知识库）", low: 25, high: 100 },
  { id: "email", label: "邮件服务升级（营销+交易）", low: 20, high: 80 },
  { id: "finance", label: "记账软件 + 电子签名", low: 20, high: 70 },
  { id: "analytics", label: "数据分析与监控升级", low: 20, high: 80 },
  { id: "ai", label: "AI 模型与编程工具升级", low: 40, high: 150 },
];

// ---------- 4) 全球收款决策树 ----------
export interface PayQuestion { id: string; question: string; options: string[] }
export const PAY_QUESTIONS: PayQuestion[] = [
  { id: "entity", question: "经营主体在哪里、是什么类型？", options: ["中国大陆企业/个体户", "中国香港公司", "海外公司（美/英/新/欧等）", "还没有主体（个人）"] },
  { id: "product", question: "卖什么？", options: ["SaaS / 软件订阅", "数字产品（模板/课程/插件）", "实体商品", "服务（项目/咨询/外包）"] },
  { id: "customer", question: "客户主要在哪些国家？", options: ["以美国为主", "以欧洲为主", "全球分散多国", "以亚洲/单一国家为主"] },
  { id: "b2b", question: "客户类型？", options: ["B2C 个人为主", "B2B 企业为主", "两者都有"] },
  { id: "billing", question: "收费方式？", options: ["一次性付款", "订阅（月/年）", "两者都有 / 按用量"] },
  { id: "scale", question: "预期规模？", options: ["刚起步，月流水小", "已有稳定流水", "规模较大，需要定制费率/专人对接"] },
];
export interface PayAdvice { title: string; route: string; why: string[]; verify: string[]; avoid: string[] }
export function payAdvice(a: number[]): PayAdvice {
  const [entity = 0, product = 0, customer = 0, b2b = 0, billing = 0] = a;
  const digital = product === 0 || product === 1;
  if (entity === 3) return {
    title: "先定主体，再谈收款",
    route: "不要以个人身份硬开企业支付。先确定用哪个法律主体签约、收款、报税，再按主体走下方路径；验证期可用平台代收（应用商店/课程平台等）小步测试。",
    why: ["支付平台审核的是主体与业务真实性，个人借壳是冻结与资金损失的高发区", "主体决定税务、合同与客户责任，不是注册完再想"],
    verify: ["目标平台对个人卖家的政策与结算规则", "所在地的经营与税务登记要求（咨询专业人士）"],
    avoid: ["借用他人身份/公司开通支付", "虚构地址与业务资料"] };
  if (product === 2) return {
    title: "实体商品：平台代收 + 独立站收款分工",
    route: "起步用平台代收（电商平台结算到多币种账户）；独立站用 Shopify 等建站收款，通道资格按主体注册地逐项核。关税/进口税与物流写进定价。",
    why: ["实体商品的税务重点是关税与进口环节，不是数字产品的 VAT/GST 逻辑", "平台先解决流量与信任，独立站沉淀品牌与复购"],
    verify: ["建站平台收款通道对你的主体是否开放", "目标国进口税、标签与产品认证要求", "退货地址与成本谁承担"],
    avoid: ["把数字产品 MoR 套到实体商品上", "低报货值清关"] };
  if (product === 3 || b2b === 1) return {
    title: "B2B/服务：对公收款优先",
    route: "合同+发票+对公汇款为主线：多币种企业账户（如 Airwallex，资格按主体核）接收电汇，或平台/银行跨境汇款；小额标准化服务可加支付链接作补充。",
    why: ["企业客户要合同、发票与对公账户，B2C 支付工具解决不了", "回款周期与坏账风险靠合同条款管理，不靠支付工具"],
    verify: ["多币种账户对你的主体与业务类别是否开放", "合同中的付款条件、知识产权与责任上限", "跨境服务收入的税务处理（咨询专业人士）"],
    avoid: ["用个人账户收企业款项", "无合同先交付"] };
  if (digital && entity === 0) return {
    title: "中国大陆主体卖数字产品：优先核 MoR 资格",
    route: "优先研究符合主体资格的 MoR（如 Paddle 等）：由 MoR 作为法律卖家处理多国间接税（VAT/GST/销售税）、发票与拒付，你与 MoR 结算。Airwallex 可作多币种账户接收结算款，但大陆企业开户/KYC 不等于全面在线收单资格，Payments 能力与支付方式受主体注册地限制。",
    why: ["数字产品卖全球，间接税按客户所在地征收，自行注册申报多国不现实", "大陆主体直接开 Stripe 等网关通常受资格限制，不要虚构资料绕过"],
    verify: ["MoR 对大陆卖家的资格、产品类别、结算币种与周期", "结算款入境的申报与记账方式（咨询会计/税务顾问）", billing === 1 ? "订阅续费、取消与欠费重试由谁处理" : "退款政策与拒付责任划分"],
    avoid: ["为了开通支付虚构海外地址或借用身份", "以为用了 MoR 就不用记账与申报自身收入"] };
  if (digital && entity !== 0) return {
    title: "海外主体卖 SaaS/数字产品：网关与 MoR 二选一算总账",
    route: "两条路对比：① Stripe 等网关自营收款 + 自行处理多国间接税（或用税务工具）；② MoR（Paddle，或 Stripe Managed Payments——成功交易另加 3.5% 再加标准处理费，资格受限，2026-12-21 核）把间接税、拒付与账单支持外包。客户越分散、欧洲占比越高，MoR 省下的合规成本越明显。",
    why: ["网关费率低但税务与拒付自己扛；MoR 费率高但责任转移", customer === 1 ? "欧洲客户为主时 VAT 合规是硬成本" : "客户国家越分散，自行申报成本越高"],
    verify: ["主体所在地是否在 MoR/网关支持名单", "产品类别是否在可售范围", billing !== 0 ? "订阅全生命周期（续费/取消/欠费/权益回收）支持情况" : "一次性付款的退款与拒付规则"],
    avoid: ["只比表面费率不算税务与人力成本", "Lemon Squeezy 已关闭新店注册、2027-03-31 停止处理付款，不要作为新项目基础设施"] };
  return {
    title: "先核资格，再选工具",
    route: "按主体→产品→客户国家顺序逐项核对网关/MoR/多币种账户/平台代收四类定位，不要先注册再想业务。",
    why: ["四类工具解决的是不同问题：收单、法律卖家责任、资金账户、平台结算"],
    verify: ["每类工具对你的主体与产品是否开放"],
    avoid: ["虚构资料开通任何支付账户"] };
}
export const PAY_COMPARE: [string, string, string, string][] = [
  ["定位", "支付网关（如 Stripe）", "Merchant of Record（如 Paddle、Stripe Managed Payments）", "多币种账户（如 Airwallex、Wise）/ 平台代收"],
  ["法律卖家", "你自己", "MoR 是法律卖家", "你自己（平台代收按平台规则）"],
  ["间接税 VAT/GST/销售税", "你负责（可配税务工具）", "MoR 计算、收取、申报", "你负责"],
  ["适合", "有合格主体、想自控计费与数据", "数字产品/SaaS 卖全球、不想多国申报", "接收结算款、换汇、付供应商 / 平台内销售"],
  ["关键限制", "开户资格受主体注册地限制", "卖家与产品类别资格、费率更高", "能开账户 ≠ 能全面在线收单，能力受主体限制"],
];
export const PAY_WEBHOOK_CHECKS = [
  "Webhook 验签：校验签名与时间戳，伪造通知直接拒绝",
  "幂等：同一事件重复到达只处理一次（事件 id 去重）",
  "以服务端验证通知开通权益，不以支付成功页为准",
  "退款/拒付通知自动回收权益并留记录",
  "续费失败有重试与宽限期，取消后到期回收",
  "每日对账：支付平台流水 vs 订单 vs 权益状态",
];
export const PAY_CHECK_IDS = PAY_WEBHOOK_CHECKS.map((_, i) => `ops-pay-${i + 1}`);

// ---------- 5) 90 天出海经营计划 ----------
export interface Plan90Phase {
  id: string; days: string; name: string; goal: string;
  tasks: string[]; deliverables: string[]; gate: string[];
}
export const PLAN90: Plan90Phase[] = [
  { id: "p1", days: "第 1–15 天", name: "建立基础设施", goal: "市场、品牌、域名、邮箱、独立站、资料库就位，能被客户找到并联系。",
    tasks: ["完成模式诊断并锁定主线模式与目标客户", "竞品数据库与用户抱怨清单（市场研究系统）", "注册域名、配 DNS/HTTPS、企业邮箱", "独立站上线：首页/产品/定价/隐私/条款/退款/帮助", "建经营资料库（产品/客户/竞品/定价/SOP）", "接 Search Console 与基础数据分析"],
    deliverables: ["独立站可访问", "企业邮箱可收发", "竞品矩阵与一句话定位"],
    gate: ["陌生人 30 秒看懂卖什么、多少钱、怎么联系", "必备页面齐全，邮箱 SPF/DKIM 通过"] },
  { id: "p2", days: "第 16–30 天", name: "建立产品与交易系统", goal: "MVP 可用、账号与数据库就绪、支付与交付真实跑通一笔钱。",
    tasks: ["MVP 核心流程上线（账号/数据库/权限）", "走收款决策树，核资格并开通收款通道", "支付通知→权益开通→欢迎邮件全链路", "交易邮件与营销邮件分流配置", "退款/取消/拒付 SOP 与 FAQ 前 10 问", "真实小额交易全程演练并对账"],
    deliverables: ["可收费的 MVP", "自动交付链路", "退款与客服 SOP"],
    gate: ["真实付款后权益自动开通、退款后自动回收", "重复/伪造通知不会重复开通"] },
  { id: "p3", days: "第 31–60 天", name: "建立获客系统", goal: "一个主渠道跑出真实注册/付费，邮件名单开始沉淀。",
    tasks: ["选定主渠道并做渠道实验表", "SEO 内容：围绕用户原话问题持续发布", "社区参与与产品发布（Product Hunt 等）", "邮件订阅入口、免费样品与欢迎序列", "CRM 上线：线索录入与跟进节奏", "每周复盘：访问/注册/付费/结论"],
    deliverables: ["渠道实验数据", "邮件名单", "CRM 跟进记录"],
    gate: ["至少一个渠道带来真实付费或合格线索", "能算出单客获取成本的大致范围"] },
  { id: "p4", days: "第 61–90 天", name: "自动化与经营优化", goal: "重复劳动自动化、客服知识库成型、数据看板与财务合规闭环。",
    tasks: ["第一条核心自动化上线（日志/告警/手动开关）", "客服三级体系：知识库+AI 草稿+人工", "经营看板：访问/激活/转化/留存/收入/退款/成本", "月度账与对账节奏固定，合规清单复核", "工具订阅审计：砍掉没在用的", "90 天复盘：继续/调整/关停决策"],
    deliverables: ["自动化工作流", "经营看板", "月度账与复盘结论"],
    gate: ["每周看数做一次决策并记录", "月度净利润算得清、凭证可追溯"] },
];
export const PLAN90_CHECK_IDS = PLAN90.flatMap((p) =>
  p.tasks.map((_, i) => `ops90-${p.id}-${i + 1}`));
export const BIZ_ALL_CHECK_IDS = [...BIZ_SYSTEM_CHECK_IDS, ...PAY_CHECK_IDS, ...PLAN90_CHECK_IDS];

// ---------- 搜索条目（入全站条目库，可收藏/清单/已掌握） ----------
const bizItem = (x: Partial<Item> & Pick<Item, "id" | "title" | "summary">): Item => ({
  kind: "knowledge", level: "常用", category: "出海经营系统",
  points: [], pitfalls: [], tags: ["出海经营", "一人公司"], source: BIZ_OPS_SOURCE, ...x,
});
export const BIZ_ITEMS: Item[] = [
  bizItem({ id: "biz-mode-diagnosis", title: "一人公司模式诊断（SaaS/数字产品/跨境电商/B2B/AI 服务/综合型）", level: "必备",
    summary: "先定模式再选工具：六种模式的经营重点、风险与工具档位完全不同，诊断结果服务端保存。",
    points: BIZ_MODES.map((m) => `${m.name}：${m.tagline}`), related: ["pf-k-idea", "sc-global"] }),
  bizItem({ id: "biz-ten-systems", title: "出海经营十系统总图", level: "必备",
    summary: "市场研究→产品研发→AI 生产力→品牌网站→海外获客→销售转化→支付交付→客户服务→自动化→财务合规，缺哪补哪。",
    points: BIZ_SYSTEMS.map((s) => `${s.no}. ${s.name}：${s.question}`), related: ["pf-k-growth", "pf-k-finance-legal"] }),
  bizItem({ id: "biz-tool-tiers", title: "三档工具组合与预算（极简/专业/AI 自动化）", level: "必备",
    summary: "极简验证 0–50、正式启动 50–150、专业运营 150–500、增长 500–1500 美元/月；预算规划不是报价。",
    points: BIZ_TIERS.map((t) => `${t.name}（${t.budget}）：${t.principle}`),
    pitfalls: ["工具买在验证之前，订阅费先把公司拖死", "同类工具买两个（两个 SEO 套件、两个 CRM）"],
    related: ["pf-k-pricing", "soc-unit-margin"] }),
  bizItem({ id: "biz-mor", title: "Merchant of Record（MoR）是什么", kind: "concept", level: "必备",
    summary: "MoR 是法律上的卖家：代收付款并处理多国间接税（VAT/GST/销售税）、发票与拒付；不消除你自身的所得税、记账与经营义务。",
    points: ["Paddle：数字产品/SaaS 的 MoR，处理多国间接税", "Stripe Managed Payments：成功交易另加 3.5% 再加标准处理费，资格受限（2026-12-21 核）", "Lemon Squeezy 已关闭新店注册、2027-03-31 停处理，不作新项目推荐"],
    related: ["pf-k-payment", "sc-paid"] }),
  bizItem({ id: "biz-global-payment", title: "全球收款决策树（主体→产品→客户国家）", level: "必备",
    summary: "先问主体、产品类型、客户国家、B2B/B2C、一次性/订阅、规模，再分网关/MoR/多币种账户/平台代收。",
    points: ["不要为了开通支付虚构地址、借用身份或提供不真实资料", "Airwallex 大陆企业开户/KYC 不等于全面在线收单资格", "以服务端验证通知开通权益，不以成功页为准"],
    related: ["pf-k-payment", "pf-tr-refund-dispute"] }),
  bizItem({ id: "biz-airwallex", title: "Airwallex 定位：多币种账户不等于在线收单", kind: "concept",
    summary: "大陆企业有开户与 KYC 路径，可作多币种账户收结算款、换汇与付款；Payments 在线收单能力与支付方式受主体注册地限制，逐项核官方说明。",
    points: ["区分四件事：开账户、收结算款、对外付款、在线收单", "能开账户不等于能全面接受海外在线付款"],
    related: ["biz-global-payment", "pf-k-payment"] }),
  bizItem({ id: "biz-crm-minimal", title: "CRM 最小字段与跟进节奏", kind: "template",
    summary: "客户/来源/需求原话/阶段/金额/下次跟进日/流失原因；报价后 2/5/10 天提醒，B2B 与服务模式从第一天记录。",
    points: ["HubSpot CRM 免费档起步，表格也能起步", "线索记在聊天记录里等于没记"],
    related: ["sc-freelance", "pf-k-pricing"] }),
  bizItem({ id: "biz-email-split", title: "交易邮件与营销邮件必须分开", kind: "concept",
    summary: "验证码/收据/通知走交易邮件（如 Resend），订阅推广走营销邮件（如 Brevo/MailerLite），混发毁送达率与域名信誉。",
    points: ["SPF/DKIM/DMARC 先配好再发信", "营销名单必须可退订、可导出"],
    related: ["pf-k-growth", "pf-k-growth"] }),
  bizItem({ id: "biz-support-3tier", title: "客户支持三级体系（FAQ→AI 草稿→人工）",
    summary: "知识库自助解决高频问题，AI 只起草回复，退款与承诺人工处理；响应时限公开且做得到。",
    points: ["前 10 个高频问题先写成公开 FAQ", "每个新问题沉淀回知识库"],
    related: ["pf-k-support", "pf-k-support", "sc-kb"] }),
  bizItem({ id: "biz-90days", title: "90 天出海经营计划（四阶段打卡）", level: "必备",
    summary: "1–15 基础设施、16–30 产品与交易、31–60 获客、61–90 自动化与优化；目标是可运行商业闭环，不承诺盈利。",
    points: PLAN90.map((p) => `${p.days} ${p.name}：${p.goal}`),
    related: ["pf-k-launch", "pf-k-analytics"] }),
  bizItem({ id: "biz-automation-boundary", title: "自动化边界：脚本/API/Webhook/MCP 优先", kind: "concept",
    summary: "先用脚本、API、Webhook、定时任务与 MCP 跑通；跨系统编排工具只作选修，先评估自托管、权限与维护成本。付款/退款/法律承诺/敏感数据人工审批。",
    points: ["每条自动化有日志、失败告警与手动开关", "给自动化最小权限"],
    related: ["sc-auto", "pf-k-analytics"] }),
  bizItem({ id: "biz-market-research", title: "海外市场研究：趋势、抱怨与竞品差评",
    summary: "Google Trends 看趋势，Reddit/Product Hunt/G2 挖用户抱怨，竞品矩阵找未满足需求；有人付费才算市场。",
    points: ["竞品行：产品/定价/渠道/差评/未满足需求/切入点", "SEO 工具验证后再买且只买一个"],
    related: ["pf-k-competitor", "pf-tpl-competitor-matrix"] }),
];

export const BIZ_SYNONYMS: Record<string, string[]> = {
  "出海经营": ["出海经营十系统", "一人公司模式诊断", "90 天出海经营计划", "全球收款决策树"],
  "工具箱": ["三档工具组合", "出海经营十系统"],
  "90天": ["90 天出海经营计划", "出海经营"],
  "90 天": ["90 天出海经营计划"],
  "crm": ["CRM 最小字段", "销售转化", "客户跟进"],
  "邮件营销": ["交易邮件与营销邮件", "海外获客", "邮件订阅"],
  "mor": ["Merchant of Record", "Paddle", "全球收款"],
  "paddle": ["Merchant of Record", "全球收款决策树"],
  "airwallex": ["多币种账户", "全球收款决策树", "空中云汇"],
  "空中云汇": ["Airwallex", "多币种账户"],
  "全球收款": ["全球收款决策树", "Merchant of Record", "支付与交付"],
  "独立站": ["品牌与网站", "出海经营十系统"],
  "市场研究": ["海外市场研究", "竞品差评", "Google Trends"],
  "客户支持": ["客户支持三级体系", "知识库", "FAQ"],
  "财务合规": ["财务与合规", "月度账", "出海经营十系统"],
  "模式诊断": ["一人公司模式诊断"],
  "跨境电商": ["一人公司模式诊断", "平台代收"],
  "数字产品": ["一人公司模式诊断", "Merchant of Record"],
  "工作台": ["我的经营工作台", "我的项目", "周运营复盘"],
  "经营工作台": ["我的经营工作台", "竞品与市场", "获客实验", "CRM 跟进"],
  "我的项目": ["我的经营工作台", "经营项目"],
  "竞品": ["竞品与市场记录", "海外市场研究", "竞品差评"],
  "工具栈": ["工具栈与预算", "三档工具组合"],
  "获客实验": ["获客实验记录", "渠道实验", "CAC", "ROAS"],
  "周复盘": ["周运营复盘", "经营工作台"],
  "周报": ["周运营复盘"],
  // P2 模板与自动化
  "模板": ["经营模板库", "邮件模板", "客服话术"],
  "经营模板": ["经营模板库", "我的模板"],
  "邮件模板": ["欢迎邮件序列", "冷邮件", "跟进邮件"],
  "冷邮件": ["冷邮件 B2B", "邮件模板"],
  "客服话术": ["退款处理回复", "故障致歉", "差评回复"],
  "自动化": ["自动化清单", "自动化成熟度", "工作流蓝图"],
  "月度报告": ["月度经营报告", "月复盘"],
  "月报": ["月度经营报告"],
  "行动清单": ["一键生成行动", "待办"],
  "待办": ["行动清单"],
};

// 搜索直达入口（系统/档位/计划/诊断/决策树全文进索引）
export interface BizSearchEntry { id: string; title: string; hash: string; text: string }
export const BIZ_SEARCH_ENTRIES: BizSearchEntry[] = [
  { id: "mode", title: "一人公司模式诊断", hash: "#/product/ops-mode",
    text: `模式诊断 SaaS 数字产品 跨境电商 B2B 外贸 AI 自动化服务 综合型 ${BIZ_MODES.map((m) => `${m.name} ${m.tagline} ${m.focus.join(" ")} ${m.risks.join(" ")}`).join(" ")}` },
  ...BIZ_SYSTEMS.map((s) => ({
    id: `sys-${s.id}`, title: `出海经营系统 ${s.no} · ${s.name}`, hash: `#/product/ops-sys-${s.id}`,
    text: [s.name, s.question, s.goal, s.minimal, ...s.actions, ...s.tools, s.template,
      ...s.pitfalls, ...s.acceptance, ...s.checklist].join(" "),
  })),
  ...BIZ_TIERS.map((t) => ({
    id: `tool-${t.key}`, title: `工具组合 · ${t.name}`, hash: `#/product/ops-tool-${t.key}`,
    text: [t.name, t.stage, t.budget, t.principle, ...t.rows.flat()].join(" "),
  })),
  { id: "tools-all", title: "三档工具组合与预算 / 工具箱", hash: "#/product/ops-tools",
    text: `工具箱 预算 ${BIZ_BUDGET_BANDS.flat().join(" ")} ${BIZ_TOOLS.map((t) => `${t.name} ${t.role} ${t.alternative} ${t.chinaNote}`).join(" ")}` },
  { id: "pay", title: "全球收款决策树（MoR/Paddle/Airwallex/Stripe）", hash: "#/product/ops-pay",
    text: `全球收款 MoR Merchant of Record Paddle Airwallex 空中云汇 Stripe Managed Payments 多币种账户 平台代收 Webhook 验签 幂等 退款 续费 取消 拒付 对账 ${PAY_COMPARE.flat().join(" ")} ${PAY_WEBHOOK_CHECKS.join(" ")}` },
  ...PLAN90.map((p) => ({
    id: `plan90-${p.id}`, title: `90 天计划 · ${p.days} ${p.name}`, hash: `#/product/ops90-${p.id}`,
    text: [p.days, p.name, p.goal, ...p.tasks, ...p.deliverables, ...p.gate].join(" "),
  })),
  { id: "plan90-all", title: "90 天出海经营计划", hash: "#/product/ops-plan90",
    text: `90天 90 天 出海经营计划 ${PLAN90.map((p) => `${p.days} ${p.name} ${p.goal}`).join(" ")}` },
  // P1 经营工作台：搜索直达各模块
  { id: "ws-overview", title: "我的经营工作台（总览与下一步建议）", hash: "#/product/ws-overview",
    text: "经营工作台 我的工作台 我的项目 经营项目 总览 下一步建议 本月目标 工具月成本 CRM 待跟进 周复盘" },
  { id: "ws-project", title: "工作台 · 我的项目", hash: "#/product/ws-project",
    text: "我的项目 经营项目 新建项目 业务模式 目标市场 目标客户 定价模式 收款方案 本月目标 归档" },
  { id: "ws-competitors", title: "工作台 · 竞品与市场记录", hash: "#/product/ws-competitors",
    text: "竞品 竞品记录 市场记录 竞品定价 获客渠道 威胁等级 可借鉴点 切入点" },
  { id: "ws-tools", title: "工作台 · 工具栈与预算", hash: "#/product/ws-tools",
    text: "工具栈 我的工具 预算 月成本 年化成本 续费 超支 一键带入工具组合" },
  { id: "ws-experiments", title: "工作台 · 获客实验", hash: "#/product/ws-experiments",
    text: "获客实验 渠道实验 CTR CPC 转化率 CAC ROAS 假设 结论 获客成本" },
  { id: "ws-crm", title: "工作台 · CRM 跟进", hash: "#/product/ws-crm",
    text: "CRM 客户跟进 线索 试用 客户 合作伙伴 跟进到期 逾期 预计金额" },
  { id: "ws-weekly", title: "工作台 · 周运营复盘", hash: "#/product/ws-weekly",
    text: "周复盘 周报 周运营 访问 注册 付费用户 收入 支出 净收入 环比 趋势" },
  { id: "ws-data", title: "工作台 · 导出与导入", hash: "#/product/ws-data",
    text: "导出 导入 JSON CSV 备份 恢复经营数据 清空经营数据 biz-workspace/2" },
  // P2 模板与自动化：搜索直达
  { id: "tpl-templates", title: "经营模板库（变量填充 / 我的模板）", hash: "#/product/tpl-templates",
    text: "经营模板库 模板 邮件模板 客服话术 冷邮件 欢迎邮件序列 试用激活 付费转化 流失挽回 跟进邮件 竞品拆解表 用户访谈提纲 差评挖掘 市场规模估算 PRD精简版 定价页文案 落地页结构 上线检查清单 SEO文章大纲 短视频脚本 社媒帖子 发布稿 冷启动清单 演示脚本 报价单结构 异议处理 成交确认 FAQ结构 退款处理 故障致歉 功能请求回复 差评回复 月度对账表 发票信息清单 隐私政策要点 服务条款要点 周复盘模板 月复盘模板 实验复盘 关停转向决策表 变量填充 我的模板 收藏模板" },
  { id: "tpl-automation", title: "自动化清单与工作流蓝图（成熟度 L0–L3）", hash: "#/product/tpl-automation",
    text: "自动化 自动化清单 工作流蓝图 市场研究自动化 内容生产自动化 获客跟进自动化 销售转化自动化 客户服务自动化 经营分析自动化 自动化成熟度 L0 L1 L2 L3 Webhook验签 幂等 SPF DKIM DMARC 异常告警 权限最小化 密钥管理 人工审批 AI草稿" },
  { id: "tpl-actions", title: "行动清单（一键生成待办）", hash: "#/product/tpl-actions",
    text: "行动清单 待办 一键生成行动 逾期跟进 临近续费 实验待结论 周复盘缺失 自动化未完成 90天下一项 优先级 截止日" },
  { id: "tpl-report", title: "月度经营报告", hash: "#/product/tpl-report",
    text: "月度经营报告 月度报告 月报 月复盘 核心指标 上月对比 工具成本 获客实验汇总 CRM管线 竞品变化 趋势图 报告快照" },
];

// 内容精简改指后去重：十系统互链改指承接条目后去重。
for (const sys of BIZ_SYSTEMS) sys.itemIds = [...new Set(sys.itemIds)];
