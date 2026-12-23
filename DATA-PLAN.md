# Data Plan

## Context provenance
- `拉取部署：https://github.com/yuanboob/AIVibeCode.git` + `确认继续部署` (verbatim user request; user confirmed after a risk prompt, so deploy as-is)
- `这是从 GitHub 仓库拉取后原样部署，不是重新设计或仿制。仓库已克隆在 ~/workspace/AIVibeCode，提交 6cec681。请以该目录的源码为准导入/部署为同 slug 的 TypeScript fullstack Space，完整保留 client、server/src/actions.ts、Drizzle schema 与 drizzle 迁移、内容数据、学习进度/测验/标记等全部现有功能和界面；不要删减内容，不要改成静态页。` (parent handoff; defines scope: verbatim import, no redesign, no content cuts)

## Tested sources
### Local clone of the GitHub repo (~/workspace/AIVibeCode @ 6cec681)
**Used by**: whole artifact — client UI/content, server actions, Drizzle schema + migrations copied verbatim into the artifact dir
**Test command**: `cd ~/workspace/AIVibeCode && git log -1 --oneline && find . -path ./.git -prune -o -type f -print`
**Sample output**: `6cec681 Add AI编程知识与工具应用源码`; tree contains client/src (App.tsx 3632 lines + 20 content/UI modules), server/src/actions.ts (360 lines, 9 actions: getMarks/setMark/clearMarks/getContent/getLearning/setCheck/answerQuiz/saveProfile/clearLearning), server/src/schema.ts (marks, learning_checks, quiz_attempts, learner_profile), server/src/content/{original,deep,p1,quiz-answers}.json, drizzle/0001–0003 + meta/_journal.json, scripts/check-content.ts
**Processing**: copy source files as-is (client/, server/, drizzle/, scripts/, DATA-PLAN.md, README.md, config files). Keep the artifact's own space.json/icon (runtime-owned; repo space.json differs only in description wording). No app.db in repo — fresh DB created by migrations 0001–0003, progress starts empty as the README states.

### Dependency / runtime-surface check
**Used by**: build (no new packages needed)
**Test command**: `diff package.json` vs scaffold + `grep -RhnE "^import .* from " client/src server/src` + grep for fetch/eval/process.env/spawnTask/inference
**Sample output**: package.json identical to scaffold (react 19.2.5, @tanstack/react-query, drizzle-orm, zod, recharts); real imports only from scaffold packages + relative modules; no runtime fetch/eval/env/agent/inference calls — `openai`/`node:child_process`/`fetch(...)` hits are inside teaching code-example strings (deep-migration-data.ts anti-pattern examples), external URLs are outbound content links only
**Processing**: no add_dependencies call; no declared_hosts (runtime reads nothing external; links out only).

## Long-term data behavior
- **Refresh policy**: none — all content is bundled in the repo (client data modules + server content JSON via getContent); no schedule.
- **Growth**: user rows only — marks, learning_checks, quiz_attempts, learner_profile grow as the user favorites/checks/answers; content fixed at this commit.
- **Ordering**: as implemented in the repo's actions/UI, unchanged.
- **Time semantics**: as implemented in the repo (timestamp_ms columns; quiz dueAt spaced-review), unchanged.

## Rejected approaches
- **Tried**: treating this as a fresh design/build from the artifact name
  **Why rejected**: user + handoff explicitly require verbatim deployment of the repo, full content and features preserved.
- **Tried**: copying repo space.json/icon over the artifact's
  **Why rejected**: runtime owns icon/shell metadata; slug/name/platformVersion already match, only description wording differs.

---

# 仓库原 DATA-PLAN.md（随源码原样保留）

# Data Plan

- 内容库为原创整理（client/src/data.ts），工具价格与平台规则标注复核日期，以官网为准。
- 2026-12-20 旧项目迁移：来源为用户上传的 `workspace/user/files/ai-fullstack-guide-src.tar.gz`
  （解压副本 `workspace/ai-fullstack-guide-review/ai-fullstack-guide`）。
  深度读取了 src/data/stages/stage0.ts–stage9.ts、aiWorkflowChapter.ts、src/data/aiCodingData.ts、
  ecosystemData.ts、careerMatrixData.ts，以及 InteractiveSimulators 与 Blueprint/AICoding/Ecosystem/Career 视图。
  迁移方式（client/src/migration-data.ts）：按当前 12 大知识域重组，不按旧课程阶段原样塞回；
  与现有条目重复的合并增厚（原 id 不变，收藏/清单/已掌握保留），缺失的新增并标注
  「旧项目迁移」来源与必备/常用/进阶/选修等级；旧测验改自测/验收；4 个模拟器改互动练习场景。
  修正旧问题：阶段数统一 stage0–stage9、模型/价格不写死、口诀与绝对化说法弱化为选型参考、条目标注来源与迁移日期。
- 用户标记（收藏/清单/已掌握）存于服务端 marks 表，与内容条目 id 对应。
- 2026-12-20 全面检查质量层（client/src/quality-data.ts）：审计 318 条后增厚必备知识 46、
  工具 58、必备概念 15、模板 18、排错 21、场景 17；新增知识 31、工具 6、概念 6、
  场景 3、模板 3、排错 4，全站 371 条。同义条目（上下文工程/MCP/SEO/Git 等）按
  知识/工具/概念分层合并说明，保留原 id 以保收藏/清单/已掌握；修正绝对化与时效说法，
  价格规则复核日期 2026-12-20 以官网为准，不写死模型型号结论。
- 2026-12-20 系统专题（client/src/system-data.ts）：用户追问系统要求、环境配置、应用架构、
  文件目录、运行原理是否介绍清楚。审计结论：此前仅有终端/.env/Git/端口/部署等散条，
  无系统要求、无完整装机流程、无目录树、无请求链路。新增专题「开发环境与应用架构」
  6 节 21 条（系统要求/环境配置/应用架构/文件目录/运行原理/从零搭建与验收），含图示、
  目录树、流程与可复制清单；条目按 domainId 并入 12 大知识域、related 显式互链旧条目，
  原 id 与收藏/清单/已掌握保留，全站 392 条。硬件档位与版本为选型建议，以官网为准。
- 2026-12-20 深度迁移第二轮（client/src/deep-migration-data.ts）：用户反馈迁移还不够，
  逐项审计旧项目（56 小节/52 代码/56 清单/30 测验、aiCodingData、ecosystemData、
  careerMatrixData、导师/审查/模拟器/主要视图与 server 安全设计）后补全有机融合：
  52 代码示例逐项落位代码实验室（修正 kill 直杀、密码内联、python3 -v 等危险/错误写法，
  另补 4 个无代码小节与审查 5 反例/导师/接口安全实验室），56 清单模板化、30 测验自测化，
  新增知识 22、模板 10、概念 8、排错 6，全站 438 条；12 个主题包串联知识+工具+概念+
  代码+模板+排错+场景，旧阶段只作前置/进阶路径；应用内「迁移覆盖」页含 108 行覆盖矩阵
  （已迁移/合并增厚/本次补齐/主动舍弃及理由）可点开融合条目，旧标题别名进搜索。
  主动舍弃：课表形态、写死时效数字、可猜选项、在线模型调用。
