// 旧项目迁移层：来源为用户上传的 ai-fullstack-guide-src.tar.gz
// （解压副本 workspace/ai-fullstack-guide-review/ai-fullstack-guide，迁移日期 2026-12-20）。
// 原则：不按旧课程阶段原样塞回，按当前 12 大知识域重组；与现有条目重复的合并增厚
// （见 MIGRATION_ENRICH，key 为现有条目 id，原 id 不变，收藏/清单/已掌握不丢失），
// 现有库缺失的新增条目（id 以 mig- 开头）并标注来源与等级。
// 旧内容修正：阶段数统一为 stage0–stage9 共 10 个阶段（旧文案 9/10 不一致已弃用）；
// 模型/价格说法不写死版本与数字，统一标注复核日期以官网为准；
// 职业口诀与绝对化口号弱化为选型参考；旧测验（可猜选项）改成自测/验收清单。
import type { Level } from "./data";

export const MIGRATION_SOURCE = "旧项目迁移 · ai-fullstack-guide";
export const MIGRATION_DATE = "2026-12-20";

export interface CodeSample { title: string; language: string; code: string; note: string }
export interface Enrich {
  points?: string[];
  pitfalls?: string[];
  code?: CodeSample;
  selfCheck?: string[];
  source: string;
}

// ---------- 合并增厚：旧内容并入现有条目（不新增条目） ----------
export const MIGRATION_ENRICH: Record<string, Enrich> = {
  "d1-k2": { source: "aiCodingData 四层范式",
    points: ["四层是逐层叠加不是四选一：Vibe 探索、Spec 定契约、Agentic 跑闭环、Harness 控边界",
      "Agent = Model + Harness：模型决定生成能力，Harness 决定可靠性、权限与审计",
      "判断用哪层先问核心问题：能否快速做出来 / 是否按正确要求做 / 能否完成工程闭环 / 如何安全可审计"],
    selfCheck: ["能说清你的当前项目处在哪一层、为什么", "能指出一个不该用 Vibe 直接交付的场景"] },
  "d1-k4": { source: "aiCodingData 工作模型 + AICodingView 权限模型",
    points: ["五项决策权保留给人：业务目标与优先级、架构方向与关键取舍、风险边界、高风险操作批准、最终验收与部署",
      "工作模型：人定目标与验收 → Spec 转可验证契约 → Agent 分析实现测试 → Harness 控权限与门禁 → 人审查合并"],
    selfCheck: ["列出你项目里必须人工确认的 3 类操作"] },
  "d2-k1": { source: "stage0 文件系统与路径机制",
    points: ["文件找不到（ENOENT）先打印当前工作目录 pwd / process.cwd() 核对基准",
      "路径拼接用 path.join / path.resolve，不要字符串相加；用户输入拼路径要防路径穿越（../../）",
      "源码与 JSON 用 UTF-8 无 BOM，避免解析崩溃"],
    code: { title: "安全拼路径（Node.js）", language: "typescript",
      code: "import path from 'path';\nconst safePath = path.resolve(process.cwd(), 'data', 'uploads', 'file.txt');\n// 不要：__dirname + '/' + userInput（跨平台易错 + 路径穿越）",
      note: "path.resolve 按操作系统自动选分隔符；涉及用户文件名时还要校验结果仍在目标目录内。" },
    selfCheck: ["能区分绝对/相对路径并说清相对路径的基准", "能解释路径穿越为什么危险"] },
  "d2-k2": { source: "stage0 高频终端命令字典",
    points: ["高频组合：查进程与端口、看日志尾部、查磁盘与内存、Git 状态与差异、包安装与脚本运行",
      "命令先看懂再执行：让 AI 逐参数解释，尤其删除、改权限、远程脚本类命令"] },
  "d2-k3": { source: "stage0 环境变量 + stage2 前端变量隔离",
    points: ["前端构建工具只暴露带特定前缀的变量（如 VITE_），且会打进浏览器代码——放进去的 Key 等于公开",
      "服务端密钥与前端公开配置必须分开：能进前端的只有可公开的地址与开关"],
    pitfalls: ["把模型 API Key 写成 VITE_ 前缀变量，等于把钱包发给每个访客"],
    selfCheck: ["检查你的项目：浏览器里能看到的变量有没有秘密"] },
  "d2-k6": { source: "stage0 编程通用核心概念",
    points: ["补齐 11 大概念地图：变量、条件、循环、函数、数据结构、模块、异常、异步、类/对象、I/O、报错堆栈",
      "异步是 AI 应用的日常：等模型、等网络、等文件时不阻塞其他事"] },
  "d2-k8": { source: "stage7 Git 分支与密钥防泄漏",
    points: ["分支保护主线：功能分支开发、审查后合并；智能体改动更适合隔离分支或 worktree",
      "提交前自动扫描密钥（pre-commit / gitleaks 类工具），把泄漏挡在 push 之前"],
    selfCheck: ["你的仓库有没有 .gitignore 覆盖 .env 与本地数据", "Key 一旦 push 到公开仓库，第一步是立即轮换而不是删文件"] },
  "d3-k1": { source: "ecosystemData 工具形态与能力矩阵",
    points: ["按形态选：编辑器插件（轻）、独立 AI IDE（沉浸）、CLI/背景智能体（自主）、平台型（托管）",
      "能力维度：代码库索引、长期记忆、Agent 闭环、多智能体、BYOK 自带 Key、Skills/命令扩展、worktree 隔离、MCP 连接"] },
  "d3-k5": { source: "ecosystemData 模型与 BYOK（已去除时效性说法）",
    points: ["选型看任务实测而不是榜单：同一批真实样例跑质量、延迟、成本三项",
      "BYOK（自带 Key）能换模型与控成本，但 Key 保管与用量监控也归你",
      "模型版本与价格变化快，本站不写死具体型号结论，复核日期见页脚，以官网为准"] },
  "d4-k3": { source: "aiCodingData SPEC 载体",
    points: ["SPEC 是当前功能的可验证契约，建议放 docs/specs/<功能名>.md 并随需求同步更新",
      "规格里必须有异常路径与非目标，只有主路径的规格会让 AI 自行脑补"] },
  "d4-k4": { source: "aiCodingData 文档载体分层",
    points: ["分层加载：AGENTS.md 常驻短规则、SPEC 管当前功能、CONTEXT.md 存长期业务事实、ARCHITECTURE+ADR 记架构与决策原因、API/数据契约管接口",
      "给 AI 的文档三原则：高信号短而准、可执行可验证、分层按需加载"] },
  "d4-k6": { source: "aiWorkflowChapter 代码审查清单",
    points: ["审查五查：硬编码密钥、鉴权与越权、SQL 注入与路径安全、超时与重试、写操作幂等",
      "AI 生成代码的最终责任在交付者：审查与测试不能外包给生成者自己"],
    selfCheck: ["用五查过一遍你最近一次 AI 改动"] },
  "d4-k7": { source: "aiCodingData 六个 Skills",
    points: ["可沉淀的六步：需求澄清、创建/更新 SPEC、实施计划、TDD 实现、独立审查、交付检查",
      "不是每次任务都跑满全流程：小改动走轻路径，高风险才走全套"] },
  "d5-k1": { source: "stage1 HTML/CSS/JS 与 HTTP",
    points: ["盒模型：内容+内边距+边框+外边距；全局 box-sizing: border-box 让尺寸可预测",
      "Flex 管一维排列、Grid 管二维布局；聊天气泡、卡片墙都是这两者的组合"] },
  "d5-k2": { source: "stage2 React/TypeScript 工程化",
    points: ["UI = f(State)：界面是状态的函数，改状态不直接改 DOM；状态更新保持不可变",
      "TypeScript 是交通护栏：接口与联合类型在编译期拦截拼写与空值错误，少用 any"] },
  "d6-k1": { source: "stage1 HTTP 状态码 + stage3 REST 设计",
    points: ["状态码矩阵：200 成功、400 参数错、401 未登录、403 无权限、404 不存在、422 校验失败、429 限流、500 服务器错",
      "错误响应格式统一（code/message/详情），前端不用猜"],
    selfCheck: ["看到 401 与 403 能说清区别与下一步动作"] },
  "d6-k2": { source: "stage4 关系型数据库与 pgvector",
    points: ["先设计表与约束再写代码；索引加速查询但拖慢写入，按真实查询建",
      "需要向量检索时，PostgreSQL + pgvector 能让业务数据与向量同库，权限过滤一条 SQL 完成"] },
  "d6-k3": { source: "stage5 多租户 RBAC + stage8 RAG 权限隔离",
    points: ["多租户隔离在数据层做：查询强制带租户/用户过滤，绝不先全量检索再让模型判断权限",
      "RBAC 先分角色再分权限，管理员也不是全开"] },
  "d6-k4": { source: "stage5 安全文件上传",
    points: ["上传校验不能只信扩展名：白名单 + 文件头（Magic Bytes）+ 大小上限 + UUID 重命名",
      "大文件用预签名 URL 让浏览器直传对象存储，绕过应用服务器瓶颈"] },
  "d6-k6": { source: "stage9 Token 限流与成本治理",
    points: ["AI 接口只限 QPS 不够：一次请求可能消耗几万 Token，要同时限 TPM（每分钟 Token）与单用户额度",
      "限流计数用原子操作（如 Redis Lua）避免并发下超卖额度"] },
  "d7-k2": { source: "stage1 SSE 流式传输 + stage6 Nginx 配置",
    points: ["SSE 是服务器单向推送的文本流，适合打字机输出；需要双向实时交互再考虑 WebSocket",
      "经 Nginx 反向代理时要关缓冲（proxy_buffering off），否则流式会攒成一坨才到"],
    code: { title: "前端读取 SSE 流（fetch 版）", language: "typescript",
      code: "const res = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ q }), signal });\nconst reader = res.body!.getReader();\nconst decoder = new TextDecoder();\nwhile (true) {\n  const { done, value } = await reader.read();\n  if (done) break;\n  appendText(decoder.decode(value, { stream: true }));\n}",
      note: "配合 AbortController 支持中途取消；中断与报错要落到状态机的 error/aborted 状态。" } },
  "d7-k3": { source: "stage8 结构化 JSON 强约束输出",
    points: ["用 response_format / JSON Schema 约束输出，服务端再用类型校验（如 Pydantic/Zod）兜底",
      "校验失败走修复重试并设上限，不要无限重试烧额度"] },
  "d7-k4": { source: "stage5 切块 + stage8 混合检索与重排",
    points: ["切块带 10%–15% 重叠（Overlap）避免答案被切断在边界",
      "混合检索：BM25 抓关键词精确匹配、向量抓语义相近，RRF 融合排名；父子切块小块检索、大块喂模型",
      "重排（Rerank）用交叉编码器对候选精排，是召回质量的常见杠杆"] },
  "d7-k5": { source: "stage8 受控工具调用 + 模拟器 ReAct",
    points: ["工具参数用 Schema 强校验；敏感工具（发信、删改、支付）必须人工确认（Human-in-the-Loop）",
      "给 Agent 设步数与成本上限，循环要有停止条件与日志"] },
  "d7-k7": { source: "stage8 五维评测体系",
    points: ["评测看五维：忠实度（是否基于资料）、答案相关性、检索召回、延迟、成本",
      "评测框架可自动化打分，但样例集必须来自真实问题"] },
  "d7-k8": { source: "stage8 权限隔离与防注入",
    points: ["检索阶段先按权限过滤再算相似度：没有权限的文档根本不进提示词",
      "外部文档与用户输入都当数据不当指令，工具调用前校验参数"] },
  "d8-k1": { source: "stage3 依赖注入测试 + stage7 Mock LLM",
    points: ["外部 LLM 在 CI 里用 Mock 打桩：零成本、结果确定、不受限流影响",
      "依赖注入让测试能替换数据库与鉴权（如 dependency_overrides），测逻辑不测运气"] },
  "d8-k2": { source: "stage7 CI/CD 流水线",
    points: ["流水线顺序：安装依赖 → Lint/类型检查 → 测试 → 构建镜像 → 以 commit SHA 打标签推送",
      "镜像标签用不可变的 SHA 而不是 latest，回滚与追溯都靠它"] },
  "d8-k5": { source: "stage7 密钥防泄漏",
    points: ["Key 已 push 到公开仓库：先立即轮换/吊销，再清理历史；删文件不等于没泄漏",
      "pre-commit 扫描 + 仓库密钥扫描双保险"] },
  "d8-k6": { source: "stage9 灾难恢复 RPO/RTO",
    points: ["先定 RPO（最多丢多少数据）与 RTO（多久恢复），再选备份频率与方案",
      "全量+增量（WAL）备份并异地存放，恢复演练计时"] },
  "d8-k7": { source: "stage7 可观测性三支柱",
    points: ["三支柱：Metrics 指标、Logs 日志、Traces 链路；日志结构化 JSON 并带 trace_id 串起一次请求",
      "Sentry 类工具收集未捕获异常并告警，OpenTelemetry 做跨服务链路"] },
  "d9-k2": { source: "stage6 部署方式与 Serverless 容器",
    points: ["无状态应用才能弹性伸缩：会话与文件放外部存储，容器随时可替换",
      "Serverless 容器（如 Cloud Run 类）按请求扩缩、可缩到零，适合流量波动的 AI 接口"] },
  "d9-k5": { source: "stage9 语义缓存与成本治理",
    points: ["语义缓存用向量相似度判断重复问题，命中复用历史回答；与精确匹配缓存互补",
      "缓存要设相似度阈值与过期，答错一次会被复用很多次"] },
  "concept-26": { source: "stage1 CORS 预检握手",
    points: ["浏览器先发 OPTIONS 预检问服务器是否允许，服务器回允许的来源/方法/头，正式请求才发出",
      "CORS 是浏览器策略不是后端故障：服务端日志可能根本没收到被拦的请求"],
    selfCheck: ["能在控制台区分 CORS 拦截与 500 错误"] },
  "tpl-3": { source: "aiCodingData AGENTS.md 载体",
    points: ["AGENTS.md 是智能体的入职手册/常驻上下文：只写删掉就会让 AI 犯错的内容",
      "命令写具体（pnpm test 而不是记得测试），详细流程放 Skill 按需加载"],
    selfCheck: ["逐行问：删掉这行 AI 会不会犯错？不会就删"] },
  "tr-1": { source: "stage0 进程与端口",
    points: ["先确认占用者是不是自己已在运行的服务，再决定关进程还是换端口",
      "查占用：lsof -i :3000（macOS/Linux）或 netstat 查 PID（Windows）"] },
  "tr-2": { source: "stage1 CORS + stage3 中间件",
    points: ["后端 CORS 中间件配置允许来源、方法与头；带凭证请求不能用 * 放行",
      "先看预检 OPTIONS 的响应，再看正式请求，别只盯前端报错"] },
};

