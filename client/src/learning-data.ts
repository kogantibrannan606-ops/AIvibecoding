// P2 学习产品化数据层：
// 1) 阶段元数据（原文小节/代码/清单/测验计数、融合阶段条目），供蓝图与进度在首屏
//    直接使用，避免把原文大包打进首屏 JS（原文/纵深数据改为懒加载）。
// 2) 重做题库：原文 30 道测验保留题干与解析口径，选项全部重写——等长、答案位置
//    均衡、干扰项换成真实易错点；互动练习由二选一扩为四选项。
//    每题带提示（答错先提示不揭示）与关联小节深链接。

export interface StageMeta {
  no: number; sections: number; codes: number; checks: number; quizzes: number;
  duration: string; metaphor: string; deepDuration?: string; deepItemIds: string[];
  deepChecklist: number; deepSelfTest: number;
}

export const STAGE_META: StageMeta[] = [
  { no: 0, sections: 8, codes: 7, checks: 8, quizzes: 3, duration: "约 2–3 周", metaphor: "勘测土地与铺设水管", deepItemIds: [], deepChecklist: 0, deepSelfTest: 0 },
  { no: 1, sections: 6, codes: 4, checks: 6, quizzes: 3, duration: "约 3–5 周", metaphor: "打地基与装修", deepItemIds: [], deepChecklist: 0, deepSelfTest: 0 },
  { no: 2, sections: 6, codes: 5, checks: 6, quizzes: 3, duration: "约 3–5 周", metaphor: "精装修与房间划分", deepItemIds: [], deepChecklist: 0, deepSelfTest: 0 },
  { no: 3, sections: 5, codes: 5, checks: 5, quizzes: 3, duration: "约 3–5 周", metaphor: "搭建水电网络系统", deepDuration: "约 3–5 周", deepChecklist: 9, deepSelfTest: 5,
    deepItemIds: ["d6-k1", "mig-k-backend-layers", "mig-k-schema-errors", "deep-k-fastapi-sse", "d6-k3", "deep-k-jwt-auth", "mig-k-tenant-isolation", "d6-k5", "d6-k6", "q-k-thirdparty-api", "d6-k7", "d10-k4", "q-k-refund-reconciliation", "d6-k4", "d6-k4", "q-tool-object-storage", "mig-k-task-queue", "q-k-notifications", "mig-k-backend-layers", "deep-k-ai-api-security", "mig-k-mock-llm"] },
  { no: 4, sections: 5, codes: 5, checks: 5, quizzes: 3, duration: "约 3–5 周", metaphor: "建造数字档案室", deepItemIds: [], deepChecklist: 0, deepSelfTest: 0 },
  { no: 5, sections: 5, codes: 5, checks: 5, quizzes: 3, duration: "约 3–4 周", metaphor: "原料加工与仓储分类", deepItemIds: [], deepChecklist: 0, deepSelfTest: 0 },
  { no: 6, sections: 5, codes: 5, checks: 5, quizzes: 3, duration: "约 2–4 周", metaphor: "通水通电与对外开放", deepItemIds: [], deepChecklist: 0, deepSelfTest: 0 },
  { no: 7, sections: 5, codes: 5, checks: 5, quizzes: 3, duration: "约 3–5 周", metaphor: "安全流水线与全景雷达", deepItemIds: [], deepChecklist: 0, deepSelfTest: 0 },
  { no: 8, sections: 6, codes: 6, checks: 6, quizzes: 3, duration: "约 4–7 周", metaphor: "请入智能管家", deepDuration: "约 4–7 周", deepChecklist: 10, deepSelfTest: 6,
    deepItemIds: ["d7-k1", "d3-k5", "q-k-token-billing", "q-k-account-quota", "d7-k9", "d7-k10", "d7-k10", "d7-k3", "mig-k-schema-errors", "d7-k5", "mig-k-tool-calling-hitl", "mig-sc-agent-react", "d7-k6", "deep-k-skill-craft", "d4-k7", "d7-k4", "mig-k-chunking", "mig-k-hybrid-search", "mig-k-hybrid-search", "mig-k-tenant-isolation", "mig-sc-rag-isolation", "d7-k2", "deep-k-fastapi-sse", "mig-k-sse-ws", "mig-k-chat-state-machine", "deep-k-tool-capabilities", "d7-k7", "mig-k-mock-llm", "d7-k8", "q-c-prompt-injection", "deep-k-ai-code-review", "deep-k-ai-api-security", "mig-k-tpm-limit", "gh-k-token-economy", "d9-k4", "d9-k5", "sc-cost"] },
  { no: 9, sections: 5, codes: 5, checks: 5, quizzes: 3, duration: "约 2–4 周", metaphor: "现代化中央枢纽", deepDuration: "约 2–4 周", deepChecklist: 8, deepSelfTest: 6,
    deepItemIds: ["tool-39", "d9-k6", "mig-k-structured-logs", "mig-k-rpo-rto", "d8-k6", "q-k-data-portability", "mig-k-cicd", "tpl-6", "d9-k4", "d10-k3", "ops-k-cost-ledger", "sc-cost", "d6-k6", "mig-k-tpm-limit", "gh-k-token-economy", "d9-k5", "mig-k-fallback", "concept-36", "q-k-support-helpcenter", "d10-k6", "pf-k-growth", "ops-k-users-firewall", "ops-k-docker-prod", "sys-arch-baas-vs-self", "d3-k1", "ops-k-docker-prod", "ops-k-server-selection"] },
];

export const P1_SECTION_COUNT = 23;

/** P3 时长口径统一：全阶段一律按每周 8–12 小时估算，以阶段清单验收为准。
 *  融合阶段（3/8/9）用校准后的 deepDuration，其余用 duration，展示时统一补口径。 */
export const WEEKLY_HOURS = "每周 8–12 小时";
export function durationLabel(meta: StageMeta): string {
  const base = meta.deepDuration ?? meta.duration;
  return base.includes("每周") ? base : `${base}（${WEEKLY_HOURS}）`;
}
export const DEEP_STAGE_NOS = [3, 8, 9];

