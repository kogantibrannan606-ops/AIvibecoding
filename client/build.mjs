// Client bundle for the space.
//
// Bundling is owned by the SDK so every space produces an identical
// production-mode React bundle. See @hatch/space-sdk/build for the
// canonical Bun.build() configuration (entrypoint, outdir, NODE_ENV
// define, asset naming, tailwind plugin).
//
// 第 4 批 P1-9 门禁：平台部署构建走本文件（build:client），故在此串联
// 内容门禁 + 类型检查，任一失败构建即失败。package.json 的 build 已先跑
// 过门禁时会设 SPACE_GATE_DONE=1 跳过重复执行；单独跑 build:client 或
// 平台直接构建时门禁照常生效。

import { buildClient } from "@hatch/space-sdk/build";

if (!process.env.SPACE_GATE_DONE) {
  for (const args of [
    ["scripts/check-content.ts"],
    ["x", "tsc", "--noEmit", "-p", "client/tsconfig.json"],
    ["x", "tsc", "--noEmit", "-p", "server/tsconfig.json"],
    ["x", "tsc", "--noEmit", "-p", "scripts/tsconfig.json"],
  ]) {
    const proc = Bun.spawnSync(["bun", ...args], {
      cwd: new URL("..", import.meta.url).pathname,
      stdout: "inherit",
      stderr: "inherit",
    });
    if (proc.exitCode !== 0) {
      throw new Error(`构建门禁失败：bun ${args.join(" ")}（退出码 ${proc.exitCode}）`);
    }
  }
}

await buildClient();