// ---------- 新增知识条目（追加到对应知识域，id 稳定） ----------
// [id, 知识域 id, 标题, 等级, 一句话, 要点(；分隔), 常见坑, 最小实践, 来源标注]
export type MigKnowledge = [string, string, string, Level, string, string, string, string, string];
export const MIG_KNOWLEDGE: MigKnowledge[] = [
  ["mig-k-process-port", "d2", "程序、进程、线程与端口", "必备", "程序是文件，进程是运行中的程序，端口是服务对外窗口；看懂这三者，本地报错少一半。", "进程有独立内存与 PID；线程共享进程内存；IP 找机器、端口找服务；常见端口：3000 前端、5173 Vite、8000 Python API、5432 PostgreSQL、6379 Redis、11434 本地模型服务", "服务起不来只会重启电脑；杀进程不确认是不是自己的服务", "启动一个本地服务，查它监听的端口与进程，再优雅关闭", "stage0"],
  ["mig-k-bind-host", "d2", "127.0.0.1 与 0.0.0.0", "必备", "127.0.0.1 只对本机开放，0.0.0.0 对所有网卡开放；容器与云服务器里绑错就连不上。", "本地开发绑 127.0.0.1 更安全；Docker/云上对外服务通常绑 0.0.0.0 再靠防火墙与反向代理收口；绑 0.0.0.0 不等于无防护裸奔", "容器里绑 127.0.0.1，宿主机怎么都访问不到；或公网直开数据库端口", "把一个服务分别绑两个地址，用另一台设备/容器验证可达性", "stage0"],
  ["mig-k-path-venv", "d2", "PATH、虚拟环境与依赖隔离", "常用", "PATH 决定命令从哪找；Python venv 与 Node 版本管理让每个项目用自己的依赖。", "which/where 查命令来源；venv 隔离 Python 包；nvm 等工具切换 Node 版本；依赖清单导出（requirements.txt/package.json）保证可复现", "全局装包互相污染；换台电脑装不回同样环境", "为一个项目建隔离环境并导出依赖清单，在干净目录复现安装", "stage0"],
  ["mig-k-async", "d2", "异步与异常处理直觉", "常用", "等网络、等模型、等文件时用异步不阻塞；异常要分清可恢复与不可恢复。", "async/await 让等待期间能处理别的事；超时与取消（AbortController）是异步的配套件；捕获异常要处理或上报，不要吞掉", "同步等模型几十秒，页面与服务一起卡死；空 catch 把错误藏起来", "写一个带超时与取消的请求，分别模拟成功、超时、取消", "stage0"],
  ["mig-k-project-docs", "d2", "项目目录与工程文档体系", "常用", "标准目录与文档让 AI 和人都能快速接手：结构、契约、运行方式、排障记录。", "根目录放说明与配置示例（.env.example）；src 放代码、docs 放规格与决策；README 写清启动/测试/部署命令；排障结论沉淀成文档而非聊天记录", "只有代码没有说明，换工具换人都要重新猜", "给你的项目补 README 三件套：怎么跑、怎么测、怎么部署", "stage0"],
  ["mig-k-paradigms", "d1", "编程范式选型：脚本 / 面向对象 / 函数式 / 声明式 / 事件驱动", "选修", "不同问题适合不同组织方式；AI 生成代码前先选范式，结构才不打架。", "过程式脚本适合一次性任务；面向对象适合业务实体多的系统；函数式适合数据转换；声明式配置适合规则与流水线；事件驱动适合异步与实时系统", "一个小脚本套三层类继承；或大业务系统全写成流水账函数", "拿你的一个功能，分别用脚本式与模块化写出结构大纲对比", "aiCodingData"],
  ["mig-k-career-map", "d1", "职业与技术选型参考：岗位、语言、框架怎么看", "选修", "把岗位分工与语言框架当选型地图看：一人公司要知道每块活对应什么能力，不必全学。", "研发执行岗把产品做出来（前端/后端/算法/数据/测试/运维）；架构与技术管理定方向控风险；非研发定需求做设计促运转；语言框架按生态与招聘/维护成本选，不按口诀选", "把速查口诀当结论；为显得专业堆不用的技术栈", "画你的产品需要的能力格子，标注自己做、AI 辅助、或外包", "careerMatrixData（口诀已弱化为参考）"],
  ["mig-k-doc-layers", "d4", "AGENTS.md / SPEC / CONTEXT / ADR 文档分层", "常用", "给 AI 的文档分层加载：常驻规则短、功能契约准、长期事实稳、决策原因清。", "AGENTS.md 入职手册常驻；SPEC 当前功能可验证契约；CONTEXT.md 长期业务事实；ARCHITECTURE+ADR 架构地图与为什么这样做；API/数据契约管接口形状", "所有规则塞进一个巨型文件，AI 注意力被稀释；或什么都不写全靠对话记忆", "为项目建 AGENTS.md 与一份 SPEC，检查每行删掉 AI 是否会犯错", "aiCodingData"],
  ["mig-k-agent-permissions", "d4", "Agent 权限模型与人工确认闸口", "必备", "能自动执行的放行，需人工确认的设闸：权限分级比事后审查便宜。", "可自动：读代码、跑测试、改草稿分支；需确认：删数据、发外部消息、改支付、部署生产；隔离环境（沙箱/临时分支/测试库）先行；全程审计日志", "给智能体生产最高权限还不看日志；或事事确认把效率清零", "列出你项目三类操作并分级：自动 / 确认 / 禁止", "aiCodingData + SpecGuardrail 模拟器"],
  ["mig-k-ai-doc-writing", "d4", "面向 AI 的文档写作规则", "常用", "AI 是字面执行者：没写的它不会自动补，写模糊的它会猜。", "高信号短而准：只写删掉会犯错的内容；可执行可验证：给命令与验收而非形容词；分层加载：常驻短、细节按需；边界与非目标写明", "文档写成愿景散文；规则互相矛盾还都标最重要", "把你的一段需求改写成可验证条目：条件、动作、验收", "aiCodingData"],
  ["mig-k-css-layout", "d5", "CSS 盒模型与 Flex / Grid 布局", "常用", "看懂盒模型与两种布局，AI 生成的界面你能改得动、排得齐。", "box-sizing: border-box 让宽高含内边距边框；Flex 一维排列管对齐与间距；Grid 二维管行列与卡片墙；响应式靠相对单位与断点而非写死像素", "用外边距硬凑对齐，换屏幕全崩；固定宽度在手机横向滚动", "用 Flex 做聊天气泡行、用 Grid 做卡片墙，各在手机宽度验证", "stage1"],
  ["mig-k-http-codes", "d5", "HTTP 状态码矩阵", "必备", "状态码是前后端的共同语言：先看码再看内容，排错快一倍。", "2xx 成功；400 参数错；401 未登录；403 已登录无权限；404 不存在；422 校验失败；429 限流稍后再试；5xx 服务器问题", "把所有错误都当网络问题重试；401 与 403 不分导致越权误判", "故意触发 401/403/404/429 各一次，记录前端该给用户的提示", "stage1"],
  ["mig-k-sse-ws", "d5", "SSE 与 WebSocket 实时通信选型", "常用", "SSE 单向推送适合 AI 打字机；WebSocket 双向适合聊天与协作。", "SSE 基于 HTTP、自动重连、实现简单；WebSocket 全双工但要管心跳与连接状态；两者都要注意代理缓冲与超时；取消生成要有明确信号", "为打字机上 WebSocket 全家桶；或用轮询硬刷流式效果", "对比你的场景：只需服务器推还是双向？据此选型并写理由", "stage1"],
  ["mig-k-dom-render", "d5", "DOM 渲染、重排重绘与事件委托", "进阶", "浏览器把 DOM+CSS 合成画面；频繁改布局会卡，事件委托让长列表更轻。", "重排改几何最贵、重绘改外观次之；批量更新与虚拟列表减少节点；事件委托在父级统一处理子元素点击", "逐条 append 千条消息还逐个绑事件，页面越聊越卡", "用事件委托重构一个消息列表的按钮处理", "stage1"],
  ["mig-k-browser-storage", "d5", "浏览器存储矩阵：Cookie / LocalStorage / IndexedDB", "常用", "三种存储容量、生命周期与安全标志不同；长对话与离线数据别塞错地方。", "Cookie 小且随请求发送，HttpOnly 防脚本读取；LocalStorage 同步简单但容量小；IndexedDB 异步大容量适合聊天记录与文件缓存；敏感令牌优先 HttpOnly Cookie", "把长对话塞 LocalStorage 爆容量；把令牌放可被脚本读的位置", "为你的应用三类数据各选一种存储并写理由", "stage1"],
  ["mig-k-react-hooks", "d5", "React Hooks 与不可变状态", "常用", "组件是状态的函数；Hooks 管状态与副作用，更新保持不可变才可预测。", "useState/useEffect/useMemo 各管一事；列表更新生成新数组而非原地改；副作用清理防泄漏与竞态；Props 向下、事件向上", "直接改状态对象导致界面不更新；副作用不清理重复请求", "写一个消息列表：新增、删除、清空都走不可变更新", "stage2"],
  ["mig-k-ts-types", "d5", "TypeScript 类型护栏与泛型直觉", "常用", "类型在编译期拦截拼写、空值与形状错误，是给 AI 代码的护栏。", "接口定义数据形状；联合类型限定取值；Record/Partial 等工具类型复用；泛型让函数对多种类型都安全；any 是放弃护栏", "满屏 any 等于没用 TS；类型与运行时校验混为一谈（外部数据仍要校验）", "给一个 API 响应定义类型并故意写错字段看报错", "stage2"],
  ["mig-k-chat-state-machine", "d5", "AI 对话状态机", "常用", "把对话界面建成状态机：空闲、连接、流式、完成、错误、已取消，防重提交与状态打架。", "状态与转移写清：发送只能从空闲触发；流式中可取消；429/500 落错误态给重试；完成态才落库；按钮可用性由状态决定而非散落判断", "用几个布尔值拼状态，出现既在加载又能重复发送的鬼状态", "画出你的对话五状态与转移条件，逐个模拟异常", "stage2 + StateMachine 模拟器"],
  ["mig-k-custom-hook", "d5", "自定义 Hook 解耦：useAIChat 模式", "进阶", "把流式请求、取消、状态转移抽成 Hook，界面只管渲染。", "Hook 暴露状态与动作（send/abort/retry）；AbortController 管取消；错误分类（限流/服务器/网络）映射用户提示；组件不直接碰 fetch 细节", "请求逻辑散落在多个组件，改一处漏三处", "把一个页面的请求逻辑抽成 Hook 并复用到第二处", "stage2"],
  ["mig-k-vite-env", "d5", "Vite 构建与前端环境变量隔离", "常用", "Vite 靠原生 ESM 快速热更新；前端变量会进浏览器，秘密绝不能放。", "开发服务器与生产构建是两回事；Tree Shaking 删未用代码；只有带前缀变量暴露给前端且人人可见；Key 必须走服务端代理", "把模型 Key 写进前端变量上线，被人扒走刷额度", "检查构建产物里有没有不该出现的字符串", "stage2"],
  ["mig-k-virtual-list", "d5", "长列表虚拟化与状态管理选型", "进阶", "数千条消息只渲染可视区；全局状态与服务端状态分开管。", "虚拟列表按滚动位置渲染窗口；本地 UI 状态用轻量 store（如 Zustand 类）；服务端数据用查询缓存（如 TanStack Query 类）管失效与重试", "全量渲染长对话卡顿；把服务端数据复制进全局状态双写不一致", "给长列表加虚拟化并对比滚动帧率与节点数", "stage2"],
  ["mig-k-backend-layers", "d6", "后端分层：Router / Service / Repository", "常用", "接口、业务、数据三层分开，AI 改代码才不牵一发动全身。", "Router 管参数与响应；Service 管业务规则；Repository 管数据读写；层间用明确数据形状通信；测试可单独测 Service", "所有逻辑写在接口函数里，改规则要翻遍全文件", "把一个接口按三层拆开，业务规则只留 Service", "stage3"],
  ["mig-k-schema-errors", "d6", "Schema 校验与全局异常处理", "常用", "入参先校验、错误统一格式：前端与用户都拿到可理解的失败。", "用 Pydantic/Zod 类 Schema 定义入参；全局异常拦截格式化 400/401/422/500；内部细节不暴露给用户；日志保留完整上下文", "参数不校验直接进业务；报错把堆栈原样返回前端", "给一个接口加 Schema 与统一错误格式，逐个触发错误", "stage3"],
  ["mig-k-di-testability", "d6", "依赖注入与可测试性", "进阶", "把数据库、鉴权、外部服务做成可替换依赖，测试与切换都容易。", "依赖注入（Depends/构造注入）解耦实现；测试时替换为假实现；连接池等重资源由容器持有复用", "代码里到处 new 真实服务，测试只能连真库真接口", "把一个外部调用改成注入依赖并写假实现测试", "stage0/stage3"],
  ["mig-k-task-queue", "d6", "后台任务与任务队列", "进阶", "耗时几分钟的活别占着请求：入队、异步处理、完成通知。", "轻量用进程内后台任务；可靠用队列（如 Celery/Redis 类）带重试与状态查询；任务要幂等；给用户进度与失败入口", "PDF 解析占请求三分钟超时；任务失败静默无痕", "把一个耗时操作改成入队+状态查询并模拟失败重试", "stage3"],
  ["mig-k-pg-vs-mysql", "d6", "PostgreSQL 与 MySQL 选型", "常用", "两者都能做业务库；需要向量、复杂查询与扩展时 PostgreSQL 更顺手。", "MySQL 生态与托管选择多；PostgreSQL 类型与扩展丰富，pgvector 让向量与业务同库；选型看团队熟悉度、托管与迁移成本而非口号", "为追新迁移数据库，业务没受益先付迁移成本", "列你的数据需求（向量/全文/地理/事务）对照两库能力", "stage4"],
  ["mig-k-orm-migration", "d6", "ORM 与数据库迁移 Migration", "常用", "用代码定义表结构、用迁移记录每次变更，数据库演进可追溯可回滚。", "ORM 参数化查询防注入；迁移文件进版本库按序执行；改表先写迁移再改代码；生产迁移要兼容新旧版本并备份", "手改线上表结构无记录；迁移与代码版本对不上", "给一张表加字段：写迁移、执行、回滚各走一遍", "stage4"],
  ["mig-k-redis", "d6", "Redis 缓存、会话与分布式锁", "进阶", "内存数据库做热点缓存、会话共享与限流计数，快但要管失效与一致性。", "缓存设过期与失效策略；会话集中存支持多实例；限流与锁用原子操作；缓存穿透/雪崩要防；Redis 不是主数据库的替代", "缓存永不过期读到旧数据；把唯一数据只放 Redis", "给一个热点接口加缓存并测命中与失效行为", "stage4"],
  ["mig-k-pgvector", "d6", "pgvector 与向量距离", "进阶", "在 PostgreSQL 里存向量并按相似度检索，业务权限与向量同库过滤。", "向量列存 Embedding；距离分欧氏、内积、余弦，按模型与归一化选；检索 SQL 同时带租户过滤与距离排序；维度必须与模型一致", "距离算子与模型不匹配，召回莫名变差；向量维度写错建表", "建一张带向量列的表，插入样例并按余弦距离查最近邻", "stage4"],
  ["mig-k-hnsw", "d6", "向量索引 HNSW 与 IVFFlat", "进阶", "近似索引让海量向量检索又快又准；HNSW 召回与速度均衡，IVFFlat 更省内存。", "HNSW 建图导航，查询快、构建与内存成本高；IVFFlat 聚类分桶，参数影响召回；索引参数要按数据量与召回目标实测；小数据量全表扫可能就够", "数据才几百条就上复杂索引；参数照抄不测召回", "同一批数据对比无索引与 HNSW 的延迟与召回", "stage4"],
  ["mig-k-doc-parse", "d6", "文档解析与文本清洗", "常用", "PDF/Word 先提取结构再清洗噪音，RAG 质量从入口决定。", "按格式选解析器（如 PyMuPDF/python-docx 类）；保留标题层级与页码供引用；清洗页眉页脚、乱码与重复空白；扫描件要 OCR 并标注置信", "把 PDF 原始文本整坨入库，引用对不上原文", "解析一份带标题的文档，检查层级与页码是否保留", "stage5"],
  ["mig-k-presigned", "d6", "预签名 URL 直传对象存储", "进阶", "服务器发一次性通行证，浏览器直传大文件到对象存储，省带宽与内存。", "服务端校验权限后生成限时预签名 URL；限制类型大小与对象键；上传完成回调确认再入库；下载同样可限时签名", "预签名过期太长或权限太宽，链接泄露即可滥用", "实现直传并验证过期链接与超限文件被拒", "stage5"],
  ["mig-k-chunking", "d6", "文本切块 Chunking 与 Overlap", "进阶", "切块决定检索粒度：太碎丢上下文，太大稀释相关性，重叠防边界截断。", "策略：固定大小、递归按标点、按语义段落、父子切块；Overlap 约 10%–15%；块带元数据（来源/页码/租户）；用评测集调参数而非拍脑袋", "切块不带来源，答案无法引用；块太大检索命中却答非所问", "同一文档用两种切块策略跑 10 个问题对比命中", "stage5/stage8"],
  ["mig-k-tenant-isolation", "d6", "多租户 RBAC 与向量元数据隔离", "必备", "共享库也要隔离：检索前按租户与角色过滤，没有权限的数据不进提示词。", "文档入库带 tenant/user 元数据；检索 SQL/过滤器强制带归属条件；SHA-256 指纹去重防重复向量化；越权测试用另一租户账号验证查不到", "先全量检索再让模型判断权限，等于把秘密先递过去", "用两个租户各传一份文档，交叉查询确认互不可见", "stage5/stage8 + RAG 模拟器"],
  ["mig-k-hybrid-search", "d7", "混合检索：BM25 + 向量 + RRF 融合", "进阶", "关键词抓精确、向量抓语义，融合排名兼得两者。", "BM25 对专有名词与编号敏感；稠密向量对同义改写敏感；RRF 按排名融合不依赖分数尺度；融合后可再重排", "只用向量查产品型号，精确匹配全丢；分数直接相加尺度打架", "构造含专有名词的问题，对比纯向量与混合检索命中", "stage8"],
  ["mig-k-rerank", "d7", "父子切块与重排 Rerank", "进阶", "小块定位、大块作答；交叉编码器精排候选，显著提升引用质量。", "父子切块：子块检索命中后取父块喂模型；Rerank 对 Top 候选逐对打分；代价是延迟与成本，按评测决定是否开启", "候选太少就重排，巧妇难为无米之炊；重排不设超时拖慢全链路", "开/关重排跑同一评测集，对比质量与延迟", "stage8"],
  ["mig-k-tool-calling-hitl", "d7", "受控工具调用与人工确认 HITL", "进阶", "Agent 能调工具才有用，能被刹车才敢用：参数校验、权限分级、人工闸口。", "工具定义清参数 Schema 与副作用；读操作可自动、写与外发需确认；步数/成本上限与停止条件；每步日志可审计", "工具参数不校验直接执行；敏感动作无确认自动外发", "设计一个查数据自动、发通知需确认的两步 Agent 并演练驳回", "stage8 + Agent 模拟器"],
  ["mig-k-fallback", "d7", "降级重试与多模型 Fallback", "常用", "主模型超时或限流时自动切备选，产品不因一家故障停摆。", "重试只对可重试错误并退避；主备模型质量与成本预先评测；熔断防重试风暴；降级要告知用户或记录指标", "无限重试把额度与延迟一起打爆；备选从没测过质量", "模拟主模型 429，验证自动降级与用户提示", "stage8"],
  ["mig-k-context-window-mgmt", "d7", "上下文窗口管理与滑动截断", "常用", "长对话要主动管理记忆：保留系统规则与关键事实，截断要安全。", "滑动窗口保留最近轮次；重要事实抽成摘要/结构化记忆；截断不能切掉权限与系统约束；Token 预算预留输出空间", "把全部历史无脑塞入，越聊越贵越糊涂；截断切掉关键约束", "给长对话设 Token 预算并验证截断后规则仍在", "stage6/stage8"],
  ["mig-k-gitleaks", "d8", "Git 分支规范与密钥防泄漏门禁", "必备", "分支隔离改动、提交前扫描密钥：把事故挡在 push 之前。", "功能分支+审查合并；pre-commit 扫描（如 gitleaks 类）拦截 Key；.gitignore 覆盖 .env 与本地数据；已泄漏先轮换再清理", "直接在主线让智能体大改；Key push 后只删文件不轮换", "故意提交一个假 Key，验证门禁能拦下", "stage7"],
  ["mig-k-structured-logs", "d8", "结构化日志、Trace ID 与可观测三支柱", "进阶", "日志可检索、链路可串联、指标可告警，线上问题才定位得快。", "JSON 结构化日志带 trace_id/用户/耗时；Metrics 看趋势、Logs 看细节、Traces 看跨服务路径；敏感信息不入日志", "日志全是自由文本无法检索；把 Key 与用户隐私打进日志", "给核心接口加带 trace_id 的结构化日志并按 id 检索", "stage7"],
  ["mig-k-mock-llm", "d8", "Mock 外部 LLM 的测试打桩", "进阶", "CI 里用假模型替代真接口：零成本、确定性、不受限流与网络影响。", "Mock 返回固定流式片段与错误场景；覆盖超时、429、畸形 JSON；真实接口只做少量冒烟；依赖注入让替换无痛", "CI 直连真模型，费用与 flaky 一起失控", "为 AI 接口写 Mock 测试覆盖成功、限流、超时三场景", "stage7"],
  ["mig-k-cicd", "d8", "CI/CD 流水线与镜像标签", "常用", "提交自动跑检查、构建、打标签、发布，人工只做批准。", "流水线：依赖安装→Lint/类型→测试→构建→镜像以 commit SHA 打标签；红灯不合并；发布与回滚用不可变标签", "只用 latest 标签，出问题不知道回滚到哪版", "给项目加一条流水线并故意提交失败测试看拦截", "stage7"],
  ["mig-k-linux-hardening", "d9", "Linux 服务器加固与 SSH 密钥", "进阶", "自管服务器先关门：密钥登录、防火墙、最小暴露面。", "禁用密码与 root 直连、用 SSH 密钥；UFW 只开必要端口；系统与依赖定期更新；数据库不对公网开放", "默认端口密码登录裸奔，被扫描爆破", "按清单加固一台测试机并验证密码登录已禁用", "stage6"],
  ["mig-k-docker-multistage", "d9", "Docker 多阶段构建", "常用", "构建阶段装工具、运行阶段只带产物，镜像小、攻击面小、启动快。", "多阶段分离 build 与 runtime；基础镜像选精简版并固定版本；.dockerignore 排除无关文件；非 root 用户运行", "把编译工具与源码全塞进生产镜像，体积与风险一起涨", "把一个应用改多阶段构建并对比镜像体积", "stage6"],
  ["mig-k-docker-compose", "d9", "Docker Compose 多容器编排", "常用", "一条命令起全栈：应用、数据库、缓存、向量库各就各位。", "服务间用服务名通信；数据卷持久化；环境变量注入配置；健康检查决定启动顺序；生产与本地配置分开", "容器删了数据没了；把密码写死在 compose 文件提交仓库", "用 Compose 起应用+数据库，重启后验证数据还在", "stage6"],
  ["mig-k-nginx-sse", "d9", "Nginx 反向代理与 SSE 流式配置", "进阶", "Nginx 做统一入口与 HTTPS；流式接口要关缓冲否则打字机变整段。", "反向代理转发到应用端口；SSE 路径 proxy_buffering off 并拉长超时；Certbot 类工具自动续证书；限流与请求大小在网关层设", "默认缓冲让流式攒批到达；证书过期无人知", "经 Nginx 访问流式接口，验证逐字到达与证书自动续期", "stage6"],
  ["mig-k-vpc", "d9", "VPC 私有子网与网络隔离", "进阶", "数据库与向量库放私有子网，只有应用层能访问，公网摸不到。", "公网入口只留网关/负载均衡；应用与数据分层子网；安全组最小放行；基础设施用代码声明（如 Terraform 类）可复现", "数据库开公网端口靠强密码硬扛", "画你的部署网络图，标出每个组件的暴露面", "stage9"],
  ["mig-k-tpm-limit", "d9", "TPM 限流与 Token 成本治理", "进阶", "AI 成本按 Token 走：同时管请求数、Token 速率与单用户额度。", "QPS+TPM 双限；Redis 原子计数防并发超卖；按用户/套餐分额度；用量看板与预算告警；贵模型路由给难任务", "只限 QPS，一次长上下文请求烧掉一天预算", "给 AI 接口加 TPM 与单用户限额并压测超限行为", "stage9"],
  ["mig-k-semantic-cache", "d9", "语义缓存 Semantic Cache", "选修", "意思相近的问题复用历史回答，省延迟与费用；阈值与过期是关键。", "问题向量化后查相似历史；相似度阈值宁严勿松；带租户隔离防串答；答案过期与失效策略；命中率与误命中一起监控", "阈值太松答非所问还被反复复用；跨租户命中泄露", "用改写问题测命中、用无关问题测不误命中", "stage9"],
  ["mig-k-k8s-when", "d9", "Kubernetes 与 HPA：何时才需要", "选修", "K8s 解决大规模弹性与调度；小产品先用托管与 Compose，别为架构而架构。", "Deployment/Service/HPA 按 CPU 或指标扩缩；前提是应用无状态与可观测齐全；运维成本计入决策；流量与团队规模到阈值再上", "日活几十就上 K8s，运维成本吞掉产品时间", "写清你的产品上 K8s 的触发条件与不上时的替代方案", "stage9"],
  ["mig-k-rpo-rto", "d9", "灾难恢复：RPO / RTO 与备份演练", "进阶", "先定能丢多少、多久恢复，再选备份方案；没演练等于没备份。", "RPO 决定备份频率（全量+WAL 增量）；RTO 决定恢复流程与异地副本；定期演练计时；备份加密与权限隔离", "备份了从没恢复过，灾难时发现不可用", "实际恢复一次备份到临时环境并计时", "stage9"],
  ["mig-k-tool-forms", "d3", "AI 工具形态与能力矩阵", "常用", "插件、独立 IDE、CLI 智能体、平台托管：形态决定自主程度与掌控感。", "能力看：代码库索引、长期记忆、Agent 闭环、多智能体、BYOK、Skills 扩展、worktree 隔离、MCP；形态越自主越要门禁；按项目阶段组合而非站队", "只看品牌热度不看形态适配；小项目上重型自主流程", "用能力矩阵给你的两个候选工具打分", "ecosystemData"],
  ["mig-k-lang-framework", "d3", "语言与框架选型参考", "选修", "按生态、托管、团队与 AI 辅助适配度选语言框架，不按口诀与排行榜。", "后端常见：Python/FastAPI、Go、Java/Spring、Node/NestJS；前端：React/Next、Vue/Nuxt；跨端：Flutter、React Native、UniApp；AI 生成质量与资料丰富度也是选型项", "为追新换栈，生态与部署成本没算；口诀当结论", "为你的产品列两个候选栈并按五维打分", "ecosystemData + careerMatrixData"],
];