// 第 3 批 P1-5 可信判分：客户端题库只含题干/选项文本/提示/深链接，
// 不含 correctIndex、explanation 与选项 feedback——答案与解析只在服务端
// server/src/content/quiz-answers.json，作答后由 answerQuiz 响应返回揭示。
// 题干/选项/提示文字与搬迁前一致，仅答案数据移出客户端。
export interface QuizOption { text: string }
export interface QuizDef {
  id: string;
  stageNo: number;
  question: string;
  options: QuizOption[];
  hint: string;
  /** 关联小节：深链接目标 */
  sectionLabel: string;
  sectionHash: string;
}

// 原文 30 题（选项已重做：等长、答案位置均衡、干扰项为真实易错点）
export const ORIG_QUIZZES: QuizDef[] = [
  {"id":"q0-1","stageNo":0,"question":"启动开发服务时提示 EADDRINUSE: address already in use :::3000，根因是什么？","options":[{"text":"该端口已被另一个进程占用，旧服务还没停"},{"text":"当前用户对项目目录没有写入权限，无法启动"},{"text":"配置文件里的端口号写成了字符串而非数字"},{"text":"本机 DNS 解析失败，域名无法指向本地服务"}],"hint":"先看错误名：Address In Use 字面是什么意思？","sectionLabel":"阶段 0 · 小节 0-2 程序、进程、线程与端口","sectionHash":"#/stage/0/orig-sec-0-2"},
  {"id":"q0-2","stageNo":0,"question":"处理耗时的 AI API 调用或文件读取时，为什么推荐 async / await 异步语法？","options":[{"text":"async 会把单线程程序自动拆成多线程并行"},{"text":"等待网络或磁盘时让出执行权，主线程不被卡住"},{"text":"async 能让慢接口本身变快，减少服务器耗时"},{"text":"只要加上 async，异常就不会再抛到调用方"}],"hint":"区分「等待时去干别的」和「事情本身变快」。","sectionLabel":"阶段 0 · 小节 0-5 编程通用核心概念","sectionHash":"#/stage/0/orig-sec-0-5"},
  {"id":"q0-3","stageNo":0,"question":"在云服务器或 Docker 容器部署 Web 服务时，为什么监听 Host 要绑定 0.0.0.0 而不是 127.0.0.1？","options":[{"text":"绑定 0.0.0.0 能自动开启 HTTPS 加密传输"},{"text":"绑定 127.0.0.1 时端口会被防火墙默认放行"},{"text":"127.0.0.1 只接受本机回环，外部流量进不来"},{"text":"0.0.0.0 表示随机端口，每次启动都会变化"}],"hint":"想想容器外、反向代理的流量是从哪条路进来的。","sectionLabel":"阶段 0 · 小节 0-2 程序、进程、线程与端口","sectionHash":"#/stage/0/orig-sec-0-2"},
  {"id":"q1-1","stageNo":1,"question":"向大模型 API 发请求，接口返回 HTTP 429 状态码，最可能的含义是？","options":[{"text":"请求参数格式错误，服务端无法解析请求体"},{"text":"登录凭证已经过期，需要重新获取访问令牌"},{"text":"请求频率超限或配额用尽，被服务端限流"},{"text":"服务端内部异常，处理请求时发生崩溃"}],"hint":"4xx 是客户端侧问题；429 的英文名是 Too Many Requests。","sectionLabel":"阶段 1 · 小节 1-2 JavaScript 异步编程、HTTP 状态码与 SSE","sectionHash":"#/stage/1/orig-sec-1-2"},
  {"id":"q1-2","stageNo":1,"question":"关于 CORS 跨域问题，下列哪项是正确的？","options":[{"text":"后端服务没有启动时，浏览器才会报 CORS 错误"},{"text":"改用 form 表单提交，就能绕过所有跨域限制"},{"text":"只要前端加上请求头，浏览器就会放行跨域读取"},{"text":"浏览器执行同源策略，后端需返回允许的来源头"}],"hint":"想清楚：谁在拦截、谁才有资格放行？","sectionLabel":"阶段 1 · 小节 1-3 CORS 跨域安全机制与 OPTIONS 预检","sectionHash":"#/stage/1/orig-sec-1-3"},
  {"id":"q1-3","stageNo":1,"question":"持久化存储大模型长文本对话时，为什么优先 IndexedDB 而非 LocalStorage？","options":[{"text":"LocalStorage 在页面刷新后数据就会被清空"},{"text":"LocalStorage 容量小且同步阻塞，长文本易超限"},{"text":"IndexedDB 能自动把数据同步到云端服务器"},{"text":"LocalStorage 只能存数字，字符串需要先转换"}],"hint":"从容量上限和同步/异步两个维度比较。","sectionLabel":"阶段 1 · 小节 1-6 Web 客户端存储矩阵","sectionHash":"#/stage/1/orig-sec-1-6"},
  {"id":"q2-1","stageNo":2,"question":"在 React AI 聊天界面中，为什么要用 AbortController？","options":[{"text":"停止生成时真正终止流式请求，不再继续计费"},{"text":"把前端代码编译成 WebAssembly 提升性能"},{"text":"对传输中的 API Key 做端到端加密保护"},{"text":"自动压缩聊天记录，减少上下文 token 占用"}],"hint":"区分「把界面藏起来」和「把请求真停掉」。","sectionLabel":"阶段 2 · 小节 2-3 AI 聊天的 5 状态状态机思维","sectionHash":"#/stage/2/orig-sec-2-3"},
  {"id":"q2-2","stageNo":2,"question":"TypeScript 中定义「以数字为 key、字符串为 value」的字典对象，最佳类型是？","options":[{"text":"Array<string>，表示键值对字典结构类型"},{"text":"any，表示任意键值对且保留类型检查能力"},{"text":"Record<number, string>，约束键与值的类型"},{"text":"string[]，表示以数字为键的字符串字典类型"}],"hint":"哪个是专门约束键值对结构的内置工具类型？","sectionLabel":"阶段 2 · 小节 2-2 TypeScript 类型的交通护栏与高级泛型","sectionHash":"#/stage/2/orig-sec-2-2"},
  {"id":"q2-3","stageNo":2,"question":"Vite + React 应用中，环境变量要暴露给前端浏览器，变量名必须带什么前缀？","options":[{"text":"REACT_APP_ 前缀的变量会被 Vite 注入前端"},{"text":"VITE_ 前缀才注入前端，其余变量不暴露"},{"text":"SECRET_ 前缀表示加密之后再注入前端使用"},{"text":"所有环境变量默认注入，靠命名区分用途"}],"hint":"这是安全隔离设计：默认不暴露，显式标记才暴露。","sectionLabel":"阶段 2 · 小节 2-5 现代前端工程化构建与环境变量隔离","sectionHash":"#/stage/2/orig-sec-2-5"},
  {"id":"q3-1","stageNo":3,"question":"为什么 FastAPI 处理大模型 API 调用这类 I/O 密集任务时，性能远高于传统同步框架？","options":[{"text":"异步事件循环在等待 I/O 时并发处理其他连接"},{"text":"FastAPI 会把 Python 代码编译成机器码运行"},{"text":"FastAPI 默认开启多进程，靠堆进程数量提速"},{"text":"因为它不支持同步代码，逼开发者写异步"}],"hint":"等待模型返回的几秒钟里，进程在干什么？","sectionLabel":"阶段 3 · 小节 3-1 Python 异步编程与 FastAPI","sectionHash":"#/stage/3/orig-sec-3-1"},
  {"id":"q3-2","stageNo":3,"question":"收到需要处理 3 分钟的 PDF 转换任务，后端最佳处理策略是？","options":[{"text":"在路由函数里 sleep 等待，靠延长超时解决"},{"text":"让前端每秒轮询同一个同步接口直到完成"},{"text":"把大文件切成小块，让每次请求都在超时内"},{"text":"先返回 202 与任务号，后台队列异步处理"}],"hint":"HTTP 请求的生命周期撑得住 3 分钟吗？网关会先断。","sectionLabel":"阶段 3 · 小节 3-5 后台异步任务与 Celery / Redis 任务队列","sectionHash":"#/stage/3/orig-sec-3-5"},
  {"id":"q3-3","stageNo":3,"question":"FastAPI 自动化测试中，app.dependency_overrides 主要解决什么问题？","options":[{"text":"把数据库与鉴权依赖替换成替身，离线隔离测试"},{"text":"动态升级依赖包版本，避免手动修改配置"},{"text":"覆盖前端传来的参数，防止参数篡改攻击"},{"text":"在生产环境热更新依赖，不用重启服务"}],"hint":"测试时你最不想真的连上什么？","sectionLabel":"阶段 3 · 小节 3-4 FastAPI 依赖注入与 pytest 自动化单测","sectionHash":"#/stage/3/orig-sec-3-4"},
  {"id":"q4-1","stageNo":4,"question":"开发 AI RAG 应用时，相比 MySQL，选择 PostgreSQL 的最核心优势是？","options":[{"text":"PostgreSQL 不需要写 SQL，用自然语言查询"},{"text":"pgvector 让业务过滤与向量检索在同一库完成"},{"text":"MySQL 完全不支持事务与外键约束功能"},{"text":"PostgreSQL 只能存向量，不能存普通业务表"}],"hint":"RAG 查询同时需要哪两种能力？","sectionLabel":"阶段 4 · 小节 4-4 向量数据库与 pgvector 插件","sectionHash":"#/stage/4/orig-sec-4-4"},
  {"id":"q4-2","stageNo":4,"question":"pgvector 中哪种索引被认为是生产环境兼顾召回率与查询速度的首选？","options":[{"text":"B-Tree 索引，最适合高维向量近邻搜索"},{"text":"Hash 索引，能按相似度排序返回最近邻"},{"text":"HNSW 图索引，兼顾召回率与查询速度"},{"text":"全表扫描，数据量大时反而最快最准"}],"hint":"B-Tree/Hash 是精确匹配索引，近邻搜索需要什么结构？","sectionLabel":"阶段 4 · 小节 4-5 向量索引与检索性能调优","sectionHash":"#/stage/4/orig-sec-4-5"},
  {"id":"q4-3","stageNo":4,"question":"为什么不能用字符串拼接 SQL（例如 f\"SELECT * FROM users WHERE name='{user_input}'\"）？","options":[{"text":"拼接字符串会让查询计划无法被缓存复用"},{"text":"加号拼接不支持中文字符，容易出现乱码"},{"text":"ORM 生成的 SQL 一定比手写拼接更慢"},{"text":"用户输入能改写 SQL 逻辑，造成注入攻击"}],"hint":"如果 user_input 里带着引号和 OR，会发生什么？","sectionLabel":"阶段 4 · 小节 4-1 关系型数据库基础","sectionHash":"#/stage/4/orig-sec-4-1"},
  {"id":"q5-1","stageNo":5,"question":"文件上传校验为什么不能只依赖客户端传来的 filename 扩展名？","options":[{"text":"扩展名可被伪造，必须验文件头魔数与真实类型"},{"text":"扩展名长度有限，无法包含完整的格式信息"},{"text":"前端校验过之后，后端就不用再重复校验"},{"text":"改成随机文件名，就能防住恶意文件上传"}],"hint":"攻击者能不能把脚本改名成 .pdf 再上传？","sectionLabel":"阶段 5 · 小节 5-1 安全文件上传与校验","sectionHash":"#/stage/5/orig-sec-5-1"},
  {"id":"q5-2","stageNo":5,"question":"RAG 文本切块为什么推荐设置 10%~15% 的 Overlap（重叠区域）？","options":[{"text":"重叠越多召回越多，所以应该尽量加大重叠"},{"text":"重叠能降低 Embedding 模型的计算耗时"},{"text":"这是向量数据库对入库数据的强制要求"},{"text":"防止语义在切分边界断裂，关键上下文丢失"}],"hint":"切分点刚好落在关键句中间时，检索会丢什么？","sectionLabel":"阶段 5 · 小节 5-4 RAG 文本切块策略对比","sectionHash":"#/stage/5/orig-sec-5-4"},
  {"id":"q5-3","stageNo":5,"question":"多租户知识库在共享向量库中，如何防止 A 租户查到 B 租户的文档？","options":[{"text":"在前端界面上用 JavaScript 过滤掉他人数据"},{"text":"在提示词里要求模型不要泄露其他租户内容"},{"text":"写入时带 tenant_id，检索时底层强制过滤"},{"text":"给每个租户分配独立域名，靠域名隔离"}],"hint":"前端过滤和提示词，哪一个能挡住抓包越权？","sectionLabel":"阶段 5 · 小节 5-5 多租户 RBAC 权限隔离","sectionHash":"#/stage/5/orig-sec-5-5"},
  {"id":"q6-1","stageNo":6,"question":"AI 对话前端为什么推荐 SSE 而不是传统 HTTP 请求一次性返回？","options":[{"text":"SSE 的数据传输加密级别比 HTTPS 更高"},{"text":"传统 HTTP 请求无法传输 JSON 格式数据"},{"text":"SSE 能绕过浏览器的同源策略直接跨域"},{"text":"SSE 单向持续推送文本流，逐字呈现降首字延迟"}],"hint":"用户等 30 秒看完整答案，和逐字出现，差别在哪？","sectionLabel":"阶段 6 · 小节 6-4 Nginx 反向代理与 SSE 流式配置","sectionHash":"#/stage/6/orig-sec-6-4"},
  {"id":"q6-2","stageNo":6,"question":"Nginx 反向代理 SSE 时不设置 proxy_buffering off，会发生什么？","options":[{"text":"Nginx 会报错并主动断开 TCP 连接"},{"text":"Nginx 攒满缓冲区才一次性发，流式效果失效"},{"text":"Nginx 会自动把流式响应转成 WebSocket"},{"text":"客户端收到的状态码会变成 502 Bad Gateway"}],"hint":"buffering 的本职工作是什么？对流式响应意味着什么？","sectionLabel":"阶段 6 · 小节 6-4 Nginx 反向代理与 SSE 流式配置","sectionHash":"#/stage/6/orig-sec-6-4"},
  {"id":"q6-3","stageNo":6,"question":"处理多轮对话上下文时，最安全的滑动窗口截断策略是？","options":[{"text":"丢弃最新对话，只保留用户最早的第一句话内容"},{"text":"不做任何截断，每次把全部历史都发给模型处理"},{"text":"固定保留 System Prompt 并加上最近 N 轮对话"},{"text":"随机删除中间消息，凑够长度即可直接发送出去"}],"hint":"哪部分上下文永远不能被截掉？","sectionLabel":"阶段 6 · 小节 1-2 JavaScript 异步编程、HTTP 状态码与 SSE","sectionHash":"#/stage/6/orig-sec-1-2"},
  {"id":"q7-1","stageNo":7,"question":"不小心把真实 API Key push 到 GitHub 公开仓库，最紧急的应对是？","options":[{"text":"修改提交历史并强制推送，覆盖泄露记录"},{"text":"立即在控制台作废该 Key，并重新生成新 Key"},{"text":"在仓库里补上 .gitignore，忽略密钥文件"},{"text":"把仓库从 Public 改成 Private 就足够了"}],"hint":"爬虫几秒内就能扫到公开仓库的 Key，改历史还来得及吗？","sectionLabel":"阶段 7 · 小节 7-1 Git 分支规范与 API Key 防泄露","sectionHash":"#/stage/7/orig-sec-7-1"},
  {"id":"q7-2","stageNo":7,"question":"自动化 CI 流水线中，为什么要给外网 LLM API 写 Mock 打桩测试？","options":[{"text":"CI 环境被平台禁止发起任何外网请求"},{"text":"Mock 能把 API 响应速度提升到 1000 QPS"},{"text":"避免真实额度消耗与外网抖动，隔离被测逻辑"},{"text":"这是 GitHub Actions 平台的强制规定"}],"hint":"单元测试要测的是你的逻辑，还是模型厂商的可用性？","sectionLabel":"阶段 7 · 小节 7-3 Pytest 单元测试与 Mock LLM API","sectionHash":"#/stage/7/orig-sec-7-3"},
  {"id":"q7-3","stageNo":7,"question":"GitHub Actions 构建 Docker 镜像时，用 git commit SHA 做标签的主要目的是？","options":[{"text":"增加镜像的加密强度，防止被逆向分析"},{"text":"减小镜像的存储体积，加快拉取速度"},{"text":"防止镜像里的代码被他人下载盗用"},{"text":"精确对应源码版本，出问题可快速回滚"}],"hint":"线上出问题时，你怎么知道跑的是哪次提交？","sectionLabel":"阶段 7 · 小节 7-4 GitHub Actions CI/CD 流水线","sectionHash":"#/stage/7/orig-sec-7-4"},
  {"id":"q8-1","stageNo":8,"question":"多租户 RAG 为什么不能先全库检索、再让 LLM 判断用户是否有权阅读？","options":[{"text":"LLM 易被注入越权吐出，且浪费上下文与费用"},{"text":"向量数据库不支持存储租户 ID 这类字段"},{"text":"LLM 无法处理超过一百个字的文档内容"},{"text":"只要前端不展示，模型读到也无所谓"}],"hint":"秘密已经进了提示词，还剩哪道防线？","sectionLabel":"阶段 8 · 小节 8-1 RAG 多租户数据权限隔离","sectionHash":"#/stage/8/orig-sec-8-1"},
  {"id":"q8-2","stageNo":8,"question":"混合检索中，BM25 与 Dense Vector 的优势分别是什么？","options":[{"text":"BM25 擅长语义泛化，Dense 擅长精确型号匹配"},{"text":"BM25 擅长精确专名匹配，Dense 擅长语义泛化"},{"text":"两者没有本质区别，可以互相替换使用"},{"text":"BM25 只能在前端运行，Dense 只能在后端"}],"hint":"搜产品型号和搜近义说法，分别靠什么？","sectionLabel":"阶段 8 · 小节 8-2 混合检索 BM25 + 向量 + RRF","sectionHash":"#/stage/8/orig-sec-8-2"},
  {"id":"q8-3","stageNo":8,"question":"父子文档切块（Parent-Child Chunking）策略的核心价值在于？","options":[{"text":"增加数据库写入复杂度，换取更高安全性"},{"text":"自动把英文文档翻译成中文再入库检索"},{"text":"解决小块检索准与大块上下文全的冲突"},{"text":"节省全部存储空间，不再需要原文文件"}],"hint":"检索命中率和给模型读的完整度，为什么互相拉扯？","sectionLabel":"阶段 8 · 小节 8-3 高级 Chunking 与重排","sectionHash":"#/stage/8/orig-sec-8-3"},
  {"id":"q9-1","stageNo":9,"question":"云上 VPC 中，数据库为什么必须部署在私有子网？","options":[{"text":"私有子网无公网 IP，断绝公网直连入侵"},{"text":"私有子网的磁盘读写速度比公网快百倍"},{"text":"PostgreSQL 本身不支持公网连接方式"},{"text":"放在私有子网可以省下购买域名的费用"}],"hint":"数据库端口暴露在公网，会被什么扫到？","sectionLabel":"阶段 9 · 小节 9-1 云厂商选型与 VPC 隔离网络","sectionHash":"#/stage/9/orig-sec-9-1"},
  {"id":"q9-2","stageNo":9,"question":"AI 应用场景中，为什么仅靠 QPS 限流是不够的？","options":[{"text":"QPS 限流不支持 HTTPS 加密连接"},{"text":"单次请求 token 量差异巨大，QPS 看不见消耗"},{"text":"大模型无法识别 429 限流状态码"},{"text":"Redis 无法计算每秒请求数量"}],"hint":"一次请求 100 token 和一次 10 万 token，QPS 分得清吗？","sectionLabel":"阶段 9 · 小节 9-2 Token 速率限制与成本治理","sectionHash":"#/stage/9/orig-sec-9-2"},
  {"id":"q9-3","stageNo":9,"question":"语义缓存与传统精确匹配缓存的最大区别是？","options":[{"text":"语义缓存只能存储图片，不能存储文本"},{"text":"语义缓存每次命中都会消耗真实 token"},{"text":"语义缓存靠关键词重合度判断问题是否相同"},{"text":"语义缓存按向量相似度命中意思相近的问题"}],"hint":"「怎么退货」和「退货流程」字面不同、意思相同，谁能命中？","sectionLabel":"阶段 9 · 小节 9-3 语义缓存降低延迟与开销","sectionHash":"#/stage/9/orig-sec-9-3"},
];