- 2026-12-20 三轴架构重构（client/src/architecture.ts）：按用户确认的系统架构
  （workspace/your_files/AI编程知识工具网站-系统架构.md）重组全站。纵轴生命周期八步
  （认识→准备→设计→开发→上线→收费→获客→运营），横轴必备/常用/进阶分层（选修归入进阶层），
  纵深轴主题/概念/工具/场景/问题/模板互链（显式关系+同主题链+同步补齐，前置/下一步）。
  全部 438 条内容按八步重新归属（学科分类退为标签），id 与收藏/清单/已掌握不变；
  导航收敛 6 项（首页/知识体系/工具库/场景方案/百科排错/我的），删除迁移覆盖页、主题包、
  条数宣传与 12 域主结构（覆盖核对只留后台数据，不进用户界面）；首页八步主线+四意图+
  新手必备清单+热门场景，知识体系左八步/中分层主题/右本步工具场景，主题详情宽版双栏，
  我的改为八步进度。
- 2026-12-20 主体纠正样板（client/src/guide.ts）：按
  workspace/your_files/AI编程全栈学习指南-主体完善架构.md，先做蓝图与阶段页样板，
  不全面重构其他页。主体恢复为《AI编程全栈学习指南》：首页=学习蓝图（定位/全景图/
  阶段0-9路线/必备清单/继续学习/扩展篇入口），导航=学习蓝图/阶段学习/AI方法论/
  工具生态/产品与一人公司/百科排错/我的进度，工具/场景/百科降为扩展篇 A/B/C。
  阶段0（系统要求/环境配置/目录/架构/运行原理）与阶段8（模型选型计费/MCP/Skills/
  多模态/成本）为完整样板页：目标/前置/产出、本阶段工具、小节正文、代码示例、
  常见坑、最小实践、阶段清单、自测、互动练习、下一步；其余阶段先呈现路线与产出，
  待用户判断样板感觉后再展开。删除生命周期八步主线呈现；条目 id 与标记不变。
- 2026-12-20 全面展开（client/src/guide.ts + App.tsx）：用户确认蓝图与阶段 0/8 样板后，
  阶段 1–7、9 全部按样板结构完整展开（目标/前置/产出、本阶段如何用 AI 学、工具、
  小节正文、代码示例、常见坑、最小实践、阶段清单、自测、互动练习、下一步），并按
  主体完善架构表补入 UI/SEO、设计系统、支付权限、BaaS、文档合规、部署成本、
  Agent 治理、规模化决策等内容；每阶段附同知识域延伸条目。扩展篇完整：工具生态
  （分类/对比/选型向导）、产品与一人公司（商业知识+产品形态+场景+模板）、百科排错
  （概念/排错/模板+资源案例）、AI 方法论（方法条目+AI 导师/审查+模拟器+职业选型）。
  全部 438 条均归入阶段或扩展篇，搜索可直达阶段，详情可回链所属阶段，我的进度按
  十阶段汇总并给出下一步阶段。条目 id 与标记不变。
- 2026-12-20 原文厚度恢复（client/src/original-guide-data.ts + original-guide.tsx）：
  用户反馈此前摘要化、原指南知识不全。逐项对照源文件
  workspace/ai-fullstack-guide-review/ai-fullstack-guide/src/data
  （stage0–9、aiCodingData、ecosystemData、careerMatrixData、aiWorkflowChapter）
  与模拟器/导师/审查/蓝图组件，完整恢复：56 小节全文正文（约 5.5 万字）、
  52 代码示例、56 打卡清单、30 测验，逐阶段连续阅读+小节目录锚点+折叠；
  AI 方法论 35 条、生态 5 组、职业矩阵 16 条原文条目全量呈现；
  4 台模拟器、导师四模式、审查 5 段代码、智能图书馆解构、10 阶自测恢复。
  仅修正并标注：kill -9 直杀、python3 -v、内联弱口令/密码、明文密钥命令；
  补强内容保留在各阶段/各篇后半部，不替代原文。条目 id 与标记不变。
- 2026-12-20 阶段 3/8/9 补厚（client/src/stage-deep-data.ts）：按对照审核建议融合重写
  而非后半拼接。阶段 3 改后端契约/数据一致性/失败设计（契约版本错误码、鉴权授权、
  事务、幂等并发、超时重试限流、支付回调、文件上传、后台任务、接口安全、测试验收
  10 节）；阶段 8 按 AI 产品工程重排（要不要 AI、选型成本、结构化输出、工具调用、
  检索记忆/RAG、流式、工作流 Agent、评测、注入权限、限额降级 10 节）；阶段 9 改
  运营成本可靠性（监控告警、备份恢复、灰度回滚、成本账、容量、故障处理、数据迭代，
  K8s/VPC 降选修 8 节）。原文小节逐节织入对应小节，原文代码/清单/测验完整保留；
  新增正文约 1.29 万字、代码 19 例、验收清单与自测扩充。校准时长（3:约3–5周、
  8:约4–7周、9:约2–4周，均按每周 8–12 小时分档说明），删除 450 小时与百万级/
  企业级等绝对化表述；模型价格、支付、云产品等易过期内容逐节标注复核日期
  2026-12-20 以官网为准。条目 id、标记、搜索（新增融合小节直达）保持。
- 2026-12-20 P0 治理重排（client/src/governance.ts）：按全面审核报告实施，不堆条目不换架构。
  1) 四层时效台账：常青 2 年/演进半年/易变月度/产品季度复核样本，按 kind+分类+关键词
  自动分层，卡片与详情显示层级、复核日期、下次复核；易变层给选型方法+官方入口提示
  不写死结论，产品层标日期与样本偏差，过期条目搜索降权并显式提示。
  2) 双口径合并：Git(d2-k8)/MCP(d7-k6)/SEO(d10-k6)/上下文工程(d4-k4)/RAG(d7-k4)
  指定唯一主条目，其余概念/工具/纵深分工互链，搜索主条目加权+同名去重；
  原文旧写法（pip freeze→uv/pyproject、netstat→ss/lsof、虚拟DOM→渲染策略、
  npm prune --production→--omit=dev、git checkout -b→switch -c、LangChain 旧示例）
  保留原文并加时代注脚指向现行做法。
  3) 项目螺旋：蓝图加关口 0 先验证再开发（选题/收款前置入口 d10-k1..k4+过关标准），
  每阶段 AI 任务卡（澄清/SPEC/计划/实现/审查/交付）+最小门禁（Git/测试/安全），
  阶段 7 保留纵深。指南主体阶段 0–9、原文、条目 id 与标记、桌面宽版不变。
- 2026-12-20 P1 补纵深（client/src/p1-deep-data.ts）：按全面审核 P1 织入现有阶段不另起拼接，
  新增纵深小节 23 节，每节完整正文+要点+常见坑+最小实践+验收，标注四层时效层级、
  复核 2026-12-20 与下次复核日期，搜索可直达锚点。阶段 8：Agent 工程化 6 节
  （评测驱动开发、LLM 追踪可观测、沙箱执行、MCP 授权与工具投毒、背景并行智能体治理、
  浏览器 Agent 失败模式）+ AI 数据工程 5 节（嵌入漂移重索引、多模态 RAG、结构化抽取评测、
  微调蒸馏决策、推理成本优化）；阶段 2/3：渲染策略、Core Web Vitals、国际化/实时协作/离线、
  Passkeys/OAuth、订阅计费全生命周期；阶段 7/9：供应链 SBOM 与镜像扫描、无障碍门禁、
  个人信息保护与数据驻留、AI 生成内容标识；扩展篇 B：定价实验、增长漏斗、B2B 基础。
  易变层（浏览器 Agent、推理成本、订阅平台规则、AI 标识法规）只给方法与核对提示不写死结论，
  产品层标注样本偏差。指南主体、原文、条目 id 与标记、四层台账、任务卡保持不变。