// 新增知识条目的代码示例与自测（旧测验知识点改成验收，不保留可猜选项）
export const MIG_KNOWLEDGE_EXTRA: Record<string, { code?: CodeSample; selfCheck?: string[] }> = {
  "mig-k-pgvector": {
    code: { title: "pgvector 建表与相似检索（带租户过滤）", language: "sql",
      code: "CREATE EXTENSION IF NOT EXISTS vector;\nCREATE TABLE chunks (\n  id bigint PRIMARY KEY,\n  tenant_id text NOT NULL,\n  content text NOT NULL,\n  embedding vector(1536)  -- 维度与模型一致\n);\nSELECT content FROM chunks\nWHERE tenant_id = $1\nORDER BY embedding <=> $2  -- 余弦距离\nLIMIT 5;",
      note: "权限过滤与向量排序在同一条 SQL 完成；<=> 为余弦距离，算子按模型归一化方式选。" },
    selfCheck: ["能说清为什么先过滤租户再排序", "能指出维度与模型不一致会发生什么"] },
  "mig-k-hnsw": {
    code: { title: "创建 HNSW 索引", language: "sql",
      code: "CREATE INDEX ON chunks\nUSING hnsw (embedding vector_cosine_ops)\nWITH (m = 16, ef_construction = 64);",
      note: "参数影响召回、构建时间与内存，按数据量实测调，不要照抄当最优。" },
    selfCheck: ["能对比 HNSW 与 IVFFlat 的取舍", "知道小数据量可能不需要近似索引"] },
  "mig-k-chat-state-machine": {
    code: { title: "对话状态机骨架", language: "typescript",
      code: "type ChatState = 'idle' | 'connecting' | 'streaming' | 'done' | 'error' | 'aborted';\n// idle --send--> connecting --firstToken--> streaming\n// streaming --finish--> done | --abort--> aborted | --429/500--> error\n// 只有 idle/done/error/aborted 可再次 send，防重提交",
      note: "按钮可用性与重试入口都由状态决定，避免布尔拼状态。" },
    selfCheck: ["模拟 429 与主动取消，状态都落到可重试态"] },
  "mig-k-nginx-sse": {
    code: { title: "Nginx SSE 路径配置", language: "nginx",
      code: "location /api/chat {\n  proxy_pass http://app:8000;\n  proxy_http_version 1.1;\n  proxy_buffering off;        # 关缓冲，逐字到达\n  proxy_cache off;\n  proxy_read_timeout 300s;\n}",
      note: "不关缓冲时流式输出会攒成整段才到，用户以为卡死。" },
    selfCheck: ["经代理访问流式接口能逐字看到输出"] },
  "mig-k-chunking": {
    code: { title: "带 Overlap 的递归切块思路", language: "python",
      code: "def chunk(text, size=800, overlap=100):\n    # 先按段落/标点递归切，再拼到 size 附近\n    # 相邻块保留 overlap 字符，避免答案被边界切断\n    ...",
      note: "块元数据带来源、页码、租户；参数用评测集调。" },
    selfCheck: ["能解释 Overlap 解决什么问题、代价是什么"] },
  "mig-k-tenant-isolation": {
    selfCheck: ["另一租户账号查不到你的文档（实测）", "检索日志能证明过滤发生在生成之前"] },
  "mig-k-tpm-limit": {
    selfCheck: ["超 TPM 时返回明确限流提示而非超时", "单用户额度与全局额度都生效"] },
  "mig-k-doc-layers": {
    selfCheck: ["AGENTS.md 每行都通过删掉会犯错测试", "SPEC 含异常路径与非目标"] },
  "mig-k-agent-permissions": {
    selfCheck: ["敏感工具触发人工确认，驳回后流程安全终止"] },
};