// 阶段互动练习 30 题（四选项，选项顺序已按题号轮转）
export const STAGE_EXERCISES: Record<number, QuizDef[]> = {
  0: [
    {"id":"ex-s0-1","stageNo":0,"question":"AI 给你一条带 rm -rf 的命令让你清理项目，你先做什么？","options":[{"text":"把 rm 换成 mv 移到回收站，其他不变"},{"text":"直接回车执行，AI 给的命令一般不会错"},{"text":"先备份整个磁盘，再原样执行这条命令"},{"text":"让它逐段解释路径与影响，确认目标后再执行"}],"hint":"删除类命令的第一原则是什么？","sectionLabel":"阶段 0 · 互动练习","sectionHash":"#/stage/0/stage-exercise-0"},
    {"id":"ex-s0-2","stageNo":0,"question":"装完 Node 后敲 node --version 显示 command not found，第一步？","options":[{"text":"重启终端并检查 PATH，仍不行看安装排错条目"},{"text":"立刻卸载重装三遍，直到命令能用为止"},{"text":"改用 sudo node --version 绕过权限限制"},{"text":"在项目里新建一个 node 文件冒充命令"}],"hint":"命令找不到，通常是系统不知道去哪找它。","sectionLabel":"阶段 0 · 互动练习","sectionHash":"#/stage/0/stage-exercise-0"},
    {"id":"ex-s0-3","stageNo":0,"question":"准备让 AI 大改项目结构，动手前最重要的一步？","options":[{"text":"先 Git 提交存档，再让它动手改结构"},{"text":"复制一份项目文件夹到桌面当备份"},{"text":"改完再提交，反正编辑器能撤销操作"},{"text":"先把需求说得更详细，改完再一起提交"}],"hint":"大改之前，你需要一个能回去的点。","sectionLabel":"阶段 0 · 互动练习","sectionHash":"#/stage/0/stage-exercise-0"},
  ],
  1: [
    {"id":"ex-s1-1","stageNo":1,"question":"AI 给的页面手机上按钮点不准、文字溢出，先查什么？","options":[{"text":"换一套配色，让页面显得更高级专业"},{"text":"把字体整体调小，溢出自然就消失了"},{"text":"响应式断点与触控尺寸，改完真机验证"},{"text":"提示用户横屏使用，避开窄屏布局问题"}],"hint":"先分清是可用性问题还是美观问题。","sectionLabel":"阶段 1 · 互动练习","sectionHash":"#/stage/1/stage-exercise-1"},
    {"id":"ex-s1-2","stageNo":1,"question":"点击按钮后页面毫无反应，第一现场是？","options":[{"text":"浏览器控制台与网络面板看报错与请求"},{"text":"清缓存刷新几次，多数问题会自动好"},{"text":"换个浏览器打开，确认是不是兼容问题"},{"text":"让 AI 把整个页面重写一遍再试试"}],"hint":"排错先看证据，不要先动手改。","sectionLabel":"阶段 1 · 互动练习","sectionHash":"#/stage/1/stage-exercise-1"},
    {"id":"ex-s1-3","stageNo":1,"question":"落地页想被搜索引擎收录，先补什么？","options":[{"text":"标题/描述/语义结构/站点地图等基础项"},{"text":"每天手动提交链接到搜索引擎后台"},{"text":"买一堆外链，把权重先堆起来再说"},{"text":"在页面里堆满关键词，提高相关性"}],"hint":"SEO 先做页面自身的基础功课。","sectionLabel":"阶段 1 · 互动练习","sectionHash":"#/stage/1/stage-exercise-1"},
  ],
  2: [
    {"id":"ex-s2-1","stageNo":2,"question":"AI 写的组件把同一份数据在三处各存一份，你要求？","options":[{"text":"收敛到单一数据源，其余派生或订阅"},{"text":"给三处数据加同步代码，互相保持一致"},{"text":"约定好更新顺序，靠纪律避免不一致"},{"text":"能跑就行，以后再慢慢统一数据来源"}],"hint":"同一份数据，真相应该有几份？","sectionLabel":"阶段 2 · 互动练习","sectionHash":"#/stage/2/stage-exercise-2"},
    {"id":"ex-s2-2","stageNo":2,"question":"类型检查报错，AI 提议加 any 绕过，你的态度？","options":[{"text":"把报错文件排除出类型检查范围"},{"text":"换成 unknown 再断言成目标类型"},{"text":"接受提议，先上线再慢慢补类型"},{"text":"拒绝，让它解释类型不匹配的根因并修对"}],"hint":"类型报错是护栏在工作，还是在添乱？","sectionLabel":"阶段 2 · 互动练习","sectionHash":"#/stage/2/stage-exercise-2"},
    {"id":"ex-s2-3","stageNo":2,"question":"列表一万条滚动卡顿，优先方案？","options":[{"text":"给列表加防抖，减少滚动事件触发"},{"text":"让用户换更好的手机再来使用产品"},{"text":"分页加载，每页只显示二十条数据"},{"text":"虚拟列表只渲染可视区内的条目"}],"hint":"卡顿的根源是渲染了多少 DOM？","sectionLabel":"阶段 2 · 互动练习","sectionHash":"#/stage/2/stage-exercise-2"},
  ],
  3: [
    {"id":"ex-s3-1","stageNo":3,"question":"普通用户改请求参数能看到管理员数据，第一步？","options":[{"text":"前端判断角色，非管理员不发这个请求"},{"text":"给接口换个难猜的路径名称防扫描"},{"text":"把管理员入口藏得更深一点防发现"},{"text":"服务端逐接口验权并做归属过滤，再审计日志"}],"hint":"权限判断应该发生在哪一层才可信？","sectionLabel":"阶段 3 · 互动练习","sectionHash":"#/stage/3/stage-exercise-3"},
    {"id":"ex-s3-2","stageNo":3,"question":"支付回调偶尔重复到达导致双倍权益，修法？","options":[{"text":"权益发放前人工核对订单再放行"},{"text":"让支付平台别重复发送回调通知"},{"text":"订单状态机加幂等键，已处理直接返回成功"},{"text":"回调处理加锁，同一时间只处理一个"}],"hint":"重复执行同一操作，结果应该怎样？","sectionLabel":"阶段 3 · 互动练习","sectionHash":"#/stage/3/stage-exercise-3"},
    {"id":"ex-s3-3","stageNo":3,"question":"AI 写第三方 API 调用参数很自信，你先做什么？","options":[{"text":"直接上线看报错，错了再改也不迟"},{"text":"让另一个 AI 模型复核这段参数"},{"text":"查官方文档核对并在沙箱环境联调"},{"text":"先在测试账号上真实扣一笔小额验证"}],"hint":"外部接口的真相来源是谁？","sectionLabel":"阶段 3 · 互动练习","sectionHash":"#/stage/3/stage-exercise-3"},
  ],
  4: [
    {"id":"ex-s4-1","stageNo":4,"question":"要给线上表加字段，正确顺序？","options":[{"text":"停机维护窗口里改，改完再启动服务"},{"text":"直接连生产库改，改完再补变更记录"},{"text":"备份、写迁移、类生产验证、上线、核对数据"},{"text":"先改代码上线，再补数据库字段"}],"hint":"生产变更要可回滚、可审计，靠什么？","sectionLabel":"阶段 4 · 互动练习","sectionHash":"#/stage/4/stage-exercise-4"},
    {"id":"ex-s4-2","stageNo":4,"question":"知识库查到了其他租户文档，先查？","options":[{"text":"提示词里加一句不要泄露他人文档"},{"text":"前端展示前再过滤一遍他人文档"},{"text":"检索是否先按归属过滤，入库元数据是否完整"},{"text":"把向量库换成每租户一个独立实例"}],"hint":"隔离应该发生在检索的哪一步？","sectionLabel":"阶段 4 · 互动练习","sectionHash":"#/stage/4/stage-exercise-4"},
    {"id":"ex-s4-3","stageNo":4,"question":"备份任务每天显示成功，算安全吗？","options":[{"text":"不算，必须演练恢复并验证数据完整"},{"text":"算，再多存一份到另一台服务器更稳"},{"text":"看备份文件大小正常增长就算安全"},{"text":"算，有备份文件存在就可以放心"}],"hint":"备份的验收标准是什么？","sectionLabel":"阶段 4 · 互动练习","sectionHash":"#/stage/4/stage-exercise-4"},
  ],
  5: [
    {"id":"ex-s5-1","stageNo":5,"question":"知识库答非所问，先查什么？","options":[{"text":"立刻换更贵的模型，理解力更强"},{"text":"切块质量、元数据与召回结果如何"},{"text":"把提示词写得更长更详细一些"},{"text":"调高温度参数，让回答更发散"}],"hint":"回答质量先取决于喂了什么材料。","sectionLabel":"阶段 5 · 互动练习","sectionHash":"#/stage/5/stage-exercise-5"},
    {"id":"ex-s5-2","stageNo":5,"question":"用户删除了文档，管线必须同步？","options":[{"text":"原文件、切块与向量一并删除并验证"},{"text":"标记删除状态，检索时跳过即可"},{"text":"等下次全量重建索引时统一清理"},{"text":"只删原文件即可，向量会自然过期"}],"hint":"删除要删到哪几层才算删干净？","sectionLabel":"阶段 5 · 互动练习","sectionHash":"#/stage/5/stage-exercise-5"},
    {"id":"ex-s5-3","stageNo":5,"question":"扫描件 PDF 解析出来全是乱码，怎么办？","options":[{"text":"走 OCR 识别并抽样核对识别质量"},{"text":"把 PDF 转成图片直接存进知识库"},{"text":"直接入库，让模型自己理解乱码"},{"text":"换一个解析库再试，问题多半在库"}],"hint":"扫描件和电子版 PDF 的本质区别？","sectionLabel":"阶段 5 · 互动练习","sectionHash":"#/stage/5/stage-exercise-5"},
  ],
  6: [
    {"id":"ex-s6-1","stageNo":6,"question":"上线后白屏、刷新子页面 404，先查？","options":[{"text":"控制台报错、资源路径与路由回退配置"},{"text":"让用户清缓存后重新打开页面"},{"text":"把所有路由改回哈希模式避开 404"},{"text":"立刻回滚并放弃这次版本发布"}],"hint":"白屏加子页面 404，证据在哪？","sectionLabel":"阶段 6 · 互动练习","sectionHash":"#/stage/6/stage-exercise-6"},
    {"id":"ex-s6-2","stageNo":6,"question":"准备发布大版本，上线前必须确认？","options":[{"text":"发公告通知用户维护两小时"},{"text":"新版本在本地跑通就可以发布"},{"text":"挑个没人用的时间偷偷发上去"},{"text":"备份、回滚路径、告警三件套齐全"}],"hint":"敢发布的前提是出事能怎么办？","sectionLabel":"阶段 6 · 互动练习","sectionHash":"#/stage/6/stage-exercise-6"},
    {"id":"ex-s6-3","stageNo":6,"question":"服务器月费很低但总账单高，先看？","options":[{"text":"关掉监控与日志服务省一笔费用"},{"text":"再买一台更便宜的服务器替换"},{"text":"带宽、存储、模型调用等变动成本明细"},{"text":"把所有服务迁到免费额度平台"}],"hint":"固定费用低时，账单高在哪？","sectionLabel":"阶段 6 · 互动练习","sectionHash":"#/stage/6/stage-exercise-6"},
  ],
  7: [
    {"id":"ex-s7-1","stageNo":7,"question":"AI 的 diff 里混了无关重构，你怎么做？","options":[{"text":"先合并，下个版本再把重构补测试"},{"text":"让 AI 解释重构理由，合理就合并"},{"text":"能跑就一起合并，省得再拆一次"},{"text":"要求拆分，只合并规格内变更"}],"hint":"一次变更的范围应该由什么决定？","sectionLabel":"阶段 7 · 互动练习","sectionHash":"#/stage/7/stage-exercise-7"},
    {"id":"ex-s7-2","stageNo":7,"question":"智能体申请直接操作生产数据库？","options":[{"text":"先备份再给权限，出事恢复即可"},{"text":"给它权限，效率优先别拖慢进度"},{"text":"拒绝：只读或脱敏副本，写操作走审查"},{"text":"给只读权限，但允许它临时提权"}],"hint":"生产数据的访问原则是什么？","sectionLabel":"阶段 7 · 互动练习","sectionHash":"#/stage/7/stage-exercise-7"},
    {"id":"ex-s7-3","stageNo":7,"question":"CI 偶尔红、重跑就绿，态度是？","options":[{"text":"当没事，习惯性重跑到绿为止"},{"text":"定位 flaky 根因，修好或隔离并记录"},{"text":"把这条测试删掉，流水线就稳定了"},{"text":"调大超时时间，让它慢慢跑完"}],"hint":"门禁时红时绿，团队还会信它吗？","sectionLabel":"阶段 7 · 互动练习","sectionHash":"#/stage/7/stage-exercise-7"},
  ],
  8: [
    {"id":"ex-s8-1","stageNo":8,"question":"免费试用上线一周账单暴涨，先查什么？","options":[{"text":"给所有用户发邮件提醒节约使用"},{"text":"立刻换最便宜的模型压低单价"},{"text":"先看用量记录：谁在烧、是否无限额或被刷"},{"text":"关掉免费试用，只保留付费用户"}],"hint":"账单异常的第一步是优化还是定位？","sectionLabel":"阶段 8 · 互动练习","sectionHash":"#/stage/8/stage-exercise-8"},
    {"id":"ex-s8-2","stageNo":8,"question":"知识库要接公司内部文档，检索设计第一原则？","options":[{"text":"全库检索，提示词里写不要泄露"},{"text":"先按权限过滤再检索，回答带引用"},{"text":"检索后按权限隐藏无权查看的段落"},{"text":"内部文档可信，不需要做权限过滤"}],"hint":"权限过滤应该在检索前还是检索后？","sectionLabel":"阶段 8 · 互动练习","sectionHash":"#/stage/8/stage-exercise-8"},
    {"id":"ex-s8-3","stageNo":8,"question":"想把客服 Agent 接到退款工具，护栏怎么设？","options":[{"text":"退款金额上限加人工确认加全程日志"},{"text":"只允许退小额，大额自动转人工"},{"text":"退款后发通知，异常再追回款项"},{"text":"让它自主退款，提升用户体验"}],"hint":"涉钱工具的护栏三要素是什么？","sectionLabel":"阶段 8 · 互动练习","sectionHash":"#/stage/8/stage-exercise-8"},
  ],
  9: [
    {"id":"ex-s9-1","stageNo":9,"question":"用户增长但毛利转负，先算什么？","options":[{"text":"立刻扩容服务器，承接更多用户"},{"text":"单用户成本结构：模型/带宽/抽成各占多少"},{"text":"马上涨价，把毛利先拉回正数"},{"text":"砍掉免费版，只服务付费用户"}],"hint":"毛利转负先看总量还是结构？","sectionLabel":"阶段 9 · 互动练习","sectionHash":"#/stage/9/stage-exercise-9"},
    {"id":"ex-s9-2","stageNo":9,"question":"有人建议一人公司上微服务加 K8s，你的判断？","options":[{"text":"先看指标证据与运维能力，多数情况单体足够"},{"text":"先上 K8s，微服务以后再慢慢拆"},{"text":"用托管微服务平台，复杂度就消失了"},{"text":"大厂都这么做，跟着上不会错"}],"hint":"引入复杂度要换来什么？","sectionLabel":"阶段 9 · 互动练习","sectionHash":"#/stage/9/stage-exercise-9"},
    {"id":"ex-s9-3","stageNo":9,"question":"灾备方案写好了，下一步？","options":[{"text":"再写一份更详细的灾备方案文档"},{"text":"买更高规格的备份存储服务"},{"text":"归档文档，事故时再翻出来看"},{"text":"演练恢复并记录实际 RPO 与 RTO"}],"hint":"方案和能力之间差哪一步？","sectionLabel":"阶段 9 · 互动练习","sectionHash":"#/stage/9/stage-exercise-9"},
  ],
};