- 2026-12-20 P2 学习产品化（learning-data.ts / learning.tsx / server content JSON）：
  清单与测验持久化到服务端（learning_checks / quiz_attempts / learner_profile 三表），
  记录首次作答、尝试次数、错题次数、连对与间隔复习到期（答错+1天、答对 3/7/16/35 天），
  我的进度汇总清单打卡+测验+条目掌握+复习队列/错题本；原文 30 测验选项重做
  （等长、答案 A7/B8/C8/D7、干扰项为真实易错点），互动练习扩四选项共 72 题，
  答错先提示不揭示、第二次答错揭示解析并关联小节深链接；hash 深链接
  （#/stage/3/orig-sec-3-1、#/item/<id>、#/search?q=）+动态标题+搜索后退保留；
  入学诊断五题分流零基础/会一点/产品型/工程型并保存路径；代码分包：原文/融合/纵深
  大内容移至 server/src/content/*.json 经 getContent 按需拉取缓存，首屏 JS
  1.26MB→891KB（-29%）。指南主体、原文、条目 id 与标记、台账、任务卡、纵深不变。
- 2026-12-20 P3 收口校准（不新增知识，只修口径与闭环）：
  1) 进度分母按实际渲染清单：关口 4 + 十阶段实际渲染清单/自测 158 = 162，
     融合阶段 3/8/9 不渲染的样本清单（27 条）不再计入分母，可打满 100%；
     分子与测验统计只数已知 id，历史遗留 id 显式说明不计入。
  2) 测验防刷：服务端持有答案键（server/src/content/quiz-answers.json，由题库生成，
     72 题），对错服务端判定、忽略客户端 correct；同会话重答、提示后再答、
     未到期作答一律练习模式（只记尝试次数，不刷连对/错题/到期），
     服务端对未到期 graded 请求自动降级，一个到期周期只记一次正式作答。
  3) 关口 0 四条标准持久化打卡（gate-check-1..4，stageNo=-1），蓝图与我的进度
     显示进度与已过关状态；继续学习综合到期复习、关口、入学诊断起始阶段与
     阶段清单进度推荐下一步。
  4) 搜索：开始搜索记住来源页，清空精确回原阶段/锚点；分词（空格/标点切分+
     中文二字组）与同义词双向扩展，条目与跨层（原文/融合/纵深/资料库）共用；
     跨层结果分层标注与汇总，同名条目合并标注「N 条合 1」主条目优先。
  5) 加载失败：原文/融合/纵深内容包、懒加载分包、跨层搜索索引失败均显式
     报错并提供重试按钮（重新拉取，不必刷新整页），不再无限等待或白屏。
  6) 详情弹窗：焦点陷阱（初始聚焦、Tab 循环、关闭恢复焦点、背景滚动锁定）；
     无所属阶段的条目显示真实扩展篇/贯穿层入口，不再冒充阶段 0。
  7) 时长口径统一：全阶段按每周 8–12 小时估算（蓝图卡、阶段头、融合阶段、
     原文导读注脚一致），以清单验收为准；阶段 3/8/9 用校准范围，其余阶段
     范围同步校准（4:约3–5周、5:约3–4周、6:约2–4周）。
  8) 易变层官方来源：条目详情与易变纵深节附官方链接、来源名与核对日期
     2026-12-20；匹配不到具体厂商时标注「同类官方核对入口」不冒充。
     官方链接于 2026-12-20 逐条经搜索/打开官方页核对（verbatim）：
     https://platform.openai.com/pricing 、
     https://api-docs.deepseek.com/quick_start/pricing/ 、
     https://claude.com/pricing 、https://cursor.com/pricing 、
     https://github.com/features/copilot/plans 、https://supabase.com/pricing 、
     https://vercel.com/pricing 、https://stripe.com/payments/pricing 、
     https://pay.weixin.qq.com 、
     https://developers.cloudflare.com/workers/platform/pricing/ 、
     https://dify.ai/pricing 、https://figma.com/pricing 、
     https://modelcontextprotocol.io 、https://sentry.io/pricing/ 、
     https://www.docker.com/pricing/?view=machine 、
     https://support.google.com/webmasters/answer/34592 。
     未核实厂商（TRAE/扣子 Coze/Gemini/通义/n8n 等）不猜链接，走同类入口标注。
  指南主体、原文、条目 id、标记、深链接、桌面宽版保持不变。
- 2026-12-20 按研究清单更新（client/src/update2026-data.ts）：来源为近一年 AI 编程变化
  深度研究（2025-12-20 至 2026-12-20），研究日期 2026-12-20。P0 更名停更纠错
  （Cursor→Grok Build、Windsurf→Devin Desktop、通义灵码→Qoder CN、CodeBuddy→
  WorkBuddy Code、Gemini CLI 个人档→Antigravity，旧名别名检索；Roo Code/Continue/
  Lemon Squeezy/Firebase Studio/Gemini 个人档下线新项目推荐、保留已停更条目）、
  四件套 AGENTS.md/Skills/Spec/MCP 2026-07-28 无状态版、安全评测成本前置
  （权限沙箱/OWASP Agentic/私有评测集/credits 计量止损）、价格带日期快照；
  P1 三路径选型（国内直连/国际主流/开源 BYOK）、国内外双栈部署收款合规
  （备案登记/内容标识/ICP/MoR）、上下文工程与 Agentic RAG 重写；
  降选修 Aider/纯补全/朴素 RAG/LangChain 0.3/榜单选型/vibe coding。
  新增 48 条（全站 438→486），既有条目以覆盖层修正标题/等级/价格，原 id 与
  收藏/清单/已掌握/进度/深链接不变，指南主体与原文保留（旧名加时代注脚）。
  未核实标注：国外工具大陆连通性未实测不承诺直连；国内部分价格二手汇总源间
  有出入；扣子 Coze 更名单一二手源保留原名；模型性能未独立实测；合规非法律意见。
  官方/一手来源（verbatim）：
  https://cursor.com/ （verified live 2026-12-20，Grok Build 更名）、
  https://www.codebuddy.cn/home/ （verified live 2026-12-20，WorkBuddy Code 更名）、
  https://blog.modelcontextprotocol.io/posts/2026-07-28/ 、
  https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation?hs_amp=true 、
  https://www.linuxfoundation.org/press/agentic-ai-foundation-announces-four-new-projects-agent-skills-open-responses-openenv-and-opensandbox 、
  https://docs.lemonsqueezy.com/migration 、
  https://genai.owasp.org/top-10-for-agentic-applications-2026/ 、
  https://stackoverflow.co/company/press/archive/stack-overflow-annual-developer-survey-ai-trust-conditional 、
  https://github.com/github/spec-kit?utm_source=skillcache&utm_medium=referral&utm_campaign=directory-listing 。
  二手 dated 对比/转述（价格与结论已标注核对日期，付款前以官网为准）：
  https://www.scaler.com/topics/cursor-ai-vs-claude-code-vs-codex/ 、
  https://startcrate.app/guides/ai-coding-tools-compared 、
  https://orkio.si/blog/devin-desktop-windsurf 、
  https://resources.rework.com/tools/ai-coding/best-cli-coding-agents-2026 、
  https://treq.dev/compare/best-coding-agent-clis/ 、
  https://agent.nieanshow.cn/agent-ecosystem/06-ai-coding-tools/05-environment-setup 、
  https://luoluo.help/docs/ai-tools/domestic-agents-comparison 、
  https://promptworkhq.com/blog/ai-app-builders-lovable-bolt-v0-replit-2026/ 、
  https://www.aitools-directory.com/blog/bolt-new-vs-lovable-vs-replit-non-coders/ 、
  https://versusmodels.com/en/ai-releases-2026-timeline/ 、
  https://shaguo.ai/share/c4826986b2c84815a327a0a7fe320c54 、
  https://api.exnovex.com/learn/article/chinas-top-ai-models-in-2026-deepseek-qwen-kimi-doubao-and-the-new-ai-race/1 、
  https://costbrake.com/guides/firebase-alternatives 、
  https://unicoconnect.com/blogs/backend-as-a-service-providers-compared 、
  https://www.prometheusconsulting.ai/blog/vercel-vs-netlify-vs-cloudflare-pages-ai-apps 、
  https://www.21cloudbox.com/china-cdn-providers-compared.html 、
  https://aigrowhub.com/articles/indie-ai-payments-stripe-paddle-creem-waffo-december-2026 、
  https://blog.jxihub.cn/archives/indie-payments 、
  https://www.taskade.com/blog/claude-skills-explained 、
  https://codemyspec.com/blog/github-spec-kit-guide 、
  https://www.llms.blog/posts/context-engineering-how-curating-the-window-became-the-real-ai-job 、
  https://courses-ai.com/blog/what-is-context-engineering-ai-agents 、
  https://orkio.si/blog/ai-coding-benchmarks 、
  https://narrativegoldmine.com/notes/pages/SWE-bench 、
  https://handbook.specthackular.com/ai_engineer/ai_security_safety_ethics/owasp_top_10/ 、
  https://ai.blocksize.hr/blog/en/ai-generated-code-security-quality-2026 、
  https://stacksmesh.com/resources/vibe-coding-statistics-2026 、
  https://verboo.ai/en/blog/cline-vs-roo-code 、
  https://codetycoon.dev/blog/continue-dev-review 、
  https://www.xerj.org/compare/gemini-cli-alternatives-2026 、
  https://kanopylabs.com/blog/langchain-vs-langgraph-which-one-to-build-your-agent-on 、
  https://www.ozercemkelahmet.com/articles/langchain-0-3-langgraph-0-4-end-of-maintenance-migration 、
  https://distributedaiagents.com/protocols 、
  https://aliteq.com/harness-engineering-explained 、
  https://forevermj.github.io/en/posts/rag-and-agents-2026/ 、
  https://developer.cloud.tencent.cn/article/2798440 、
  https://www.devjpt.com/en/blog/github-copilot-2026-year-in-review/ 、
  https://reveneau.com/guides/autonomous-coding-agents-compared/github-copilot-cloud-agent 。
- 2026-12-20 删除停更与非主流工具（用户要求）：删除「已停更 / 下线新项目推荐」
  区块、卡片徽标、工具库显示开关与搜索降权逻辑，不保留查迁移；删除条目
  Roo Code、Continue、Lemon Squeezy、Firebase Studio、Gemini CLI（tool-12）、
  扣子 Coze（tool-1）、秒哒（tool-2）、工作流自动化 n8n/扣子工作流/Zapier/Make
  （tool-34）、Dify/FastGPT（tool-36），共 9 条。相关引用、推荐位（选型向导、
  阶段工具、新手路径）、搜索同义词、时代注脚与官方链接一并清理，搜索不再命中；
  推荐位改主流替代（TRAE/Lovable、自研 Agentic RAG、脚本+定时任务+MCP）。
  工具 id 改为显式写死，删条目不影响其余条目 id、收藏/清单/已掌握与进度。
- 2026-12-20 服务器工具与运维补厚（client/src/server-ops-data.ts）：用户反馈服务器工具
  与运维知识偏少。新增 38 条（知识 17、工具 10、模板 3、排错 5、概念 3），织入
  阶段 6（服务器选型云厂商/轻量/VPS/配置带宽地域备案、Linux 日常、SSH 密钥跳板隧道、
  用户 sudo/安全组/ufw/firewalld/fail2ban、Nginx/Caddy 反代 HTTPS 证书、Docker Compose
  生产、systemd 守护、端口网络 DNS）与阶段 9（journalctl/logrotate 日志、uptime/资源/
  错误/到期监控告警、备份恢复演练、CPU 内存磁盘 IO 排查、数据库运维、更新补丁、
  cron 巡检、服务器成本账、故障 Runbook），每节正文+安全命令+坑+最小实践+验收，
  安全标注（先备份留后路、数据库/面板不公网、命令只读排查优先）。
  工具生态新增「服务器与运维」分类：云控制台与安全组、宝塔/1Panel 类面板（风险提示）、
  Portainer、Uptime Kuma、Grafana/Prometheus（选修）、rclone、rsync/scp/SFTP、
  SSH 客户端、Certbot/ACME、排查工具箱；只收主流，价格复核 2026-12-20 以官网为准。
  模板：新服务器初始化清单、故障 Runbook、运维周检/月检；排错：网站打不开 502/504、
  磁盘满、SSH 锁门、证书过期、OOM；概念：反向代理、安全组、快照 vs 备份。
  搜索同义词补服务器/运维/宝塔/磁盘满/fail2ban 等口语直达；指南主体、条目 id、
  收藏/清单/已掌握、清单测验进度分母不变。
- 2026-12-20 GitHub 热门必补（client/src/harness-data.ts）：来源为近一年 GitHub AI 编程
  热门深度研究（2025-12-20 至 2026-12-20，检索 2026-12-20）。新增 35 条（知识 12、
  工具 8、模板 7、排错 4、概念 4）：Harness 七件套总图（方法/上下文/手脚/刹车/
  审查评测/并行/省钱，方法论页总图卡+必补条目+15 行热门案例表）、Skills/AGENTS
  写作课（触发描述/渐进披露/可验证步骤/失败回退/同伴审查产出）、Skills/MCP 供应链
  安全（安装六查+恶意样本）、Spec 三选一实操（Spec Kit 新项目/OpenSpec 存量/BMAD
  大规划+小修豁免）、并行 Agent 审查流（2–3 Agent、worktree 不隔离端口/DB、实录
  模板）、代码上下文选型（五层+同仓计时自验）、golden tasks 20–50 自建评测
  （promptfoo 进 CI/Langfuse trace）、浏览器验证闭环（三证据）、模型路由成本合规
  （四列路由表）、审查分层 CI（Gitleaks/Semgrep/AI 审查/人工终审）、token 经济
  （压缩 A/B 对比）、热门项目读法与不追清单。织入阶段 1.4/7.3/7.4/7.5/8.5/8.6/8.7/
  8.11/9.4 与工具生态新分类「Harness 与评测」；OpenCode 升常用并补四字段（原 id 不变）。
  热门项目只作案例：仓库链接（报告所载 owner/repo）、star 快照口径（verified live=
  原页核验/index=二手榜单+日期）、状态/许可证/替代者/核查日期四字段，季度复核；
  全站既有条目未逐条补四字段，以模板清单供用户对已装工具登记复核。
  未核实标注：star 有通胀质疑只作热度；rea/Graphify 通胀未审计；部分许可证口径不一
  （serena/Langfuse ee/Open WebUI 品牌条款/karpathy-skills 未声明）商用查原仓；
  供应链抽查 26.1%/5.2% 与 AI 审查 F1 约六成为二手转述；国产 CLI 未核许可可用性
  未推荐；不追新 CLI/堆 Skills-MCP/低代码回主线/多 Agent 表演/公开榜选模型。
  来源（verbatim）：https://github.com/tiennm99/awesome-ai-dev-tools （verified live
  2026-12-20）、https://pongsak.dev/2026/12/18/most-starred-github-repos-ai-developers-2026/ 、
  https://agentscamp.com/guides/comparisons/best-spec-driven-development-tools-2026 、
  https://aiagentmemory.org/articles/mcp-server-statistics/ 、
  https://incube.club/blog/top-github-repos-ai-browser-agents 、
  https://thedailyrepo.com/problems/claude-code-codebase-context/ 、
  https://incube.club/blog/top-github-repos-ai-agent-testing-observability 、
  https://truvocyber.com/blog/mcp-security-agent-skills 、
  https://echelon-advisory.adminace.org/blog/posts/mcp-agent-supply-chain-security-2026 。
  指南主体、原文、条目 id、收藏/清单/已掌握、清单测验进度分母、导航不变。
- 2026-12-20 产品与一人公司深化（client/src/product-flow-data.ts + product-flow.tsx）：
  用户要求全面深化为完整产品设计生产流程、扮演全栈项目工作流。扩展篇 B 重构为
  19 步流水线（5 阶段：发现验证/设计定义/构建交付/收费增长/运营演进）：
  灵感需求发现→访谈验证→竞品定位→价值主张定价→PRD/Spec→信息架构 UX/UI→
  技术选型架构→数据模型 API→原型 MVP→开发拆分 Agent 协作→测试验收→部署上线→
  支付收款→SEO 获客内容→数据分析→迭代路线→客服退款→财务法务合规→规模化/关停。
  每步含一人分饰角色、参考耗时、目标、输入、产出、两段正文、动作清单、工具、
  互链条目与阶段 0–9、可复制模板、4 项打卡、关口验收、常见坑；页面为流程总图
  （五阶段列+逐步打卡状态）+逐步展开（桌面宽版双栏），深链接 #/product/pf-step-<id>，
  搜索可直达步骤。贯穿案例「团长订单助手」为虚构演练，人数/价格/转化均为假设、
  只演示算账与决策，不承诺收入；价格费率合规以官网与专业意见为准。
  新增条目 34（19 步知识 pf-k-* + 概念 6 + 模板 6 + 排错 3），全站 550→584，
  搜索同义词补产品流程/访谈/竞品/北极星/没人付费等。打卡走既有 learning_checks
  （pf-check-*，stageNo=-1）服务端持久化，产品流程进度独立统计（76 项），
  不并入关口+十阶段清单分母，主体/原文/条目 id/收藏清单掌握/测验进度不变；
  我的进度新增产品流程进度卡，蓝图扩展篇入口与关口按钮指向 19 步流程。
- 2026-12-20 P0/P1 治理修复（深查报告落地，不新增知识条目）：
  P0 搜索：空状态计入阶段/产品步命中、索引加载中不误报；开始搜索/点热门词回顶；
  各层报总命中与截断（补强层可展开全部）；产品 19 步正文/模板/打卡/案例全文进索引；
  相关性统一 scoreTextMatch 强命中门槛（同义词弱沾边不进结果，六组验收词实测：
  没人付费 5 条、磁盘满、宝塔、Harness 七件套、Coze 0 条、不存在词 0 条）。
  P0 粘性头瘦身：热门词单行横滚，移动约 120px/桌面约 140px，锚点 scroll-mt 同步下调。
  P0 内容完整性门禁 scripts/check-content.ts（当时仅脚本存在、未真实接入 build/test；2026-12-23 第 4 批 P1-9 已接入 package build、client/build.mjs 平台构建与 CI，行为层回归见 scripts/regression-test.ts）：条目 id 唯一、
  全部引用无断链、checkId（162+76+关口）唯一、测验 72 题与服务端答案键一致、
  原文 56/52/56/30、已删工具标题黑名单；首跑通过（无现存断链）。
  P1 进度口径：继续学习纳入产品流程（已启动优先续步）；我的进度五口径分开标注，
  已掌握分母改全站 584、复习队列不画百分比条；阶段分母标注样本条目。
  P1 详情/锚点：互链面板回顶、关闭直达来源页（搜索/阶段）、scrollToAnchor 支持
  pf-step 与全部 hash 形态；产品关口逐项打卡（pf-gate-* 独立 id，不并入 76 分母，
  打卡+关口全过才标过关）、展开状态本地保留、复制失败有反馈。
  P1 可访问性：accent/coral/dim 加深至对比 ≥4.5:1、深色 coral 底改深字（--on-coral）、
  11px 小字全站升 12px、必备清单标题移动端换行不截断。
  P1 性能：产品流程视图懒加载、搜索全文索引缓存只建一次、三轴死代码删除
  （architecture 只留 displayTitle/relationsOf）；条目正文仍静态进包（搜索/互链需要），
  未做正文按需拉取的大改；构建实测首屏 JS 1.24MB（单文件打包，dynamic import 被内联，懒加载只延迟渲染不减体积），与修复前 1.23MB 基本持平，不宣称降幅——正文按需拉取是下一轮性能专项。recharts 未被引用、不进包，
  依赖保留未删（删依赖需走包管理流程）。
  P1 时效：reviewed 保持真实复核日 2026-12-20，下次复核按条目错峰散布在周期
  55%–100%（易变 95 条散布 2027-01-06~01-19 共 14 个日期，不再同日集中过期）；
  概念类价格/协议主题不再误判常青；我的进度加复核提醒卡；官方链接去 utm/hs_amp 跟踪参数。
  P2 顺带：标记乐观更新防连点、批量加入部分失败明细、打卡加载失败禁用、
  诊断保存失败保留答案、Markdown 链接与英文空格、蓝图 hero 右侧阶段速览、
  既有 typecheck override 报错修复。条目 id/checkId/quizId 与存量进度不变。

- 2026-12-21 一人公司出海经营系统 P0（client/src/biz-ops-data.ts + biz-ops.tsx）：
  来源为用户上传调研《一人公司如何打造独立出海的效率工具箱》
  （workspace/user/files/pasted-text.txt，1553 行），不原样塞入：清除重复条目、
  utm 跟踪参数与 Mermaid CSS 垃圾，官方链接清洗为干净 URL；工具只收主流仍维护者，
  已删工作流工具（n8n/Zapier/Make/Dify 等）不回推荐位，自动化先讲脚本/API/Webhook/
  定时任务/MCP，跨系统编排只作选修并标权限/自托管/维护成本；Lemon Squeezy 不作
  新项目推荐（已关闭新店注册，2027-03-31 停处理）。
  结构：扩展篇 B 升级双主线（不新增一级导航，产品页内五标签：产品生产 19 步｜
  出海经营系统｜工具组合与预算｜全球收款决策树｜90 天计划）。
  1) 模式诊断六模式（SaaS/数字产品/跨境电商/B2B 外贸/AI 自动化服务/综合型）6 题
     交互诊断，结果（模式+工具档位+答案）存新表 ops_profile（迁移 0004，
     getOpsProfile/saveOpsProfile），与入学诊断 learner_profile 完全分开；
     清空进度时一并清空。
  2) 出海经营十系统（市场研究/产品研发/AI 生产力/品牌与网站/海外获客/销售转化/
     支付与交付/客户服务/自动化运营/财务与合规），每系统目标/输入/产出/最小做法/
     关键动作/工具/模板/常见坑/验收/3 项打卡（ops-sys-*），互链阶段 0–9、
     产品 19 步与站内条目。
  3) 三档工具组合（极简启动/专业经营/AI 自动化）按环节列组合与取舍，预算带
     0–50/50–150/150–500/500–1500 美元/月并可勾选加项估算；注明预算规划非报价，
     不含注册/税务顾问/广告/交易费/特殊合规。20 个重点工具逐项标用途/必备程度/
     替代/成本类型/中国主体可用性提醒/数据风险/官方链接/复核 2026-12-21，
     不写死易变价格、不承诺大陆可直接注册收款。
  4) 全球收款决策树：主体/产品/客户国家/B2B-B2C/一次性-订阅/规模六问分流，
     区分网关/MoR/多币种账户/平台代收，四类定位对比表，Webhook 验签/幂等/
     权益开通/退款/续费/取消/拒付/对账验收打卡（ops-pay-*）。
     已核官方来源（2026-12-21，verbatim）：
     https://stripe.com/managed-payments （Managed Payments 为 MoR，
     成功交易另加 3.5% 再加标准处理费，资格受限）、
     https://stripe.com/managed-payments/pricing 、
     https://www.paddle.com/help/sell/tax/how-paddle-handles-vat-on-your-behalf
     （Paddle 为数字产品/SaaS MoR，处理 VAT/GST/销售税等间接税）、
     https://www.airwallex.com/docs/payments/payment-methods （支付方式可用性
     随商户主体注册地变化；大陆企业开户/KYC 不等于全面在线收单资格）。
     合规红线：不虚构地址/借身份；MoR 不消除创始人所得税/记账/合同/经营义务；
     税务法律非专业意见。
  5) 90 天计划四阶段（1–15 基础设施/16–30 产品与交易/31–60 获客/61–90 自动化优化），
     每阶段目标/6 任务打卡（ops90-*，共 24）/交付成果/过关标准，服务端持久化，
     产品页与我的进度独立统计，不污染阶段清单 162、产品流程 76、测验 72 分母；
     目标为可运行商业闭环，不承诺盈利。
  配套：蓝图扩展篇 B 入口改双主线文案；我的进度新增出海经营/90 天进度卡；
  继续学习纳入 90 天下一步；搜索新增出海经营层（系统/档位/决策树/计划全文索引）
  与同义词（出海经营/工具箱/90天/CRM/邮件营销/MoR/Paddle/Airwallex/全球收款/
  独立站/市场研究/客户支持/财务合规），深链接 #/product/ops-*、#/product/ops90-*；
  新增条目 12（全站 584→596，biz-*），原条目 id/收藏/清单/已掌握/进度不变。
  门禁 scripts/check-content.ts 新增出海经营检查（十系统/三档/90 天/checkId 唯一
  且与既有口径不重叠/互链/链接干净/诊断与决策树两条路径）。
  未核实项：各工具对中国大陆主体的具体注册/付款资格未逐一实测注册，只作提醒
  以官网为准；工具价格未写死、只给预算带；跨境税务/数据合规为清单式提示，
  非专业意见。易变层复核 2026-12-21，下次复核 2027-01-21。

- 2026-12-21 P1 经营工作台（client/src/biz-workspace.tsx + server/src/workspace.ts，
  迁移 0005）：从经营知识系统升级为用户自己的项目工作台。入口为产品页新增标签
  「我的工作台」（不新增一级导航），蓝图扩展篇与我的进度各有入口卡，深链接
  #/product/ws-{overview,project,competitors,tools,experiments,crm,weekly,data}，
  搜索新增工作台层与同义词（工作台/我的项目/竞品/工具栈/获客实验/CRM/周复盘）。
  数据模型（服务端 biz_* 六表，与学习数据分表）：biz_projects（多项目、六模式、
  工具档位、定位/客户/市场/形态/阶段/定价/网站/收款方案/本月目标/预算上限/归档，
  新建可带入 P0 模式诊断的模式与档位）、biz_competitors、biz_tools（月/年/一次性/
  免费周期，年付折月、一次性单列、多币种分开汇总不换算、预算带对比与超支提醒、
  30 天续费清单、按档位一键带入 P0 工具组合且成本记 0 待用户按账单填写）、
  biz_experiments（CTR/CPC/转化/CAC/ROAS 自动算，分母 0 显示 —）、biz_contacts
  （轻量 CRM、到期/逾期高亮与今日待跟进，提示不存敏感信息）、biz_weekly
  （同项目同周唯一、编辑覆盖，环比/付费转化/净收入、近 12 周趋势、最近 4 周表）。
  总览汇总当前项目、工具成本 vs 预算、进行中实验与本月花费/收入、CRM 待跟进、
  最近一周指标、90 天与十系统打卡，并按规则生成下一步建议（逾期跟进优先）。
  隐私边界：只存用户自己填写的经营记录，不预填虚构数据（占位符仅为填写提示）；
  导出格式 biz-workspace/1（JSON 全量 + 分模块 CSV，不含密钥与学习进度），
  导入先校验版本与结构，可导入为新项目或确认后覆盖当前项目；
  clearLearning 只清学习表、绝不删经营数据，经营数据由 clearWorkspace 单独清空
  （二次确认）。学习/产品/出海经营/90 天进度分母与 596 条目不变，正式库空数据起步。
- 2026-12-21 P2 模板与自动化（client/src/biz-templates-data.ts +
  client/src/biz-automation.tsx，迁移 0006）：工作台从记录数据升级为生成行动。
  入口为产品页新增标签「模板与自动化」（不新增一级导航），深链接
  #/product/tpl-{templates,automation,actions,report}，与当前经营项目联动
  （无项目可浏览模板/蓝图，保存/生成引导先建项目），搜索新增模板/邮件模板/
  客服话术/冷邮件/自动化/月度报告/行动清单同义词与直达入口。
  1) 经营模板库 35 个、八类（市场研究 4/产品 4/内容获客 5/邮件 6/销售 4/
     客服 5/财务合规 3/复盘 4），每模板用途/适用六模式/填写说明/变量占位符/
     正文/注意事项，邮件与客服含英文发送版+中文对照，财务合规标注非法律/税务
     意见需专业人士审核；可搜索、按类别/模式筛选、收藏常用（库模板收藏存
     本地、我的模板收藏服务端）、复制、下载 Markdown；变量用当前项目
     名/定位/客户/市场/定价/网站/收款预填可改，实时预览，未填变量高亮；
     保存为「我的模板」进新表 biz_templates（编辑/重命名/删除/收藏/关联项目）。
  2) 自动化：六条工作流蓝图（市场研究/内容生产/获客跟进/销售转化/客户服务/
     经营分析），每条触发/输入/步骤（脚本/API/Webhook/定时/MCP/AI 草稿）/输出/
     人工审批点/失败处理/权限与数据边界/最小与进阶实现/验收；红线醒目
     （付款/退款/法律承诺/敏感数据/对外发送必须人工审批，AI 只出草稿不承诺
     价格功能，已删工作流工具不回推荐位）。成熟度自检 12 项（备份/Webhook
     验签幂等/SPF·DKIM·DMARC/FAQ/CRM 提醒/周报汇总/续费提醒/异常告警/
     权限最小化/密钥管理/Runbook 等）按项目存 biz_automation_checks，
     与学习清单分开不污染分母，分级 L0 手工→L1 模板化→L2 半自动→L3 自动
     运行+异常告警，给当前等级与下一步。行动清单存 biz_actions：从逾期 CRM/
     临近续费/实验待结论/周复盘缺失/自动化未完成/90 天下一项/工具超支/
     竞品不足一键生成（服务端按 sourceKey/标题对未完成去重），含来源/优先级/
     截止日/状态/关联模块跳转，可手动新增/编辑/完成/删除；工作台总览显示
     今日/逾期行动数并置顶建议。
  3) 月度经营报告存 biz_reports（项目+月份唯一，重新生成覆盖快照并保留编辑
     文本）：核心指标汇总当月周复盘、与上月对比、工具成本与预算、获客实验
     汇总（花费/收入/最佳渠道/CAC）、CRM 管线、竞品当月变化、90 天与十系统
     进度、自动化成熟度、本月完成/问题/下月重点可编辑；数据不足明确列缺失项
     与补录入口不造数，空数据项目给引导；近 6 个月收入/净收入/付费趋势；
     复制/下载 Markdown。
  4) 导出格式升级 biz-workspace/2（含模板/行动/报告/自动化打卡，分模块 CSV
     增模板/行动），仍可导入 v1（新字段默认空）；clearWorkspace 与删项目同步
     清理新表，clearLearning 仍不触碰经营数据。学习 596 条目、产品 19 步、
     十系统、诊断、工具组合、收款决策树、90 天与 P1 数据模型/进度口径不变；
     门禁新增 P2 检查（模板覆盖/双语/非法律意见标注/六工作流/成熟度分级/
     搜索入口）；正式库空数据起步。
- 2026-12-21 结构优化（client/src/structure.tsx + client/src/social-data.ts，
  无新迁移）：按知识体系检查结果在 P2 版本上优化，不推翻现有结构，不新增一级
  导航，保留全部条目 id、阶段 0–9、产品 19 步、十系统、工作台/模板/自动化/
  月报数据模型、学习与经营进度、深链接与搜索；原进度分母不变（关口+阶段清单
  162/产品 76/出海经营 60/测验 72，门禁硬校验）。
  1) 总知识地图：蓝图页新增「一人公司能力系统」六大能力域（技术生产力/
     产品创造力/市场经营力/社会与商业通识/个人运营系统/反馈修正系统），
     每域解决什么问题、包含模块可点击跳转、与相邻域输入输出关系、当前进度
     （阶段清单/19 步/十系统/通识打卡/90 天+自动化成熟度/复习错题），
     桌面三列、手机单列，关系用文字箭头流程带。
  2) 分类分工显性化：蓝图「怎么用这套体系」说明阶段=主路径、知识域=地图、
     导航=入口、百科=速查、工作台=实践、模板自动化=标准化，工具三层
     认识（工具生态）→选择（三档组合）→管理（我的工具栈）；阶段/方法/工具/
     百科主页面顶部加一句话定位与上游/下游互链。
  3) 边界说明：产品页八标签各加边界卡（19 步=单个产品项目流程；十系统=
     公司长期经营系统；90 天=十系统时间表；工具组合=选型推荐；收款决策树=
     路径选择；工作台=真实数据记录；模板自动化=标准化与生成行动；社会通识=
     判断层）；市场/获客/支付/客服/财务五重叠主题在 19 步与十系统间加交叉
     引用链接，说明项目层与经营层不同问法。
  4) 社会与商业通识新模块：产品页新标签（深链接 #/product/soc-<主题>），
     八主题（商业模式与单位经济/市场与消费者心理/沟通与谈判/法律与制度常识/
     财务常识/组织与外包/平台与生态规则/个人经营系统）×4 条=32 条新条目
     （soc-*，全站 596→628 条，入搜索/收藏/清单/已掌握），每主题核心概念、
     判断框架、常见误区、应用、行动清单 3 项（soc-check-* 共 24 项打卡，
     服务端保存、独立口径不污染现有分母）、互链十系统/19 步/工作台
     （单位经济↔获客实验 CAC、财务常识↔月报等）；法律/税务标注非专业意见。
  5) 统一「下一步建议」：我的进度与工作台总览共用同一规则引擎，合并学习
     弱项（复习到期/错题集中补学阶段/清单未完/19 步推进）与经营异常（行动
     逾期/CRM 逾期/续费临近/工具超支/实验无结论/CAC 高于售价/周复盘缺失/
     自动化 L0/90 天下一项），按优先级排序、每条写明依据与跳转；无数据给
     起步建议（入学诊断/建项目/阶段 0）；可单条或全部一键转行动清单
     （复用 addBizActions，sourceKey=nextstep-* 服务端去重）。
  6) 搜索直达知识地图、体系分工、下一步建议、19 步与十系统边界及通识
     八主题，同义词新增社会通识/单位经济/消费者心理/谈判/外包/封号/止损等；
     门禁新增结构优化检查（八主题/32 条/24 打卡独立口径/互链无断链/原分母
     不变/法律非专业意见标注）；正式库保持空数据。
- 2026-12-21 内容精简（去过时/少用/冗余，用户明确不再新增内容；登记表
  client/src/data.ts PRUNED_ITEMS，门禁锁定 431 条防回流）：
  审计范围：阶段 0–9 小节/清单/测验、12 知识域、AI 方法论、工具生态全部工具、
  概念百科、场景方案、模板清单、排错手册、产品 19 步、出海十系统、工具组合、
  社会与商业通识、35 经营模板、六自动化工作流。判定标准：是否支撑六大能力域、
  是否会被真实项目用到、是否有替代覆盖；核心路径（阶段主线、19 步、十系统、
  工作台功能、清单测验）不删。
  结果：全站条目 628 → 431（-197，-31%）。分类：知识 328→277、工具 83→52、
  概念 92→29、模板清单 56→23、排错 49→37、场景 20→13；等级：必备 247→211、
  常用 272→193、进阶 62→24、选修 47→3。经营模板 35→32，热门案例表 15→12 行。
  A 过时（2）：Aider（已降选修，开源 BYOK 由 OpenCode 承接）、LangChain 旧版
  迁移（新项目 Agentic RAG 主线承接）。此前已删 Roo Code/Continue/Firebase
  Studio/Gemini CLI/Coze/秒哒/n8n/Zapier/Make/Dify/FastGPT 复查无残留推荐，
  Lemon Squeezy 仅保留「已关闭新店注册、勿作新项目基础设施」的明确警示。
  B 少用（65）：职业/岗位/语言/框架矩阵整组（条目+方法论页区块+搜索索引）、
  编程范式/底层范式/学习进度系统等边角、K8s/Terraform/VPC/语义缓存/虚拟列表/
  依赖注入/事件循环/连接池等冷门概念与知识、浏览器插件/桌面打包/应用商店
  ASO 等弱形态实操、同类工具无差异化展开（Replit/Firebase/Convex/Cline-Kilo/
  Vue-Nuxt/Flutter/Expo/RevenueCat/Ollama/微信开发者工具/Qdrant/全文搜索/
  Ragas/Portainer/Grafana/Orca-T3/Graphify 等工具条目，保留类目主讲与主流
  代表）、微调/Serverless/Vibe Coding/SaaS 等已有主讲的概念速查。
  C 冗余合并（130）：概念百科与知识域同名条目合并（API/Git/MCP/Skills/Spec/
  RAG/SEO/上下文工程等只留知识主讲，百科保留无主讲双胞胎的速查：Token/幂等/
  CORS/Webhook/OAuth/CDN/备案/提示注入/额度/Harness/Golden Tasks 等 29 条）；
  mig 层概念与知识双胞胎合并（切块/pgvector/HNSW/BM25/RRF/RBAC/预签名/
  迁移/Trace/TPM/状态机/任务队列）；产品商业 d10 与 19 步重复展开合并到
  pf-k-*（获客/数据/接单/运营/财务/访谈）；模板清单与经营模板/19 步模板
  重复合并（定价测算/访谈/定价页/复盘/成本账/退款 SOP/周运营等）；
  场景与 19 步/十系统重复合并（获客/危机/团队知识库/报表服务/智能图书馆）；
  排错同题合并（端口/CORS/幻觉/成本暴涨/证书/429/支付审核/命令找不到等）；
  经营模板内部合并 3 个（社媒帖子→发布稿、成交确认→跟进邮件、实验复盘→
  月复盘，独有要点已吸收进保留模板注意事项）。
  承接机制：每条被删条目登记 into 承接条目，互链/阶段样本/19 步/十系统/
  社会通识/新手路径/同名主条目分工等引用自动改指并去重；保留条目 id 全部
  不变，位置型 id（d*-k*/concept-N/tpl-N/tr-N）源数组保留占位防 id 漂移，
  被删条目不渲染、不进搜索，旧收藏/清单标记不再计数（正式库为空，无存量
  影响）。被删工具在保留条目中的推荐式提及（替代工具/对比/同义词）已清理，
  搜索被删词无残留结果；通用技术语境（PostgreSQL/Nginx/Docker/GitHub/
  Redis 等技术本身）保留。
  不变口径：阶段清单+关口 162、产品打卡 76、出海经营 60、社会通识打卡 24、
  测验 72 题与服务端答案键、原文 56/52/56/30、19 步、十系统、三档工具组合、
  收款决策树、90 天、工作台/自动化/月报功能与数据模型、六大能力域与八标签
  结构。互动练习场景（Spec 护栏/Agent ReAct/RAG 隔离/状态机）因测验题以
  条目 id 为键而保留。文案压缩：产品页页眉、方法论页职业区块、热门案例表。

