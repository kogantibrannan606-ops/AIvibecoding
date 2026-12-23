// 系统专题：开发环境与应用架构（2026-12-20 新增）
// 回答「系统要求、环境配置、应用架构、文件目录、运行原理是否介绍清楚」：
// 此前相关内容散落在终端/.env/Git/端口/部署等单条里，没有一条线串起来。
// 本专题按 6 节组织，并通过 domainId 并入 12 大知识域、related 互链旧条目，
// 原条目 id 与收藏/清单/已掌握全部保留。硬件与版本均为选型建议，以官网为准。
export const SYSTEM_DATE = "2026-12-20";

export type SystemLevel = "必备" | "常用" | "进阶" | "选修";
export type SystemKind = "knowledge" | "template" | "trouble";

export interface SystemSection {
id: string;
no: number;
title: string;
question: string;
desc: string;
}

export const SYSTEM_SECTIONS: SystemSection[] = [
{ id: "sys-req", no: 1, title: "系统要求", question: "我的电脑够不够？要准备什么？",
desc: "操作系统、CPU/内存/磁盘、浏览器、网络与账号——开工前先确认地基，不够的先补哪样。"},
{ id: "sys-env", no: 2, title: "环境配置", question: "软件怎么装？装完怎么证明能用？",
desc: "终端、Node/Python/Git、包管理器、版本管理、PATH、虚拟环境、.env、AI 编辑器与 CLI Agent，一条线装完并验证。"},
{ id: "sys-arch", no: 3, title: "应用架构", question: "一个应用由哪几部分组成？数据怎么流？",
desc: "前端/后端/数据库/AI 服务/第三方支付与存储的分工、一次点击的请求链路、BaaS 与自建后端、单体与拆分。"},
{ id: "sys-dir", no: 4, title: "文件目录", question: "项目文件夹里每个目录是干什么的？",
desc: "典型 Web/AI 项目目录树逐个讲，根目录关键文件的作用，以及哪些生成文件不要手改。"},
{ id: "sys-run", no: 5, title: "运行原理", question: "敲下启动命令后，到底发生了什么？",
desc: "本地开发服务器与端口、构建、部署、浏览器渲染、API 请求、数据库读写、AI 流式调用、日志排错。"},
{ id: "sys-setup", no: 6, title: "从零搭建与验收", question: "照什么顺序搭？怎么算搭好了？",
desc: "可复制的从零搭建检查清单 + 验收标准：环境、项目、架构、运行四关全过才算真的能开工。"},
];

export interface SystemItem {
id: string;
sectionId: string;
domainId: string;
kind: SystemKind;
title: string;
level: SystemLevel;
summary: string;
analogy: string;
points: string[];
pitfalls: string[];
practice: string;
acceptance: string;
steps?: string[];
extra?: [string, string][];
body?: string;
code?: { title: string; language: string; code: string; note: string};
tags: string[];
related: string[];
}