// ---------- 新增工具（追加，id 稳定；价格/规则以官网为准） ----------
// [id, 类别, 名称, 等级, 定位, 适合, 不适合, 价格, 国内可用性, 难度, 替代, 风险]
export type MigTool = [string, string, string, Level, string, string, string, string, string, string, string, string];
export const MIG_TOOLS: MigTool[] = [
  ["mig-tool-postgres", "BaaS 后端", "PostgreSQL + pgvector", "进阶", "关系型数据库加向量扩展，业务数据与 RAG 向量同库。", "做知识库、需要权限过滤检索的产品", "只存简单键值的小工具", "开源免费，托管按量付费，以官网为准", "可自托管或用国内云托管", "中-高", "MySQL + 独立向量库、Qdrant", "备份、索引参数与连接池要自己管"],
  ["mig-tool-redis", "BaaS 后端", "Redis", "进阶", "内存缓存、会话、限流计数与任务队列的常用件。", "热点缓存、TPM 限流、多实例会话", "当主数据库存唯一数据", "开源免费，托管按量付费", "可自托管或国内云托管", "中", "进程内缓存、数据库计数", "失效与一致性设计不当会读旧数据"],
  ["mig-tool-qdrant", "BaaS 后端", "Qdrant / Milvus 向量库", "选修", "独立向量数据库，适合大规模向量检索与过滤。", "向量量大、检索要求高的 RAG", "小数据量（pgvector 足够）", "开源可自托管，云版按量", "可自托管", "中-高", "pgvector、Elasticsearch 向量", "多一套系统多一份运维与权限同步"],
  ["mig-tool-fastapi", "开发框架与基础设施", "FastAPI（Python）", "常用", "异步高性能 API 框架，Schema 校验与自动文档友好。", "AI 后端、文档处理、模型服务", "纯前端小站", "开源免费", "可直接使用", "中", "NestJS、Spring Boot、Gin", "异步生态与部署细节要学"],
  ["mig-tool-nextjs", "开发框架与基础设施", "Next.js（React 框架）", "常用", "React 全栈框架，路由、渲染与 API 一体。", "SEO 重要的产品站与全栈应用", "纯静态小页", "开源免费，托管另计", "可直接使用，托管看平台", "中", "Remix、纯 React+Vite", "框架约定多，升级要跟版本"],
  ["mig-tool-vue-nuxt", "开发框架与基础设施", "Vue / Nuxt", "选修", "渐进式前端框架与全栈方案，国内生态成熟。", "国内团队与中后台、内容站", "强依赖 React 生态的项目", "开源免费", "国内生态友好", "中", "React/Next.js", "与 React 工具链不互通，选型后别摇摆"],
  ["mig-tool-flutter", "开发框架与基础设施", "Flutter / React Native / UniApp", "选修", "跨端 App 方案三选一：自绘、原生组件、小程序生态。", "一套代码多端交付", "网页能解决的问题", "开源免费，商店费用另计", "UniApp 贴合国内生态", "中-高", "原生开发、PWA", "原生能力与审核仍要自己面对"],
  ["mig-tool-nginx", "部署域名", "Nginx 反向代理", "进阶", "统一入口、HTTPS、限流与流式转发网关。", "自管服务器部署全栈应用", "纯静态托管用户", "开源免费", "可直接使用", "中", "Caddy、云负载均衡", "SSE 要关缓冲，证书续期要自动化"],
  ["mig-tool-ghactions", "自动化扩展", "GitHub Actions CI/CD", "常用", "提交自动跑测试、构建与发布流水线。", "所有长期项目", "一次性脚本", "免费额度+按量，以官网为准", "国内访问速度一般", "中", "GitLab CI、本地脚本", "密钥放仓库 Secrets，勿写进工作流文件"],
  ["mig-tool-gitleaks", "自动化扩展", "Gitleaks 密钥扫描", "常用", "提交前与仓库层扫描泄漏的 Key 与密码。", "所有用 Git 的项目", "—", "开源免费", "可直接使用", "低-中", "平台自带密钥扫描", "扫描是兜底，泄漏后仍要立即轮换"],
  ["mig-tool-ragas", "自动化扩展", "Ragas / 评测框架", "进阶", "自动化评估 RAG 忠实度、相关性与召回。", "认真做知识库问答的产品", "还没真实样例集的阶段", "开源免费，评测模型调用另计", "可接国内模型", "中-高", "人工评分表、自研脚本", "评测集质量决定结论质量"],
  ["mig-tool-terraform", "开发框架与基础设施", "Terraform 基础设施即代码", "选修", "用代码声明云资源与网络，环境可复现可审查。", "多云/多环境、团队协作", "单机小产品", "开源免费，云资源另计", "视云厂商而定", "高", "控制台手工配置、云厂商 IaC", "状态文件与权限要严管"],
  ["mig-tool-k8s", "开发框架与基础设施", "Kubernetes", "选修", "容器集群调度与弹性伸缩，规模到阈值再上。", "高流量、多服务、团队运维", "一人小产品早期", "开源免费，集群成本另计", "国内云有托管版", "高", "Docker Compose、Serverless 容器", "运维复杂度吞掉产品时间"],
];