## 定版修正：蓝图页系统图谱（2026-12-21，不新增内容）
- 依据：`~/workspace/proactivity/AI编程全栈学习指南-系统图谱与治理规则.md` 第四节，Bob 已确认实施。
- 主体定版：《AI 编程全栈学习指南》——阶段 0–9 骨架、AI 方法论贯穿、工具生态支撑、
  产品与一人公司只是扩展篇、百科与进度为辅助层。一句话：阶段建能力，方法放大产能，
  工具提供杠杆，扩展篇完成变现，百科保驾，进度修正。
- 蓝图页原「一人公司能力系统」六大能力域总知识地图改为四层系统图谱（知识地图）：
  主体阶段 0–9 为视觉中心（逐阶段清单进度、可跳转），贯穿层/支撑层并列，
  扩展篇内含六大能力域小图，辅助层百科与进度。锚点 `#/blueprint/knowledge-map`
  与搜索词（知识地图等）不变，旧深链接兼容。
- 「怎么用这套体系」首句明确：阶段是主路径，其余皆为贯穿、支撑、扩展或速查。
- 下一步建议排序：学习弱项（复习到期/错题集中/阶段未完成/入学诊断）默认优先于
  经营异常；经营已逾期（逾期行动/CRM）例外置顶并在依据中写明。
