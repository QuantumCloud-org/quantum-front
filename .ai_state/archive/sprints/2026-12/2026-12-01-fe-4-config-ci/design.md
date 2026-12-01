---
sprint: "2026-12-01-fe-4-config-ci"
path: "Refactor"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-4-config-ci"
base_commit: "c3c536c"
review_ignore: []
---

# Design — env 标准化 + 包名 + 演示页标注 + 遗留清理 + fe-2 review 债务

## 背景
vite.config.ts:9-41 手写解析 `.env.dev` / `.env.produce` 再 define 注入，重复 Vite 内建 env 机制；import.meta.env 散读于 10 个文件；package.json 名仍为 shadcn-admin；演示页（sign-up/otp/forgot-password 假流程、dashboard 随机数）未标注；issue D-001 skipSession 只有测试使用；mock fixture 指向已回滚的 system/asset/index。CI 不做（D7 作废）。

## 方案
- `git mv .env.dev .env.development`、`git mv .env.produce .env.production`（不读取、不修改内容）；删除 loadCustomEnv 与 define 注入，改用 Vite 内建按 mode 加载（需要在 config 内读取 env 时用 `loadEnv`）。
- `src/config/env.ts` 作为 import.meta.env 唯一读取点，导出类型化常量；其他文件改从此处 import。例外：`VITE_FEATURE_MOCK` 的直接比较保留在使用处，否则生产构建无法消除 mock 代码（在 env.ts 注释说明）。vite-env.d.ts 声明 ImportMetaEnv。
- package.json name → quantum-front。
- 演示页：路由与目录保留，页面内用统一的 `DemoBadge`（components/ 下极小组件）标注「示例」；dashboard 随机数据同样标注。不加说明段落。
- skipSession：非测试无调用方 → 删除选项，测试改用其他方式构造。
- mock fixture：改指向现存页面或删除该条 fixture，同步测试。
- fe-2 P3：oper-log/login-log/file 的 updateSearch 传 `viewTransition: false`；eslint 边界对分组根目录文件（monitor/log-clean.ts 等）同样生效，并允许同组子 feature 经别名引用组根共享文件；axios 限制补 `axios/*` patterns；session-fixtures.ts:18 失效注释引用修正。
- 备选：保留自定义文件名，仅改 loadEnv 读取。否决：仍是非标准约定，新成员与工具链（vite --mode）都要额外记忆。

## 验收标准
- AC1: vite.config.ts 无 loadCustomEnv / 手写 define；`.env.development`、`.env.production` 存在且旧名不存在；import.meta.env 仅在 src/config/env.ts 与 VITE_FEATURE_MOCK 使用处出现。验证: athena run --covers AC1 -- bun test src/config/env.test.ts
- AC2: 生产构建成功且 mock 代码被消除（产物不含 mock fixture 标识）。验证: athena run --covers AC2 -- npm run build
- AC3: skipSession 移除，mock fixture 不再引用 system/asset。验证: athena run --covers AC3 -- bun test src/lib/http.test.ts src/app/mock/session-fixtures.test.ts
- AC4: 演示页与 dashboard 显示示例标注；package.json name=quantum-front。验证: athena run --covers AC4,AC5 -- bun test src/config/env.test.ts src/lint/boundaries.test.ts
- AC5: fe-2 P3 四项修复（边界规则新用例、axios/* 拦截）。验证: 同 AC4
- AC6: typecheck。验证: athena run --covers AC6 -- npx tsc -b --noEmit

## 允许写集
vite.config.ts、.env.development、.env.production（仅 git mv）、src/**、package.json、eslint.config.js

## 不做
CI；依赖升级（fe-5）；性能（fe-7）。