// ---------- 新增概念 ----------
// [id, 词条, 等级, 一句话, 类比/例子, 常见误解]
export type MigConcept = [string, string, Level, string, string, string];
export const MIG_CONCEPTS: MigConcept[] = [
  ["mig-c-sse", "SSE（Server-Sent Events）", "常用", "服务器单向持续推送文本流，AI 打字机输出的常用通道。", "像电台广播：服务器一直说，浏览器一直听。", "以为能双向通信；要双向用 WebSocket。"],
  ["mig-c-websocket", "WebSocket", "常用", "浏览器与服务器的双向长连接，适合聊天与实时协作。", "像打电话，双方随时说话。", "为单向推送硬上长连接，增加心跳与状态管理成本。"],
  ["mig-c-pgvector", "pgvector", "进阶", "PostgreSQL 的向量扩展，在业务库里存向量做相似检索。", "像给档案柜加一层按意思找文件的索引。", "以为装了就自动有好效果；切块与距离选型仍决定质量。"],
  ["mig-c-hnsw", "HNSW", "进阶", "层次化小世界图近似索引，让海量向量检索快且召回高。", "像高速公路网：先上高速再下到街区找门牌。", "参数照抄不测召回；小数据量未必需要。"],
  ["mig-c-bm25", "BM25", "进阶", "经典关键词相关性算法，专有名词与编号精确匹配强。", "像按书名索引找书，快而准但不懂同义。", "以为关键词检索过时了；混合检索里它不可缺。"],
  ["mig-c-rrf", "RRF 融合", "进阶", "按排名融合多路检索结果，不依赖分数尺度。", "像把几份排行榜按名次合并成总榜。", "把不同尺度的分数直接相加。"],
  ["mig-c-chunking", "Chunking 切块", "进阶", "把长文档切成可检索片段，粒度与重叠决定召回质量。", "像把一本书拆成带页码的卡片。", "切得越碎越好；太碎丢上下文。"],
  ["mig-c-rbac", "RBAC 权限模型", "常用", "先分角色再给角色配权限，用户按角色获得能力。", "像公司工牌：部门决定能进哪些门。", "只在前端藏按钮，后端不校验。"],
  ["mig-c-presigned", "预签名 URL", "进阶", "限时限权限的一次性链接，让浏览器直传/直下对象存储。", "像临时通行证，过期作废。", "过期设太长、权限太宽，泄露即滥用。"],
  ["mig-c-migration", "Migration 数据库迁移", "常用", "用版本化脚本记录表结构每次变更，可执行可回滚。", "像装修施工日志，每步可查可退。", "手改线上表结构不留记录。"],
  ["mig-c-traceid", "Trace ID", "进阶", "一次请求的唯一标识，串起日志与跨服务链路。", "像快递单号，全程可追。", "日志没有统一标识，出问题大海捞针。"],
  ["mig-c-tpm", "TPM 限流", "进阶", "按每分钟 Token 数限流，与 QPS 一起管 AI 成本。", "像水表按流量计费，不只数开水龙头次数。", "只限请求数，长上下文一次烧光预算。"],
  ["mig-c-semantic-cache", "语义缓存", "选修", "用向量相似度判断重复问题，命中复用历史回答。", "像记住答过的意思相近的问题。", "阈值太松答非所问；跨租户命中泄露。"],
  ["mig-c-state-machine", "状态机", "常用", "把系统状态与转移写清，非法转移直接禁止。", "像红绿灯：绿→黄→红，不能乱跳。", "用散落布尔值拼状态，出现鬼状态。"],
  ["mig-c-abort", "AbortController", "常用", "前端取消进行中请求的控制器，停止生成靠它。", "像挂断电话的按钮。", "只停界面不停请求，后台继续烧额度。"],
  ["mig-c-virtual-list", "虚拟列表", "进阶", "长列表只渲染可视区节点，滚动时复用。", "像只摆橱窗里的商品，仓库在后面。", "全量渲染数千节点，页面越用越卡。"],
  ["mig-c-di", "依赖注入", "进阶", "把外部依赖从外部传入而非内部写死，便于替换与测试。", "像插座供电，电器不自带发电机。", "到处写死真实服务，测试只能连真环境。"],
  ["mig-c-task-queue", "任务队列", "进阶", "耗时工作入队异步处理，带状态、重试与通知。", "像餐厅取号：先拿号，好了叫你。", "长任务占着请求等到超时。"],
];

