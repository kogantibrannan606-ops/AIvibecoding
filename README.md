# AI编程知识与工具应用 — 源码包

系统化的 AI 编程知识与工具网站：以《AI编程全栈学习指南》为主体骨架（学习蓝图、阶段 0–9、AI 方法论、工具生态、产品与一人公司、百科排错、我的进度），服务小白从 0 出产品、走向一人公司。

- 打包日期：2026-12-20
- 原运行环境：Muse 平台的 TypeScript Web Artifact（Space），slug `aibian-cheng-zhi-shi-yu-gong-ju-ying-yong`
- 本包只含源码与配置，**不含** `node_modules`、构建产物、数据库与用户进度数据、`.env`/密钥、审计截图。项目本身不依赖任何 API 密钥即可运行内容与进度功能。

## 目录结构

```
client/
  index.html          入口页
  build.mjs           客户端打包脚本（调用平台 SDK 的 buildClient）
  tsconfig.json
  src/
    App.tsx           主界面与导航（学习蓝图/阶段/方法论/工具生态/产品流程/百科/进度）
    main.tsx          React 入口
    api.ts            类型化 RPC 客户端（调用服务端 actions）
    theme.css         主题令牌（深浅色）+ Tailwind v4
    *-data.ts 等      内容数据层：指南阶段、工具、Harness、服务器运维、产品流程等
    learning.tsx      学习闭环 UI（清单打卡、测验、错题复习、入学诊断）
    product-flow.tsx  产品与一人公司 5 阶段 19 步流程 UI
    original-guide.tsx 原文指南渲染
server/
  tsconfig.json
  src/
    actions.ts        全部服务端接口（见下）
    schema.ts         Drizzle 表结构
    content/          按需拉取的大内容包（original/deep/p1 JSON）与测验答案键
drizzle/              SQLite 迁移（0001–0003）与 meta/_journal.json
scripts/
  check-content.ts    内容完整性门禁（重复 id、失效引用、题库与答案键一致性等）
package.json / bun.lock / bunfig.toml / tsconfig.base.json
space.json            Muse 平台元数据（名称、入口、运行时）
DATA-PLAN.md          内容来源与设计决策记录
AGENTS.md             Muse 平台内的构建说明（平台外可忽略）
icon.webp             应用图标
```

## 技术栈

- 前端：React 19 + TypeScript + Tailwind CSS v4 + TanStack Query（+ Recharts）
- 服务端：类型化 actions（Zod 校验）+ Drizzle ORM + SQLite
- 包管理/运行时：Bun 1.3.10（`packageManager` 字段）

## 服务端接口（server/src/actions.ts）

| Action | 用途 |
|---|---|
| `getMarks` / `setMark` / `clearMarks` | 收藏、已掌握、学习清单标记 |
| `getContent` | 按需拉取大内容包（original / deep / p1），避免首屏过重 |
| `getLearning` | 读取清单打卡、测验记录、入学诊断画像 |
| `setCheck` | 持久化一项清单/自测打卡 |
| `answerQuiz` | 服务端判题（答案键只在服务端），含防刷与间隔复习到期计算 |
| `saveProfile` | 保存入学诊断结果 |
| `clearLearning` | 清空全部学习进度 |

数据库表（`drizzle/` 迁移建表，首次运行为空库）：`marks`、`learning_checks`、`quiz_attempts`、`learner_profile`。

## 如何运行

### 方式一：在 Muse 平台内（原环境，零改动）

把本目录放回 Muse 的 `~/workspace/ts-spaces/<slug>/` 结构下，由平台构建发布；`space.json` 即平台元数据。平台负责：注入 `@hatch/space-sdk`、执行 drizzle 迁移建库、托管 `client/dist` 并把 `./actions` 请求路由到 `server/src/actions.ts`。

### 方式二：独立部署（需要替换平台 SDK 层）

本项目有且仅有 4 处依赖 Muse 平台 SDK `@hatch/space-sdk`，其余都是标准 React/TS/Drizzle 代码：

1. `package.json` 中 `"@hatch/space-sdk": "file:/opt/hatch/..."` 是平台本机路径，平台外 `bun install` 会失败——独立部署时删除该依赖，改为自己实现下面 3 个小模块（或 vendoring 一个同名包）。
2. `server/src/actions.ts` 的 `defineAction / z / ActionsModule`：`z` 就是 Zod；`defineAction` 本质是 `{description, request, response, handler}` 配置对象。自己写一个 HTTP 服务（Bun.serve / Express / Hono 均可）：接收 `POST ./actions`，body 为 `{action, args}`，按 action 名分发到 handler，并给 handler 注入 `ctx`——`ctx.db<typeof schema>()` 返回 Drizzle 的 SQLite 实例（指向你的 `app.db`，先用 `drizzle/*.sql` 建表），`ctx.invalidateQueries()` 独立部署时可为空函数。
3. `client/src/api.ts` 的 `createActionClient`：换成一个把方法调用转成 `fetch("./actions", {method:"POST", body: JSON.stringify({action, args})})` 的 Proxy 即可保持调用方不变。
4. `client/src/main.tsx` 的 `spaceQueryClient` 换成 TanStack Query 的 `new QueryClient()`；`App.tsx` 的 `SafeAreaTopScrim` 是移动端安全区遮罩，独立部署可删或用 CSS `env(safe-area-inset-top)` 自行实现。
5. `client/build.mjs` 调用 SDK 的 `buildClient()`（Bun.build + Tailwind 插件）。独立部署可用 Vite，或直接用 Bun.build 打包 `client/src/main.tsx` 并处理 `theme.css` 的 Tailwind v4 编译；`client/index.html` 里 `<script src="./src/main.tsx">` 需改为指向打包产物。

常用命令（平台内或替换 SDK 后）：

```bash
bun install        # 安装依赖（注意上面第 1 点）
bun run check      # 内容完整性门禁（scripts/check-content.ts）
bun run typecheck  # client + server + scripts 类型检查
bun run test       # 行为层回归（scripts/regression-test.ts，临时库不碰真实数据）
bun run build      # check + typecheck 门禁后 build:server + build:client
```

## 内容维护提示

- 绝大多数内容是 `client/src/*-data.ts` 里的结构化数据；大块原文在 `server/src/content/*.json`，经 `getContent` 按需拉取。
- 新增/修改条目后跑 `bun run check`：它校验 id 唯一、引用不断链、客户端题库无答案字段、测验题库与 `server/src/content/quiz-answers.json` 答案键一致等，失败即退出码 1。门禁已接入 `bun run build`、平台构建路径（`client/build.mjs`）与 CI（`.github/workflows/ci.yml`，SDK 用 `ci/space-sdk-stub` 顶替仅供 CI）。
- 改了题库必须同步生成服务端答案键，否则 `answerQuiz` 会报未知测验。
- 内容时效与来源口径见 `DATA-PLAN.md`。