export const SYSTEM_ITEMS: SystemItem[] = [
// ---------- 1 系统要求 ----------
{
id: "sys-overview", sectionId: "sys-req", domainId: "d2", kind: "knowledge",
title: "开发环境全景：开工前要准备的五样东西", level: "必备",
summary: "一台够用的电脑、稳定的网络、几个账号、一套装好的开发环境、一个能跑起来的项目——五样齐了才算能开工。",
analogy: "像开餐厅前备齐：店面（电脑）、水电煤（网络与账号）、厨具（开发环境）、菜谱（项目代码）、试菜（本地跑通）。缺一样，开业当天就卡住。",
points: [
"电脑：能流畅跑浏览器+编辑器+本地服务即可，不必追求顶配；内存和固态硬盘比 CPU 更影响体验",
"网络：下载依赖、调模型 API、部署上线都要网；先确认你要用的工具在你的网络下能不能直连",
"账号：邮箱、代码仓库（GitHub/Gitee）、模型平台、部署平台、支付（做收费产品时）——提前注册并开好额度告警",
"开发环境：终端 + Git + Node 或 Python + 包管理器 + AI 编辑器/CLI Agent，装完用验证命令逐个确认",
"项目：能本地启动、能在浏览器打开、改一行字能看到变化，才证明整条链是通的",
"顺序不能反：先确认系统要求→装环境→验证→再让 AI 写产品；环境没通时 AI 写再多代码也跑不起来",
],
pitfalls: ["跳过环境直接让 AI 生成完整项目，报错时分不清是代码问题还是环境问题", "账号和额度没准备，上线当天才发现支付/模型开不了"],
practice: "对照本专题 6 节，给自己打勾：哪样还没准备，就先补哪样，不要跳步。",
acceptance: "你能说清自己还缺哪几样、每样准备到什么程度算过关。",
tags: ["系统要求", "环境配置", "开发环境", "从零搭建", "开工准备"],
related: ["sys-req-computer", "sys-env-verify", "sys-setup-checklist", "d2-k2", "q-k-account-quota"],
},
{
id: "sys-req-computer", sectionId: "sys-req", domainId: "d2", kind: "knowledge",
title: "电脑与操作系统要求：Win / macOS / Linux 怎么选", level: "必备",
summary: "三系统都能做 AI 编程；选你已有的、还在官方支持期内的系统，把内存和磁盘先补够。",
analogy: "像选厨房：中式西式都能做菜，关键是灶台够大（内存）、台面够宽（磁盘）、水电稳定（系统更新与驱动）。",
points: [
"Windows：用仍在官方支持期内的 64 位版本（新装优先 Windows 11）；开发建议装 Windows Terminal + PowerShell 7，或用 WSL2 跑 Linux 环境，路径与权限更接近线上服务器",
"macOS：用近几年仍可升级的版本；Apple 芯片（M 系列）注意选 arm64 版软件，Intel 机型选 x64 版，装错架构是最常见的启动失败原因之一",
"Linux：桌面开发选 Ubuntu LTS 等长期支持版；服务器也多为 Linux，本地与线上环境一致、排错资料最多，但驱动与桌面软件要自己折腾",
"CPU：4 核以上够日常 Web/AI 应用开发；本地跑大模型、视频处理、移动端编译才需要更强 CPU/GPU",
"内存：8GB 能入门（零代码、轻量编辑）；16GB 是流畅线（编辑器+浏览器+本地服务+智能体并行）；32GB 适合 Docker 多容器、本地模型、大型项目",
"磁盘：固态硬盘（SSD）优先；预留 30–50GB 给依赖（node_modules）、Docker 镜像、模型文件与构建缓存，磁盘满会导致安装与构建莫名失败",
"显示与外设：能分屏看代码+浏览器+终端即可；长时间开发再考虑外接显示器，不是开工门槛",
],
pitfalls: ["用已停止安全更新的旧系统联网开发，工具装不上还暴露风险", "内存 8GB 同时开一堆容器和本地模型，卡死后误以为代码有问题", "下载软件不看架构（arm64/x64），装完打不开"],
practice: "查你的系统版本、内存、可用磁盘，对照上面三档判断：现在够做哪类产品、哪样最该先升级。",
acceptance: "系统在支持期内、磁盘预留 ≥30GB、内存档位与你要做的产品匹配（本地模型/Docker 另算）。",
extra: [
["入门档（零代码/落地页）", "8GB 内存 + SSD 预留 20GB + 现代浏览器，够用"],
["流畅档（全栈/AI 应用）", "16GB 内存 + SSD 预留 50GB + 4 核以上 CPU，推荐"],
["重型档（本地模型/Docker/App 编译）", "32GB 内存起，本地模型另看显存/统一内存与模型体积"],
["版本原则", "操作系统与工具都用官方仍在支持的稳定版，具体版本以官网为准"],
],
tags: ["系统要求", "Windows", "macOS", "Linux", "内存", "磁盘", "电脑配置"],
related: ["sys-overview", "sys-req-network-account", "sys-env-node-python-git", "d2-k1"],
},
{
id: "sys-req-network-account", sectionId: "sys-req", domainId: "d2", kind: "knowledge",
title: "浏览器、网络与账号要求（含国内可用性）", level: "必备",
summary: "浏览器是你的调试台，网络决定工具能不能连上，账号与额度决定产品会不会半夜停摆。",
analogy: "浏览器像试菜的餐桌，网络像进货通道，账号像营业执照和水电账户——都要开工前办好。",
points: [
"浏览器：Chrome/Edge（Chromium 系）调试工具最全，Safari/Firefox 做兼容验证；保持自动更新，旧浏览器会误报兼容问题",
"网络稳定性：装依赖、拉镜像、调 API 都是大流量动作；网络抖动先怀疑下载源与连接，再怀疑代码",
"国内可用性先查再选：海外编辑器/模型/部署在国内可能连不上或付不了款；国内可直连的替代（TRAE、Qoder CN、WorkBuddy Code、国内大模型、CloudBase、Gitee 等）见工具库「国内可用」筛选",
"账号清单：邮箱（注册与找回）、代码仓库、模型平台、部署/云平台、域名注册商；做收费产品再加支付商户",
"每个付费账号开三件套：预算上限、用量告警、到期提醒；聊天订阅与 API 按量额度不互通，别混为一谈",
"账号安全：重要账号开两步验证，API Key 只存密码管理器与.env，永不截图分享、永不进代码仓库",
],
pitfalls: ["选了海外工具才发现网络/支付走不通，项目中途被迫迁移", "只注册不设告警，额度被刷或到期停服才发现"],
practice: "列你的账号表：平台、主体、套餐/额度、到期日、告警是否开、国内能否直连、备选方案。",
acceptance: "你要用的每个工具都实测过能登录、能调用、能付款或有免费额度，告警全部打开。",
tags: ["系统要求", "浏览器", "网络", "账号", "国内可用", "额度"],
related: ["q-k-account-quota", "d3-k1", "sys-env-editor-agent", "d2-k5"],
},

// ---------- 2 环境配置 ----------
{
id: "sys-env-terminal", sectionId: "sys-env", domainId: "d2", kind: "knowledge",
title: "终端环境：先学会在哪敲命令、命令在哪执行", level: "必备",
summary: "终端是你和智能体共同的工作台：知道当前目录、会看输出、看不懂的命令先问清再回车。",
analogy: "终端像后厨的操作台：你站的位置（当前目录）决定你动的是哪口锅，命令是动作，输出是锅里的回音。",
points: [
"打开方式：Windows 用 Windows Terminal/PowerShell（或 WSL），macOS 用「终端」或 iTerm，Linux 用系统终端；AI 编辑器里也有内置终端",
"先认三个概念：当前目录（pwd 看我在哪）、家目录（~）、项目根目录（package.json/README 所在层，多数命令要在这里敲）",
"高频命令：cd 进目录、ls/dir 列文件、mkdir 建目录、cp/mv 复制移动、cat/type 看文件；删除命令（rm/del）不可恢复，执行前先确认路径",
"命令结构 = 程序 + 参数 + 路径，如 npm run dev；报错先读最后一行，再看它说的是哪个文件、哪一行",
"智能体在终端里执行命令时，你要能看懂它在装什么、删什么、连什么；危险命令（删除、改权限、动生产）必须人工确认",
"多开几个终端标签页分工：一个跑开发服务器、一个跑测试/命令、一个看日志，别在一个窗口里互相打断",
],
pitfalls: ["在错误目录敲命令，装了一堆东西却不在项目里", "复制网上/AI 给的命令不看就回车，尤其带删除与管道的"],
practice: "在终端走到你的项目根目录，依次敲 pwd、ls，指出 package.json 和 src 在哪。",
acceptance: "你能独立找到项目根目录、看懂命令输出的成功/失败、说清一条命令每个参数的含义。",
code: {
title: "终端基本功（macOS/Linux/WSL）", language: "bash",
code: "pwd # 我现在在哪个目录\nls -la # 列出当前目录全部文件（含隐藏文件）\ncd my-app # 进入项目目录（换成你的项目名）\ncd .. # 回到上一级\nmkdir docs # 新建目录",
note: "Windows PowerShell 对应：pwd、ls（或 dir）、cd、mkdir 基本通用；路径分隔符与个别命令不同，以官方文档为准。",
},
tags: ["环境配置", "终端", "命令行", "PowerShell", "WSL"],
related: ["d2-k2", "d2-k1", "mig-k-process-port", "sys-env-verify"],
},
{
id: "sys-env-node-python-git", sectionId: "sys-env", domainId: "d2", kind: "knowledge",
title: "Node / Python / Git 安装与版本管理", level: "必备",
summary: "Web/AI 开发三件套：Node 跑前端与工具链，Python 做 AI 与脚本，Git 做存档；都用版本管理器装，别写死系统版本。",
analogy: "像备三把主刀：Node 切前端、Python 切 AI 与数据、Git 负责存档回滚；版本管理器是刀架，随时换刀不伤手。",
points: [
"先想清你的栈：做网站/全栈优先 Node；做 AI 应用、数据处理、自动化优先 Python；两个都要时都装，互不冲突",
"Node：装官方 LTS（长期支持）版；用 nvm/fnm/Volta 等版本管理器安装切换，不同项目可锁不同版本（.nvmrc 记录）",
"Python：装官方稳定版（3.11 或更新，以官网为准）；Windows 安装时勾选加入 PATH，或用 py 启动器；项目依赖用虚拟环境隔离（下一条）",
"Git：装官方版后配置用户名与邮箱；再连 GitHub/Gitee（SSH 密钥或令牌），这是提交、回滚、部署的根基",
"包管理器：Node 用 npm（自带）或 pnpm；Python 用 pip，现代项目也可用 uv 管理环境与依赖；一个项目只用一种，别混装",
"版本锁定：package.json+锁文件（package-lock/pnpm-lock）、requirements.txt/pyproject 记录依赖版本，换电脑能装回同一套环境",
"全部从官网或官方包管理器下载，核对系统与架构（arm64/x64）；第三方下载站的安装包有被篡改风险",
],
pitfalls: ["装了多个 Node/Python 版本互相打架，命令指向的不是你以为的那个", "全局乱装包，项目之间依赖污染，换台电脑装不回来"],
practice: "用版本管理器装好 Node LTS 与 Python，敲验证命令（见「环境验证」条），截图留档你的版本号。",
acceptance: "node/npm、python/pip、git 三组命令都能查到版本，且你知道它们装在哪（which/where）。",
code: {
title: "装完先验证版本", language: "bash",
code: "node -v # Node 版本（应为 LTS）\nnpm -v # npm 版本\npython3 --version # Python 版本（Windows 可能是 python / py）\npip3 --version # pip 版本\ngit --version # Git 版本\nwhich node # 命令实际来自哪里（Windows 用 where node）",
note: "版本号以官网当前稳定版为准；查不到命令先看 PATH 条目，不要反复重装。",
},
tags: ["环境配置", "Node", "Python", "Git", "npm", "pnpm", "pip", "版本管理", "nvm"],
related: ["sys-env-path-venv-env", "sys-env-verify", "d2-k8", "d2-k9", "mig-k-path-venv"],
},
{
id: "sys-env-path-venv-env", sectionId: "sys-env", domainId: "d2", kind: "knowledge",
title: "PATH、虚拟环境与.env：命令找不到与配置不生效的根源", level: "必备",
summary: "PATH 决定命令从哪找，虚拟环境隔离每个项目的依赖，.env 放秘密配置——三者是环境问题的高发区。",
analogy: "PATH 像通讯录：名字不在册就打不通；虚拟环境像每道菜一个独立灶台，调料不串味；.env 像保险柜，密码不写在门上。",
points: [
"PATH 是系统查找命令的目录清单：装了软件却报「命令找不到」，多半是安装目录没进 PATH，或终端还没刷新（重开终端再试）",
"用 which（macOS/Linux）或 where（Windows）查命令实际来源，版本不对先查是不是指向了旧安装",
"Python 虚拟环境（venv）：每个项目一个.venv，依赖装在里面互不污染；激活后终端提示符会显示环境名，退出用 deactivate",
"Node 靠项目内 node_modules 隔离依赖，一般不用虚拟环境；但全局包要克制，能装项目内就别装全局",
".env 放 Key、数据库连接串等秘密：本地一份不进 Git（.gitignore 覆盖），仓库只放.env.example 模板（只有变量名、没有真值）",
"前端环境变量会打进浏览器代码，人人可见：带 VITE_/NEXT_PUBLIC_ 等前缀的变量绝不能放秘密，Key 必须经服务端调用",
"改完.env 通常要重启服务才生效；线上环境在部署平台后台配置变量，改完重新部署",
],
pitfalls: ["把真 Key 写进.env.example 或提交.env 到公开仓库", "没激活虚拟环境就装包，包装到系统里，项目里还是找不到", "改了 PATH 不重开终端，以为没生效反复重装"],
practice: "为一个 Python 项目建.venv 并装一个包；再建.env 与.env.example，确认 Git 只跟踪后者。",
acceptance: "命令找不到时你会先查 PATH 与 which；每个项目依赖隔离；仓库里搜不到任何真秘密。",
code: {
title: "虚拟环境与.env 最小示例", language: "bash",
code: "python3 -m venv .venv # 建虚拟环境\nsource .venv/bin/activate # 激活（Windows: .venv\\Scripts\\activate）\npip install requests # 依赖只装进这个项目\n# .env（不进 Git） # .env.example（进 Git，只有名字）\n# OPENAI_API_KEY=sk-xxxx # OPENAI_API_KEY=",
note: "具体变量名按你用的平台文档；.gitignore 必须包含.env 与.venv。",
},
tags: ["环境配置", "PATH", "虚拟环境", "venv", ".env", "环境变量", "命令找不到"],
related: ["d2-k3", "mig-k-path-venv", "mig-k-vite-env", "tr-4", "sys-dir-files"],
},
{
id: "sys-env-editor-agent", sectionId: "sys-env", domainId: "d3", kind: "knowledge",
title: "AI 编辑器与 CLI Agent 安装配置", level: "必备",
summary: "编辑器是看代码改代码的主场，CLI Agent 是终端里的执行者；装好后先配权限与项目规则，再让它动手。",
analogy: "编辑器像明档厨房，你看着厨师做；CLI Agent 像派出去的跑腿，能自己跑多步——派之前先说清能去哪、不能碰什么。",
points: [
"三路径选一主一辅：国内直连（TRAE/Qoder CN/WorkBuddy Code）、国际主流（Grok Build 原 Cursor/Devin Desktop 原 Windsurf/Copilot/Claude Code/Codex/Antigravity）、开源 BYOK（OpenCode）；细节见工具库三路径选型",
"安装顺序：先装 Git 与 Node/Python（智能体常依赖它们跑命令），再装编辑器/Agent，最后登录账号并确认额度",
"国内可用性先实测：登录、模型调用、付款三件事都通再投入；不通就换国内可直连的编辑器与模型组合",
"项目规则先行：在项目根目录放 AGENTS.md（或工具对应的规则文件），写清技术栈、常用命令、目录约定、禁区与验收",
"权限最小化：默认让智能体先出计划、你批准再执行；删文件、装依赖、联网、动生产环境等动作保留人工确认",
"密钥隔离：智能体能读到的文件都可能进上下文，.env 与密钥文件用工具的忽略规则排除，别让它把秘密写进代码或日志",
"装完做冒烟测试：让它解释项目结构、改一行文案、跑一次构建，三件事都对再交付大任务",
],
pitfalls: ["给 CLI Agent 最高权限且不看它执行的命令", "没写项目规则就让它自由发挥，目录与风格越改越乱"],
practice: "装好一个编辑器和（可选）一个 CLI Agent，写好 AGENTS.md，让它完成一次小改动并审 diff。",
acceptance: "编辑器能打开项目、智能体能按规则改代码并跑验证，你能看懂并批准/拒绝它的每一步。",
tags: ["环境配置", "AI编辑器", "CLI智能体", "Grok Build", "Cursor", "TRAE", "Qoder CN", "WorkBuddy Code", "AGENTS.md", "权限", "三路径"],
related: ["d3-k3", "d3-k4", "tpl-3", "d4-k4", "mig-k-agent-permissions"],
},
{
id: "sys-env-verify", sectionId: "sys-env", domainId: "d2", kind: "knowledge",
title: "环境验证命令清单：装完逐个敲，别靠感觉", level: "必备",
summary: "环境好不好不靠「装过了」，靠一组命令全部有正确输出：版本、路径、Git 身份、项目能启动。",
analogy: "像开业前试水试电试灶：每个开关都亲手按一遍，亮了才算通。",
points: [
"版本组：node -v、npm -v（或 pnpm -v）、python3 --version、pip3 --version、git --version，都有输出且版本符合预期",
"路径组：which/where 查 node、python、git 来自哪里，排除指向旧版本或临时目录",
"Git 组：git config user.name/user.email 已配置；在一个测试仓库完成提交并推送到远程",
"项目组：在项目根目录装依赖（npm install / pip install -r requirements.txt），再跑启动命令，浏览器打开本地地址看到页面",
"改动组：改一行文案保存，页面自动刷新或重启后生效；再跑一次构建命令确认能打包",
"把验证结果记进项目 README 或自己的手册：版本号、启动命令、踩过的坑，换电脑照着复现",
],
pitfalls: ["只验证装了软件，不验证项目能跑；真开工才发现依赖装不上", "验证在 A 目录、开发在 B 目录，环境对不上"],
practice: "新建一个空文件夹，照清单从零验证到「浏览器打开页面」，全程计时，卡点记下来。",
acceptance: "清单每条都有实际输出；新项目从克隆到本地打开不超过你记录的标准流程。",
code: {
title: "一键自检（逐行敲，看输出）", language: "bash",
code: "node -v && npm -v && git --version\npython3 --version && pip3 --version\ngit config user.name && git config user.email\ncd my-app && npm install && npm run dev\n# 浏览器打开终端里打印的本地地址（如 http://localhost:5173）",
note: "Python 项目把后两行换成：激活.venv、pip install -r requirements.txt、按 README 的启动命令运行。",
},
tags: ["环境配置", "验证命令", "node -v", "自检", "冒烟测试"],
related: ["sys-env-node-python-git", "sys-run-local", "sys-setup-acceptance", "tr-5"],
},
{
id: "sys-env-install-fail", sectionId: "sys-env", domainId: "d12", kind: "trouble",
title: "环境装不上 / 命令找不到排错", level: "必备",
summary: "安装失败先分清四类：下载不到、装错架构、PATH 没生效、权限/杀毒拦截；对症处理别反复重装。",
analogy: "像灶打不着火：先查气（网络）、查型号（架构）、查开关（PATH）、查阀门（权限），而不是一直按点火器。",
points: [
"下载失败/超时：网络或源的问题，先换官方源重试；用镜像源只选可信官方镜像并核对校验信息",
"装完打不开/闪退：多半架构不对（arm64 装了 x64 包或反之）或系统版本太旧，核对下载页的系统要求",
"命令找不到：安装目录没进 PATH 或终端未刷新；重开终端，用 which/where 验证，仍不行再手动补 PATH",
"权限被拒：不要习惯性用管理员/sudo 硬装全局包；优先版本管理器与项目内安装，权限问题会少大半",
"杀毒/防火墙拦截：从官网下载的安装包被拦时，先核对来源与签名，再按安全软件提示放行，不要关掉防护裸奔",
"依赖安装报错：先核实包名真实存在（AI 会编造包名）、版本兼容、锁文件一致，再删缓存重装",
],
pitfalls: ["反复卸载重装同一错误版本", "为省事关掉杀毒、给全盘权限，埋下安全隐患"],
practice: "下次安装失败时，先写下报错原文与分类，再动手；修好后把原因记进你的排错手册。",
acceptance: "能用报错原文定位到四类中的一类，并用对应方法修复，不靠重装碰运气。",
steps: [
"抄下完整报错（不要只截半句），先读最后一行",
"分类：下载 / 架构 / PATH / 权限 / 依赖版本",
"用 which/where 与版本号验证当前状态",
"一次只改一个变量，改完重开终端再验证",
"修好后跑一遍环境验证清单，记录根因",
],
tags: ["环境配置", "安装失败", "命令找不到", "PATH", "排错"],
related: ["sys-env-path-venv-env", "sys-env-verify", "tr-5", "d8-k3"],
},

// ---------- 3 应用架构 ----------
{
id: "sys-arch-layers", sectionId: "sys-arch", domainId: "d6", kind: "knowledge",
title: "应用架构全景：前端 / 后端 / 数据库 / AI / 第三方分工", level: "必备",
summary: "一个完整应用五层分工：前端管界面、后端管规则、数据库管存储、AI 服务管智能、第三方管支付与文件等专业事。",
analogy: "像一家餐厅：大堂（前端）接待客人，后厨（后端）按规矩做菜，仓库（数据库）存食材，顾问厨师（AI）出创意，供应商（第三方）送酒水与收款。",
points: [
"前端（浏览器/App 里跑）：页面、交互、表单校验的体验层；任何人都能看到前端代码，秘密与核心规则不能只放这里",
"后端（你的服务器/云函数）：登录鉴权、业务规则、调数据库与 AI、处理支付回调；Key 与权限校验都在这一层",
"数据库：结构化存用户、订单、内容；文件本体放对象存储，数据库只存地址；备份与权限是它的生命线",
"AI 服务：模型 API、向量检索、语音/图像模型；按量计费，必须经后端调用并限流限额，不能让浏览器直连带 Key",
"第三方服务：支付、短信邮件、地图、统计、错误监控等；接之前看主体资质、费率、数据归属与退出方式",
"纯静态站可以没有后端与数据库；一旦有账号、付费、私有数据，后端与数据库就不可省",
"画架构图的方法：每个框写清「跑在哪、存什么、谁能访问、挂了影响谁」，四问答不出就是没想清",
],
pitfalls: ["把支付校验、权限判断只写在前端，改个请求就绕过", "所有数据塞浏览器本地存储，换设备全丢且无法多用户"],
practice: "为你的产品画五层图，每层标注跑在哪、用什么工具、存什么数据。",
acceptance: "陌生人看图能说清：用户数据在哪、Key 在哪、付费怎么校验、哪层挂了影响什么。",
extra: [
["前端", "界面与交互 · 跑在用户设备 · 代码公开可见"],
["后端", "规则与鉴权 · 跑在服务器/云函数 · Key 只放这里"],
["数据库 / 对象存储", "结构化数据 / 文件本体 · 必须备份与验权"],
["AI 服务", "模型与检索 · 按量计费 · 经后端限流调用"],
["第三方", "支付/通知/统计等 · 看资质、费率与退出"],
],
tags: ["应用架构", "前端", "后端", "数据库", "AI服务", "第三方", "分工"],
related: ["d2-k4", "d6-k1", "d6-k2", "sys-arch-request", "sys-arch-baas-vs-self"],
},
{
id: "sys-arch-request", sectionId: "sys-arch", domainId: "d6", kind: "knowledge",
title: "一次点击的请求链路：从按钮到数据库再回来", level: "必备",
summary: "用户点一下，请求依次穿过前端、API、后端、数据库/AI/第三方，再带着结果回来更新界面——排错就沿这条链找断点。",
analogy: "像点菜全过程：客人下单（点击）→服务员传单（API 请求）→后厨做菜（后端逻辑）→仓库取料（数据库）→上菜（响应）→客人看到菜（界面更新）。",
points: [
"第 1 步 前端：收集输入、做体验层校验、把请求发往 API 地址（方法+路径+数据，如 POST /api/orders）",
"第 2 步 网络与网关：HTTPS 加密传输；域名经 DNS 找到服务器；CDN/反向代理可能先接住请求再转发",
"第 3 步 后端：先验登录与权限，再校验参数，然后执行业务规则；不合格直接拒绝，不进数据库",
"第 4 步 数据与外部服务：读写数据库、调 AI 模型、发起支付、发通知；每一步都可能超时或失败，要有兜底",
"第 5 步 响应：后端返回状态码+JSON 数据（200 成功、401 未登录、403 无权限、404 不存在、429 太频繁、500 服务器错）",
"第 6 步 前端更新：按结果渲染成功/空/错状态；流式 AI 回答则边收边显示，直到结束或用户取消",
"排错沿链定位：浏览器 Network 看请求发没发、状态码多少；后端日志看收到没、错在哪；数据库看数据写没写进去",
],
pitfalls: ["只看界面猜问题，不看 Network 与后端日志", "支付成功以前端跳转为准，不等后端回调确认"],
practice: "打开浏览器开发者工具 Network，点一次你产品的核心按钮，逐项指出请求方法、状态码、返回数据。",
acceptance: "给定一个故障现象（白屏/转圈/报错），你能说出先查链路哪一段、用什么证据。",
code: {
title: "请求链路图（记住这条线）", language: "text",
code: "用户点击\n → 前端收集输入、校验、发请求 (POST /api/...)\n → HTTPS + DNS + CDN/反向代理\n → 后端：验登录 → 验权限 → 验参数 → 业务规则\n → 数据库读写 / AI 模型 / 支付 / 通知\n → 返回状态码 + JSON（或流式逐段返回）\n → 前端渲染：成功 / 空 / 错误 / 加载状态",
note: "每一箭头都是一个可观测点：Network 面板、后端日志、数据库记录、第三方控制台。",
},
tags: ["应用架构", "请求链路", "API", "状态码", "数据流"],
related: ["sys-arch-layers", "d6-k1", "q-k-devtools", "sys-run-data-ai", "mig-k-http-codes"],
},
{
id: "sys-arch-baas-vs-self", sectionId: "sys-arch", domainId: "d6", kind: "knowledge",
title: "BaaS 与自建后端、单体与拆分：架构选型", level: "常用",
summary: "小白默认 BaaS + 单体先跑通；当权限、成本、合规或规模逼你时，再自建后端或拆分服务。",
analogy: "BaaS 像租精装厨房，水电煤现成；自建后端像自己盖后厨，自由但要管维修。单体像一家店，拆分像连锁分工——先有一家赚钱的店再谈连锁。",
points: [
"BaaS（Supabase/CloudBase 等）：数据库、登录、存储、云函数现成，上线最快；代价是平台规则、权限模型与迁移成本要先看清",
"自建后端（Node/Python 等框架+自管数据库）：规则与数据全掌控，适合复杂业务、强合规、特殊集成；代价是运维、安全、备份都归你",
"选型四问：有没有账号与私有数据？权限规则多复杂？数据能不能导出？国内访问与备案怎么处理？答完再选",
"单体优先：一个后端应用装下全部功能，部署、排错、回滚都简单；绝大多数一人公司产品单体足够",
"拆分信号：某模块需要独立扩容、团队多人并行冲突、故障要隔离——没有这些信号就拆，是给自己加运维负担",
"无论选哪种：权限在服务端校验、数据可导出备份、Key 不进前端，三条底线不变",
],
pitfalls: ["一上来微服务全家桶，产品没用户先被运维拖垮", "BaaS 权限规则全开图省事，数据裸奔"],
practice: "用选型四问评估你的产品，写下选 BaaS 还是自建、理由与退出方案。",
acceptance: "选型结论能回答数据归属、权限校验位置、迁移路径与月成本。",
tags: ["应用架构", "BaaS", "自建后端", "单体", "微服务", "选型"],
related: ["d3-k7", "d6-k3", "sys-arch-layers", "q-k-selfhost-vs-cloud"],
},

// ---------- 4 文件目录 ----------
{
id: "sys-dir-tree", sectionId: "sys-dir", domainId: "d2", kind: "knowledge",
title: "典型 Web / AI 项目目录树：每个文件夹干什么", level: "必备",
summary: "项目根目录是总部：src 放源码、public 放静态文件、tests 放测试、docs 放文档；看懂目录树就看懂项目骨架。",
analogy: "像餐厅平面图：大堂、后厨、仓库、办公室各就各位；新员工先看平面图，才知道东西放哪、不能进哪。",
points: [
"src/ 源码主区：components 组件、pages 或 app 页面与路由、lib/utils 工具函数、api/services 接口调用、data 静态数据、styles 样式、assets 图片字体",
"public/ 静态资源：favicon、分享图、robots.txt 等原样发布的文件；大图先压缩，别把原图库塞进来",
"server/ 或 api/ 后端代码（全栈项目）：接口、鉴权、调数据库与 AI；与前端分开，秘密只在这里读",
"tests/ 测试：单元、集成、E2E 分层放；改核心功能先跑这里",
"docs/ 文档：规格、架构图、运维手册、复盘；给人和 AI 共同看的项目记忆",
"scripts/ 工具脚本：数据导入、批量处理、发布辅助；写清用途与危险性",
"框架差异要认：Vite 项目多为 src/main 入口，Next.js 多为 app/ 路由目录，Python 项目多为 app/ 包+requirements——骨架思想相同，名字随框架",
"新项目先读三处：README（怎么跑）、目录树（骨架）、入口文件（从哪开始执行），再让 AI 改代码",
],
pitfalls: ["所有文件堆在根目录，AI 和人都找不到东西", "把用户上传文件、密钥、数据库文件放进 public 等公开目录"],
practice: "打开一个真实项目，逐个文件夹写一句话职责；写不出的问 AI 并核对。",
acceptance: "给你一个陌生项目，你能在 5 分钟内指出入口、页面、接口、数据、测试各在哪。",
code: {
title: "典型目录树（Web/AI 全栈项目）", language: "text",
code: "my-app/\n├─ README.md # 项目说明：怎么装、怎么跑、怎么部署\n├─ AGENTS.md # 给智能体的规则与禁区\n├─ package.json # 依赖与脚本命令清单\n├─ package-lock.json # 锁定的依赖版本（勿手改，要提交）\n├─ .gitignore # 不进 Git 的文件清单\n├─ .env.example # 环境变量模板（只有名字）\n├─ .env # 真秘密（不进 Git）\n├─ public/ # 原样发布的静态文件\n├─ src/\n│ ├─ components/ # 可复用界面组件\n│ ├─ pages/ 或 app/ # 页面与路由\n│ ├─ api/ # 前端调用后端的封装\n│ ├─ lib/ # 工具函数与共享逻辑\n│ ├─ data/ # 静态数据与配置\n│ └─ styles/ assets/ # 样式与图片字体\n├─ server/ # 后端：接口、鉴权、数据库、AI 调用\n├─ tests/ # 自动化测试\n├─ docs/ # 规格、架构、运维文档\n├─ scripts/ # 工具与批处理脚本\n├─ node_modules/ # 下载的依赖本体（生成，勿改勿提交）\n└─ dist/ 或 build/ # 构建产物（生成，勿手改）",
note: "Python 项目对应：app/ 源码包、requirements.txt 或 pyproject.toml、.venv 虚拟环境（生成，勿提交）、tests/、docs/。",
},
tags: ["文件目录", "目录结构", "项目结构", "src", "components", "pages", "目录树"],
related: ["sys-dir-files", "sys-dir-generated", "d2-k1", "d5-k2", "q-k-read-code"],
},
{
id: "sys-dir-files", sectionId: "sys-dir", domainId: "d2", kind: "knowledge",
title: "根目录关键文件：package.json / README / AGENTS.md /.gitignore", level: "必备",
summary: "根目录几个文件决定项目怎么装、怎么跑、AI 怎么干活、什么不能提交——改项目前先读它们。",
analogy: "像餐厅的营业执照、菜单、员工守则和禁入清单：都贴在门口，进门先看。",
points: [
"package.json（Node）：项目名、依赖清单、脚本命令（dev/build/test）；启动命令就从这里的 scripts 读，不要猜",
"锁文件（package-lock.json/pnpm-lock.yaml）：锁定每个依赖的精确版本，保证所有人装到同一套；由工具生成、要提交、不要手改",
"requirements.txt / pyproject.toml（Python）：依赖与项目配置的对应物，作用同上",
"README.md：给人看的说明书——项目是什么、怎么安装启动、怎么部署、常见问题；没有 README 的项目先补它再开发",
"AGENTS.md（或工具规则文件）：给智能体的守则——技术栈、目录约定、常用命令、禁区、验收；AI 每次开工先读它",
".gitignore：声明不进 Git 的文件（.env、node_modules、构建产物、本地数据）；新项目第一天就配好，防秘密与垃圾进仓库",
".env /.env.example：真秘密与模板的区别见环境配置节；模板进仓库、真值不进",
"配置文件（vite.config、tsconfig 等）：构建与类型规则；改之前先懂影响，AI 改这类文件要重点审 diff",
],
pitfalls: ["不看 package.json 就猜启动命令", ".gitignore 没配就首次提交，把.env 与 node_modules 推上远程"],
practice: "打开你的项目根目录，逐个文件说清作用；缺 README/AGENTS.md/.gitignore 的当天补齐。",
acceptance: "陌生人只看根目录文件，就能装好依赖、启动项目、知道 AI 的禁区。",
tags: ["文件目录", "package.json", "README", "AGENTS.md", ".gitignore", "根目录"],
related: ["sys-dir-tree", "d2-k9", "tpl-3", "sys-env-path-venv-env", "mig-k-project-docs"],
},
{
id: "sys-dir-generated", sectionId: "sys-dir", domainId: "d8", kind: "knowledge",
title: "哪些文件不要手改：生成文件、依赖与构建产物", level: "常用",
summary: "node_modules、dist、锁文件、已执行的迁移——手改生成文件等于在复印件上改字，下次生成就消失还埋雷。",
analogy: "像不要直接改打印出来的报表，要改源数据重新打印；改复印件只会让账对不上。",
points: [
"node_modules/ 与.venv/：下载的依赖本体，改了会被重装覆盖；要改行为用配置、升级或换包，不要改依赖源码",
"dist/、build/、.next/ 等构建产物：由源码生成，手改上线即被覆盖；问题回源码修再重新构建",
"锁文件：由包管理器维护，手改会造成版本不一致与安装失败；改依赖走 install 命令让它自动更新",
"自动生成的类型/客户端代码（如 ORM 生成物）：改源头 schema 再重新生成",
"已在生产执行过的数据库迁移文件：不要改历史，新增一条迁移修正；改历史会让环境之间对不上",
"判断法则：文件头写着 generated、或能被一条命令重新生成的，都不手改；不确定就问 AI 并看.gitignore 是否忽略它",
],
pitfalls: ["直接改 node_modules 里的包修 bug，重装后问题复活", "改构建产物上线，下次部署被覆盖且无人知晓"],
practice: "在你的项目里标出全部生成文件/目录，确认它们都在.gitignore 或有明确管理方式。",
acceptance: "你和 AI 都只改源码与配置，生成物全部由命令再生，仓库干净可复现。",
tags: ["文件目录", "生成文件", "node_modules", "构建产物", "不要手改"],
related: ["sys-dir-tree", "sys-run-build-deploy", "d8-k2", "mig-k-orm-migration"],
},

// ---------- 5 运行原理 ----------
{
id: "sys-run-local", sectionId: "sys-run", domainId: "d2", kind: "knowledge",
title: "本地运行原理：开发服务器、端口与热更新", level: "必备",
summary: "npm run dev 启动一个本地小服务器，把你的代码喂给浏览器；端口是门号，热更新让你改完立刻看到。",
analogy: "开发服务器像试菜小灶：只在自家厨房（本机）开火，端口是灶眼编号，热更新是边炒边尝、不用重开一桌。",
points: [
"启动命令读 package.json 的 scripts（如 dev）；它启动开发服务器并打印本地地址，如 http://localhost:5173 或:3000",
"localhost/127.0.0.1 指本机自己；端口区分同一台机器上的不同服务，前后端常各占一个（如前端 5173、后端 8000）",
"端口被占用（EADDRINUSE）说明已有进程在用：先确认是不是自己上次没关的服务，再决定关闭或换端口",
"热更新（HMR）：保存文件后开发服务器只替换改动模块，页面不整页刷新就能看到变化；状态异常时手动刷新或重启服务",
"开发模式≠生产模式：开发服务器为调试而生（慢、报错详细），不能直接拿去服务真实用户；上线要走构建+部署",
"手机预览：让服务监听局域网地址（0.0.0.0）并用手机访问电脑 IP，或用隧道工具；注意只在可信网络开放",
"关服务用 Ctrl+C 优雅停止；强杀进程可能留下占用端口的残留",
],
pitfalls: ["把 localhost 地址发给用户，以为别人也能打开", "端口占用就乱杀进程，误关其他重要服务"],
practice: "启动你的项目，指出地址、端口、进程；改一行文案看热更新，再用 Ctrl+C 关掉并重启。",
acceptance: "你能独立启动/停止本地服务，解释地址每段含义，处理端口占用。",
tags: ["运行原理", "开发服务器", "端口", "localhost", "热更新", "npm run dev"],
related: ["mig-k-process-port", "mig-k-bind-host", "tr-1", "sys-env-verify", "mig-k-vite-env"],
},
{
id: "sys-run-build-deploy", sectionId: "sys-run", domainId: "d9", kind: "knowledge",
title: "构建与部署原理：从源码到用户浏览器", level: "必备",
summary: "构建把源码打包优化成浏览器能高效加载的产物，部署把产物放到服务器/CDN 上，域名与 HTTPS 让用户安全到达。",
analogy: "构建像中央厨房预制打包，部署像把货铺到各门店（CDN 节点），域名是招牌，HTTPS 是密封包装。",
points: [
"构建（build）：转译新语法、打包合并、压缩、删未用代码（Tree Shaking）、给文件加内容哈希做缓存；产物进 dist/build 等目录",
"构建时注入的前端环境变量会写进产物，人人可见——秘密只能在服务端运行时读取",
"部署方式：静态托管（产物上 CDN）、云服务器（自己跑后端进程）、容器（打包环境一致运行）、Serverless（按调用跑函数）",
"域名链路：买域名→DNS 解析指向部署地址→绑 HTTPS 证书→用户输入域名经 DNS 找到服务器；解析生效需要时间",
"缓存双刃剑：静态文件长缓存加速，但更新后用户可能看到旧版；靠文件名哈希与正确的缓存头解决",
"发布纪律：构建在 CI/平台自动跑、保留上一版本可回滚、发布后看错误监控与核心流程自测",
"本地好好的线上坏：先比三样——依赖版本、环境变量、构建产物是不是最新，多数部署问题出在这里",
],
pitfalls: ["把开发服务器直接暴露给真实用户", "改了代码没重新构建部署，以为已上线", "证书过期、域名解析错位导致全站打不开"],
practice: "在本地跑一次构建，打开产物目录看生成了什么；再部署到一个静态托管并绑测试域名走通全链。",
acceptance: "你能讲清源码→构建产物→部署→域名→用户浏览器每一步发生了什么、问题先查哪。",
tags: ["运行原理", "构建", "部署", "CDN", "域名", "HTTPS", "上线"],
related: ["d9-k2", "d2-k5", "tr-13", "tr-3", "sys-dir-generated"],
},
{
id: "sys-run-data-ai", sectionId: "sys-run", domainId: "d7", kind: "knowledge",
title: "数据与 AI 调用原理：API、数据库读写与流式输出", level: "常用",
summary: "界面背后的三类调用：调 API 拿数据、读写数据库存状态、调模型生成内容；流式让 AI 边生成边显示。",
analogy: "API 像传菜口，数据库像仓库账本，模型像顾问厨师现想现做——流式就是边做边上菜，不等整桌齐了才开席。",
points: [
"API 调用：前端用 fetch 等发请求、等 JSON 响应；要处理加载、超时、失败重试与取消，别让界面无限转圈",
"数据库读写：查询（读）、插入/更新/删除（写）；多步写操作用事务保证要么全成要么全不成；权限过滤在查询层强制带上归属条件",
"AI 调用：后端组装提示词与上下文、带 Key 调模型 API、按 Token 计费；输入越长越贵越慢，上下文要裁剪",
"流式输出（SSE 等）：模型逐段返回、前端逐段渲染；要处理用户取消（真中止请求）、中途断线、结束标记",
"状态机管界面：空闲/加载/流式中/成功/错误/已取消各有明确状态，防重复提交与竞态",
"成本与限流：单用户限额、全局限流、缓存热点结果、贵模型降级——AI 功能上线前先装刹车再踩油门",
],
pitfalls: ["浏览器直连模型 API 并暴露 Key", "流式只停界面不停请求，后台继续烧额度", "数据库查询不带用户过滤，越权看到他人数据"],
practice: "给一个 AI 小功能画调用图：输入、后端处理、模型调用、流式返回、落库、计费点逐个标出。",
acceptance: "你能指出每次调用的发起方、鉴权点、计费点与失败兜底。",
tags: ["运行原理", "API调用", "数据库读写", "流式输出", "SSE", "Token计费"],
related: ["d7-k2", "d6-k2", "mig-k-sse-ws", "mig-k-chat-state-machine", "sys-arch-request"],
},
{
id: "sys-run-logs", sectionId: "sys-run", domainId: "d8", kind: "knowledge",
title: "日志与排错原理：出问题先看哪里", level: "常用",
summary: "排错不是猜，是沿请求链路读证据：浏览器控制台与网络、后端日志、数据库记录、第三方控制台。",
analogy: "像查一桌菜为什么咸：先看客人反馈（界面），再查传单（网络请求），再查后厨记录（后端日志），最后查仓库出库（数据库）。",
points: [
"前端证据：Console 看报错原文与堆栈，Network 看请求地址、状态码、耗时与返回体——白屏/CORS/404 先看这里",
"后端证据：服务日志看请求有没有到达、参数对不对、异常堆栈在哪一行；关键路径要有结构化日志（时间、用户、动作、结果）",
"数据证据：直接查数据库记录确认写没写进去、状态对不对，别只信界面显示",
"第三方证据：支付、模型、短信等平台控制台看调用记录、额度与回调状态",
"方法：先稳定复现→沿链路二分定位断点→一次只改一处→修复后回归验证并记录",
"日志纪律：不打 Key、密码、完整用户隐私；线上开错误监控告警，别等用户投诉才知道挂了",
],
pitfalls: ["只截半句报错去问人/AI，证据不足只能猜", "同时改五处，好了不知道为什么、坏了不知道哪错"],
practice: "故意制造一个错误（如改错 API 地址），用 Console+Network+后端日志三处证据定位它。",
acceptance: "拿到任意故障现象，你能先说出查哪三处证据、每处看什么。",
tags: ["运行原理", "日志", "排错", "开发者工具", "Network", "Console"],
related: ["q-k-devtools", "d2-k7", "d8-k3", "mig-k-structured-logs", "sys-arch-request"],
},

// ---------- 6 从零搭建与验收 ----------
{
id: "sys-setup-checklist", sectionId: "sys-setup", domainId: "d2", kind: "template",
title: "从零搭建检查清单（系统/环境/架构/目录/运行）", level: "必备",
summary: "照顺序打勾：系统要求→账号网络→环境安装→验证→项目骨架→本地跑通→构建部署预演，一步不跳。",
analogy: "像开业筹备清单：店面、水电、厨具、菜单、试营业逐项验收，漏一项开业当天补都来不及。",
points: ["按六节顺序执行，前一节不过不进下一节", "每项都要有证据（版本号、截图、能打开的页面），不靠感觉打勾"],
pitfalls: ["跳过验证直接写功能，环境问题与代码问题搅在一起"],
practice: "复制清单到你的项目 docs/，逐项打勾并填证据，卡住的项回专题对应节补课。",
acceptance: "清单全部打勾且每项有证据，新电脑照清单能复现你的环境。",
body: "\n□ 操作系统在官方支持期内，架构（arm64/x64）确认\n□ 内存档位匹配目标产品，SSD 预留 ≥30GB\n□ 浏览器为现代版并开启自动更新\n\n□ 要用的工具实测能登录、能调用、能付款或有免费额度\n□ 代码仓库、模型、部署、域名账号齐全\n□ 每个付费账号开预算上限+用量告警+到期提醒\n\n□ 终端可用，知道项目根目录在哪\n□ Git 已装并配置 user.name / user.email\n□ Node LTS（版本管理器装）或 Python 稳定版已装\n□ 包管理器确定一种（npm/pnpm 或 pip/uv）\n□ AI 编辑器已装并登录；（可选）CLI Agent 已装\n\n□ node -v / npm -v / python3 --version / git --version 都有正确输出\n□ which/where 确认命令来源无旧版本干扰\n□ PATH、虚拟环境、.env 机制理解并实操过\n\n□ 目录树清晰：src/public/tests/docs/server 各就各位\n□ README 写明安装、启动、部署命令\n□ AGENTS.md 写明规则、禁区、验收\n□.gitignore 覆盖.env、node_modules/.venv、构建产物\n□.env.example 只有变量名，真秘密不进仓库\n\n□ 装依赖成功，启动命令能起开发服务器\n□ 浏览器打开本地地址看到页面，改一行能热更新\n□ 核心请求在 Network 里状态码正确\n□ 构建命令成功，产物目录生成正常\n\n□ 五层架构图画好：前端/后端/数据库/AI/第三方\n□ Key 只在服务端，接口都验权限\n□ 部署方式与域名路径确定，回滚方案明确\n□ 备份做过且恢复演练过",
tags: ["从零搭建", "检查清单", "系统要求", "环境配置", "应用架构", "文件目录", "运行原理"],
related: ["sys-overview", "sys-env-verify", "sys-setup-acceptance", "tpl-6"],
},
{
id: "sys-setup-acceptance", sectionId: "sys-setup", domainId: "d8", kind: "knowledge",
title: "搭建验收：四关全过才算环境真的好了", level: "必备",
summary: "环境关、项目关、架构关、运行关逐关验收；任何一关靠「应该没问题」，后面都会以报错形式讨回来。",
analogy: "像试营业验收：水电通、厨具齐、菜单定、真出三桌菜——全过才敢正式开业。",
points: [
"环境关：版本命令全有输出、PATH 指向正确、Git 能提交推送、编辑器/Agent 能按规则改代码",
"项目关：克隆/新建项目后照 README 能装依赖、能启动、目录与关键文件齐全、仓库无秘密",
"架构关：五层分工图能讲清、请求链路能指认、权限与 Key 位置正确、BaaS/自建选型有理由",
"运行关：本地改动能热更新、核心请求状态码正确、构建成功、部署预演或正式上线走通、回滚演练过",
"验收留痕：版本号、命令、截图、架构图存进 docs/；换电脑或隔月回来，照痕迹复现",
"没过的关不要硬闯：回专题对应节补齐再验收，跳关的代价是排错时分不清层",
],
pitfalls: ["只验收「装过了」，不验收「跑通了」", "验收靠记忆不留痕，换环境从零踩坑"],
practice: "用四关标准给你的当前环境打分，没过的关列补齐动作与截止时间。",
acceptance: "四关全部有证据通过；陌生人照你的 docs 能在新电脑复现环境并跑起项目。",
steps: [
"环境关：逐个敲验证命令并记录版本",
"项目关：按 README 从零装依赖并启动",
"架构关：画五层图并讲给一个人听（或写成文档）",
"运行关：改一行、发一次核心请求、构建一次、部署/回滚演练一次",
"把全部证据存进 docs/ 并提交 Git",
],
tags: ["从零搭建", "验收", "环境验收", "四关"],
related: ["sys-setup-checklist", "sys-env-verify", "sys-arch-layers", "sys-run-build-deploy"],
},
];

export const SYSTEM_STATS = {
items: SYSTEM_ITEMS.length,
sections: SYSTEM_SECTIONS.length,
essential: SYSTEM_ITEMS.filter((i) => i.level === "必备").length,
};