// ---------- 新增模板 ----------
export type MigTemplate = [string, string, Level, string, string];
export const MIG_TEMPLATES: MigTemplate[] = [
  ["mig-tpl-ai-review", "AI 代码审查清单（五查）", "必备", "合并 AI 改动前逐项过：密钥、越权、注入、超时、幂等。", "□ 硬编码检查：无 Key/密码/私钥进代码与仓库\n□ 鉴权检查：接口验登录与权限，不信前端传参\n□ 注入与路径：参数化查询、上传重命名、防路径穿越\n□ 超时重试：外部调用有 timeout，重试有上限与退避\n□ 写操作幂等：扣款/删除/修改防重复提交\n□ diff 无无关改动，测试已跑通"],
  ["mig-tpl-rag-isolation", "RAG 租户隔离验收清单", "必备", "上线知识库前证明查不到别人的文档。", "□ 文档入库带 tenant/user 元数据\n□ 检索过滤在生成之前（SQL/过滤器强制归属）\n□ 另一租户账号交叉查询实测查不到\n□ 引用出处与原文对得上\n□ 答不出时明确说不知道\n□ 评测集跑过忠实度与召回"],
  ["mig-tpl-sse-check", "SSE 流式接口检查清单", "常用", "打字机不卡、不攒批、能取消、能报错。", "□ 首 Token 延迟可接受，逐字到达\n□ 经反向代理关缓冲（proxy_buffering off）\n□ 取消生成真正中止请求（AbortController）\n□ 429/500 落错误态并给重试入口\n□ 状态机无重提交鬼状态\n□ 中断后已生成内容处理明确"],
  ["mig-tpl-db-migration", "数据库迁移与备份演练清单", "常用", "改表有迁移、备份能恢复、回滚有路径。", "□ 迁移文件进版本库并可回滚\n□ 生产迁移兼容新旧代码版本\n□ 迁移前备份，RPO/RTO 已定\n□ 实际恢复演练并计时\n□ 异地副本与加密就绪"],
  ["mig-tpl-agent-approval", "Agent 权限审批清单", "必备", "自动、确认、禁止三级先分清，再给智能体工具。", "可自动：读代码、跑测试、改草稿分支\n需确认：删数据、发外部消息、改支付、部署生产\n禁止：动生产密钥、绕过审查合并\n□ 步数与成本上限已设\n□ 全程日志可审计\n□ 驳回后流程安全终止"],
  ["mig-tpl-career-compare", "职业与技术选型对照（参考）", "选修", "岗位、语言、框架当选型地图，不当口诀结论。", "能力格子：界面/服务/数据/智能/质量/稳定/方向\n每格标注：自己做 / AI 辅助 / 外包\n语言框架按生态、托管、维护、AI 适配度打分\n结论写理由与复核日期，不写绝对化口号"],
];