- 不变口径：431 条、清单 162/产品 76/出海 60/测验 72 分母、导航与八标签、
  正式库数据。check-content 与 typecheck 通过。

## 全栈总页（2026-12-23，新增一级导航）
- 依据：用户要求以一个完整项目深度展示前端/后端/数据库/部署运维主线，
  并提供结构图（完整互联网产品 → 五问 → AIvibecoding 知识体系 → 五大模块：
  阶段 0–9、AI 方法论、工具生态、产品与一人公司、百科与实践）。
  三句话定位：AIvibecoding 是知识来源和知识体系；一个完整互联网产品是知识的
  应用载体；全栈总页是把知识体系组织成完整产品开发过程的可视化表达。
- 示例产品为虚构演练「智答云 · AI 知识库客服 SaaS」（结构真实、数字不冒充
  真实经营数据），贯穿五问章节：一从哪里来（需求/访谈/竞品/验证/定价）、
  二由什么构成（七层架构图 29 节点、双请求链路、11 表数据模型）、
  三如何开发（开发主线 + 四件套/上下文/审查/门禁）、四如何上线
  （部署拓扑、三环境、发布回滚）、五持续经营（收费/获客/客服/迭代/成本）；
  页尾知识映射矩阵（14 知识域 × 6 产品环节）与 8 条掌握度自检
  （fs-check-* 打卡服务端保存，独立口径不进阶段分母）。
- 实现：新增 client/src/fullstack-data.ts + fullstack.tsx（懒加载分包），
  App.tsx 只接入导航（蓝图后，移动短名「全栈」底栏 8 项）、hash 路由
  #/fullstack 及章节锚点、搜索入口与蓝图页首按钮。不改服务端、不加表、
  不动现有条目与计数（431/162/76/60/72 不变）；互链全部指向现有 hash
  （阶段/方法/工具/产品 19 步锚点/经营/工作台/通识/进度）并逐个核对。
- 验证：check-content、typecheck（client/server/scripts）、回归 24 项通过；
  构建审计与探针实测见当次构建报告。GitHub 同步由主对话后续处理。
