---
sprint: "2026-12-02-fe-5-deps-upstream"
path: "Refactor"
created: "2026-12-02"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-5-deps-upstream"
base_commit: "b537fe4"
review_ignore: []
---

# Design — 依赖小版本升级 + ui/ Tailwind 规范类名 + x-2 复审债务

## 背景
`bun outdated`（2026-12-02）：18 个包有 minor/patch 更新（@hookform/resolvers 7.0.10、@tanstack/* 5.108.4/1.170.0、lucide-react 1.85.0、recharts 3.11.3、tailwind-merge 3.7.3、vite 8.4.0、eslint 10.16.0、typescript-eslint 8.74.0、knip 6.50.0 等）。跨主版本：typescript 7（D13 不做，typescript-eslint peer 限制）、@babel/core 8（babel-plugin-react-compiler 1.0 依赖 @babel/types ^7，不升）。上游 shadcn-admin 的 ui/ 已用 Tailwind 4 规范写法（`data-disabled:`、`min-w-32`、`**:[[cmdk-*]]` 等），本仓仍是 `data-[disabled]:`、`min-w-[8rem]` 等等价旧写法。x-2-fe 复审：csp.ts apiOrigin 接受含 `;` 的 origin 与无 scheme 值；netlify header 与生产 API 源一致性无测试。

## 方案
- `bun update` 到各包当前 minor/patch 最新（不跨主版本；TS 7、@babel/core 8 保持）；锁文件更新；逐个看 changelog 中的 breaking/behavior 说明。
- ui/ 类名规范化：只做视觉等价的写法替换（可借助 `@tailwindcss/upgrade` 或 prettier-plugin-tailwindcss 的规范化能力，先查文档），不改视觉；对照上游同名组件。
- apiOrigin：仅允许 http:/https:/wss:，origin 含 `;`、`,`、空白时构建失败（vite config 抛错）；构建测试断言 netlify header 的 connect-src 包含生产 API 源（或生产 API 为相对路径）。
- 备选：一并升 TS 7。否决：D13。

## 验收标准
- AC1: `bun outdated` 仅剩 typescript 7 与 @babel/core 8（跨主版本，已说明）。验证: athena run --covers AC1,AC2 -- bun test src/config/build-output.test.ts src/config/csp.test.ts
- AC2: 生产构建、类型检查、全量测试通过。验证: 同 AC1 + athena run --covers AC2 -- npx tsc -b --noEmit
- AC3: ui/ 无 `data-[disabled]`/`data-[state=…]` 等可规范写法（守卫测试扫描 src/components/ui）。验证: athena run --covers AC3 -- bun test src/components/ui/motion-classes.test.ts
- AC4: apiOrigin 拒绝非法 origin；netlify 一致性断言。验证: athena run --covers AC4 -- bun test src/config/csp.test.ts

## 允许写集
package.json、bun.lock、src/components/ui/**、src/config/**、vite.config.ts、netlify.toml

## 不做
TS 7、@babel/core 8、radix-ui 统一包（D13）。