// ---------- 新增排错 ----------
export type MigTrouble = [string, string, Level, string, string, string];
export const MIG_TROUBLES: MigTrouble[] = [
  ["mig-tr-sse-buffer", "SSE 流式被代理缓冲卡住", "常用", "本地逐字输出，上线后攒成整段才出现。", "Nginx 等反向代理默认缓冲响应；超时太短断流", "SSE 路径关 proxy_buffering 并拉长读超时；直连与经代理各测一次对比"],
  ["mig-tr-rag-leak", "向量检索查到别人文档", "必备", "知识库答出了不属于当前用户/租户的内容。", "检索未带租户过滤；先全量检索再让模型判断；元数据入库缺失", "立即下线相关入口；检索层强制归属过滤；用另一租户账号复测；审计已泄露范围"],
  ["mig-tr-key-pushed", "Key 已推送到 GitHub", "必备", "真实 API Key/密码进了公开或共享仓库。", "硬编码密钥提交；.env 未被忽略；扫描门禁缺失", "先立即轮换/吊销密钥；再清理仓库历史；加 pre-commit 扫描与 .gitignore；查用量是否被刷"],
  ["mig-tr-hnsw-slow", "HNSW 索引建了还是慢/召回低", "进阶", "向量检索延迟高或相关文档查不到。", "索引未被查询使用；距离算子不匹配；参数与数据量不适配；过滤条件让索引失效", "看执行计划确认走索引；核对距离算子与模型；按评测调参数；小数据量对比全表扫"],
  ["mig-tr-frontend-key", "前端环境变量泄露 Key", "必备", "模型 Key 出现在浏览器代码或构建产物里。", "把秘密写成前端前缀变量；Key 直接放前端调用", "立即轮换 Key；改服务端代理调用；检查构建产物；前端只留可公开配置"],
  ["mig-tr-long-chat-lag", "长对话页面卡顿", "常用", "消息越多页面越卡，滚动与输入都迟滞。", "全量渲染数千节点；逐条绑事件；状态更新引发整表重渲染", "上虚拟列表；事件委托；消息组件记忆化；历史数据分页/IndexedDB 存储"],
];