// 条目详情互动练习 12 题
export const ITEM_EXERCISES: Record<string, QuizDef[]> = {
  "mig-sc-spec-guardrail": [
    {"id":"ex-item-mig-sc-spec-guardrail-1","stageNo":7,"question":"AI 准备直接改支付逻辑且没写规格，你先做什么？","options":[{"text":"让它先改，改完再看效果如何"},{"text":"先写 SPEC：功能、非目标、异常、验收，再动手"},{"text":"口头交代注意事项，让它边改边问"},{"text":"先备份代码，改坏了再回滚重来"}],"hint":"动手前先定什么？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-spec-guardrail"},
    {"id":"ex-item-mig-sc-spec-guardrail-2","stageNo":7,"question":"智能体要执行删数据操作，护栏应该？","options":[{"text":"先软删除标记，三十天后自动真删"},{"text":"触发人工确认，批准后才真正执行"},{"text":"只允许在夜间低峰期自动执行删除"},{"text":"自动执行并记录日志，事后可追溯"}],"hint":"不可逆操作需要什么？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-spec-guardrail"},
    {"id":"ex-item-mig-sc-spec-guardrail-3","stageNo":7,"question":"验收时发现 diff 里有无关改动？","options":[{"text":"让 AI 补写说明，解释无关改动"},{"text":"先合并，再开一个任务专门审查"},{"text":"能跑就一起合并，省一次提交"},{"text":"要求撤销无关改动，只留规格内变更"}],"hint":"变更范围由规格决定还是由 AI 决定？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-spec-guardrail"},
  ],
  "mig-sc-agent-react": [
    {"id":"ex-item-mig-sc-agent-react-1","stageNo":8,"question":"Agent 查完数据准备把通知发给外部邮箱，下一步？","options":[{"text":"直接发送并汇报结果，提高效率"},{"text":"停在人工审查，批准后才真正外发"},{"text":"先发给自己预览，没问题再转发"},{"text":"加上免责声明后自动发送出去"}],"hint":"外发类工具的默认状态应该是什么？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-agent-react"},
    {"id":"ex-item-mig-sc-agent-react-2","stageNo":8,"question":"Agent 循环 20 步还没完成任务？","options":[{"text":"让它继续跑，总会自己完成"},{"text":"重启 Agent，让它从头再试一次"},{"text":"换更强的模型继续当前循环"},{"text":"触发步数/成本上限，停下并报告"}],"hint":"受控 Agent 必须预先定义什么？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-agent-react"},
    {"id":"ex-item-mig-sc-agent-react-3","stageNo":8,"question":"工具参数里出现没校验的外部输入？","options":[{"text":"执行后检查结果，异常再回滚"},{"text":"把输入转义一下就可以放心执行"},{"text":"交给模型自己判断是否安全"},{"text":"先用 Schema 校验，非法就拒绝执行"}],"hint":"校验应该发生在执行前还是执行后？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-agent-react"},
  ],
  "mig-sc-rag-isolation": [
    {"id":"ex-item-mig-sc-rag-isolation-1","stageNo":8,"question":"租户 A 提问，检索应该怎么做？","options":[{"text":"全库检索，前端隐藏他人文档标题"},{"text":"检索 A 的文档时顺带参考他人文档"},{"text":"先按 tenant_id 过滤，再做向量排序"},{"text":"全库检索后让模型只答 A 的内容"}],"hint":"过滤在排序前还是排序后？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-rag-isolation"},
    {"id":"ex-item-mig-sc-rag-isolation-2","stageNo":8,"question":"文档入库时最关键的元数据是？","options":[{"text":"上传时间精确到秒的时间戳"},{"text":"文件名好看就行，方便人工查找"},{"text":"租户/用户归属、来源、页码信息"},{"text":"文档字数与段落数量等统计信息"}],"hint":"隔离与引用分别靠什么字段？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-rag-isolation"},
    {"id":"ex-item-mig-sc-rag-isolation-3","stageNo":8,"question":"如何证明隔离有效？","options":[{"text":"用另一租户账号交叉查询实测查不到"},{"text":"看代码里写了过滤条件就足够"},{"text":"让模型承诺不会泄露他人文档"},{"text":"检查前端界面没有展示他人文档"}],"hint":"验收靠声明还是靠实测？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-rag-isolation"},
  ],
  "mig-sc-state-machine": [
    {"id":"ex-item-mig-sc-state-machine-1","stageNo":8,"question":"流式输出中用户又点了发送？","options":[{"text":"状态机禁止：streaming 态不可 send"},{"text":"再发一次，后到的覆盖先到的"},{"text":"把新消息排队，生成完自动发送"},{"text":"禁用发送按钮样式，逻辑不用改"}],"hint":"防重提交靠状态机还是靠用户自觉？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-state-machine"},
    {"id":"ex-item-mig-sc-state-machine-2","stageNo":8,"question":"用户点停止生成，应该发生什么？","options":[{"text":"AbortController 真正中止请求，落 aborted 态"},{"text":"等当前句生成完再自然停止"},{"text":"刷新页面，生成自然就会中断"},{"text":"隐藏输出区域，用户看不到即可"}],"hint":"停止要停到哪一层才算停？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-state-machine"},
    {"id":"ex-item-mig-sc-state-machine-3","stageNo":8,"question":"接口返回 429，界面落到？","options":[{"text":"静默失败，假装消息已发送"},{"text":"立刻切换到备用模型重试一次"},{"text":"error 态并给出稍后重试的入口"},{"text":"自动无限重试直到请求成功"}],"hint":"限流时界面应该给用户什么？","sectionLabel":"条目互动练习","sectionHash":"#/item/mig-sc-state-machine"},
  ],
};

export const QUIZ_BANK: Map<string, QuizDef> = new Map(
  [...ORIG_QUIZZES, ...Object.values(STAGE_EXERCISES).flat(), ...Object.values(ITEM_EXERCISES).flat()]
    .map((q) => [q.id, q]),
);
export const QUIZ_TOTAL = QUIZ_BANK.size;