// ---------- 新增场景：4 个模拟器改互动练习 + 全栈架构场景 ----------
export interface MigScenario {
  id: string; title: string; level: Level; summary: string; fit: string;
  tools: string; knowledge: string; steps: string[]; cost: string; risk: string; acceptance: string; source: string;
}
export const MIG_SCENARIOS: MigScenario[] = [
  { id: "mig-sc-spec-guardrail", title: "互动练习：Spec 与护栏演练", level: "必备",
    summary: "同一需求分别用无约束描述与结构化规格驱动 AI，对比返工与越权风险（教学模拟）。",
    fit: "所有用 AI 写收费/长期产品的人", tools: "规格模板 + AGENTS.md + 审查清单",
    knowledge: "规格、权限分级、人工确认闸口",
    steps: ["选一个小功能，先用一句话让 AI 做，记录它猜了什么", "用 SPEC 写清功能、非目标、异常与验收再做一次", "给敏感操作设人工确认闸口，演练批准与驳回", "对比两次的返工次数与风险点，沉淀成你的模板"],
    cost: "只花练习时间；省下的是真实项目的返工",
    risk: "把模拟评级当真实评测；规格写成散文无法验收",
    acceptance: "能指出无约束模式下 AI 自行脑补的 3 处，并用规格堵住",
    source: "SpecGuardrailSimulator" },
  { id: "mig-sc-agent-react", title: "互动练习：Agent ReAct 与人工审查", level: "进阶",
    summary: "观察 Agent 思考→调工具→观察→再思考的循环，在敏感工具前设人工审查（教学模拟，不真发信）。",
    fit: "想让 Agent 干多步任务的人", tools: "受控工具调用 + 权限审批清单",
    knowledge: "ReAct 循环、工具参数校验、HITL、停止条件",
    steps: ["给 Agent 一个两步任务：查数据→生成通知草稿", "观察每步思考与工具参数是否合规", "敏感动作（外发）触发人工审查，分别演练批准与驳回", "给循环设步数与成本上限并验证能停下"],
    cost: "练习用模拟数据；真实接入前先算单任务成本上限",
    risk: "无上限循环烧额度；敏感工具无确认自动执行",
    acceptance: "驳回后流程安全终止，日志能复盘每一步",
    source: "AgentToolSimulator" },
  { id: "mig-sc-rag-isolation", title: "互动练习：RAG 租户隔离演练", level: "必备",
    summary: "亲手验证先权限过滤再向量检索，与全库检索再判断的泄漏差别（教学模拟数据）。",
    fit: "做知识库/客服问答的人", tools: "pgvector 或向量库 + 元数据过滤",
    knowledge: "多租户隔离、RBAC、向量检索、引用标注",
    steps: ["准备两个租户的文档并入库带元数据", "用租户 A 提问，确认只命中 A 的片段", "故意去掉过滤条件，观察跨租户泄漏如何发生", "恢复过滤并用验收清单逐项打勾"],
    cost: "模拟练习免费；真实系统隔离成本远低于泄漏代价",
    risk: "依赖模型自觉守权限；过滤只做在提示词里",
    acceptance: "交叉查询互不可见，引用出处可核对",
    source: "RAGSimulator" },
  { id: "mig-sc-state-machine", title: "互动练习：AI 对话状态机演练", level: "常用",
    summary: "模拟正常流式、主动取消、429 限流、500 错误，验证界面状态不打架。",
    fit: "做 AI 聊天界面的所有人", tools: "状态机骨架 + AbortController",
    knowledge: "对话状态机、SSE、错误分类与重试",
    steps: ["画出空闲/连接/流式/完成/错误/已取消六状态", "正常发送走完流式到完成", "流式中取消，确认请求真中止且可再发", "模拟 429 与 500，确认落错误态并给重试"],
    cost: "练习时间；省下线上鬼状态的排查",
    risk: "布尔拼状态导致重提交；取消只停界面不停请求",
    acceptance: "四种路径状态转移都正确，无重提交",
    source: "StateMachineSimulator" },
  { id: "mig-sc-fullstack-blueprint", title: "全栈 AI 知识库产品架构（智能图书馆）", level: "进阶",
    summary: "把旧项目蓝图重组为产品架构：前端流式、后端分层、向量隔离、部署与成本一条线。",
    fit: "想做完整 AI 知识库产品的一人公司", tools: "前端框架 + FastAPI/NestJS + PostgreSQL/pgvector + Redis + Docker/Nginx",
    knowledge: "状态机、后端分层、切块检索、租户隔离、CI/CD、成本治理",
    steps: ["前端：对话状态机+SSE 流式+长列表虚拟化", "后端：Router/Service/Repository 分层+Schema 校验", "数据：文档解析切块+pgvector+租户过滤+HNSW 索引", "质量：Mock 测试+CI 门禁+密钥扫描", "部署：Compose/Nginx/HTTPS+备份演练", "运营：TPM 限流+语义缓存+评测集迭代"],
    cost: "服务器+模型调用+存储；先算单用户成本再定价",
    risk: "一上来全栈拉满，验证没做先付架构成本；权限隔离后补",
    acceptance: "陌生用户能注册、传文档、问答带引用，且查不到他人文档",
    source: "BlueprintView + stage0–stage9 重组" },
];

// 迁移统计（与上方数组实际长度一致，构建后脚本复核）
export const MIGRATION_STATS = {
  sourceSections: 56,        // stage0–stage9 小节数 8+6+6+5+5+5+5+5+6+5
  sourceQuizzes: 30,         // 旧测验题（stage0–9 每阶段 3 题），全部改自测/验收
  simulators: 4,
  merged: Object.keys(MIGRATION_ENRICH).length,
  addedKnowledge: MIG_KNOWLEDGE.length,
  addedTools: MIG_TOOLS.length,
  addedConcepts: MIG_CONCEPTS.length,
  addedTemplates: MIG_TEMPLATES.length,
  addedTroubles: MIG_TROUBLES.length,
  addedScenarios: MIG_SCENARIOS.length,
};
