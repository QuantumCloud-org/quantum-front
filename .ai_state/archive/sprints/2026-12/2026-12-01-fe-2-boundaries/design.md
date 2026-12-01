---
sprint: "2026-12-01-fe-2-boundaries"
path: "Refactor"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-2-boundaries"
base_commit: "47a8c5e"
review_ignore: []
---

# Design — 分层边界 lint + 修分层反转 / 跨 feature 引用 + fe-1/fe-8 review 债务

## 背景
eslint 无边界规则；lib/mock 依赖 app/navigation，components 依赖 app/*，app/navigation/registry 依赖 components/layout/types（类型环）；role/user 直接 import dept 的 api。另承接 fe-1（3×P3）、fe-8（2×P2、3×P3）review 发现。

## 方案
- 边界（eslint `no-restricted-imports` 按目录 override，不引新插件）：
  - `src/features/<a>/**` 不得 import `@/features/<b>/**`（b≠a）
  - `src/lib/**`、`src/components/**`、`src/hooks/**` 不得 import `@/app/**`、`@/features/**`
  - `src/features/**` 不得 import `axios`（类型从 lib 导出）
- 修违例：mock fixtures 移到 `src/app/mock/`；nav 类型移 `src/app/navigation/types.ts`；依赖 app 的 components（sign-out-dialog、command-menu、profile-dropdown、layout/header-breadcrumb、layout/app-sidebar）移入 `src/app/` 或改为 props 注入，取改动小者；`deptTreeSelectQueryOptions` 提升到 `src/app/queries/` 或 `src/lib/queries/`；features 的 `AxiosError` 改用 lib 导出的类型/守卫。
- 备选：eslint-plugin-boundaries。否决：新依赖 + 配置面大，现有规则足够表达三条边界。
- 债务：
  - fe-8 P2 sidebar：SidebarMenuButton 只对 scale 用 ease-spring，width/height/padding 用 ease-out。
  - fe-8 P2 view transition：表格 URL 状态（use-table-url-state 的 navigate）传 `viewTransition: false`；仅 pathname 变化时过渡。
  - fe-8 P3：Switch thumb 加 `motion-reduce:scale-none`；bulk-actions.tsx:150 改用 token 并受 reduced-motion 约束；`--default-transition-*` 覆盖写入 design 记录（已接受）。
  - fe-1 P3：getApiErrorMessage 校验 message 为非空 string；补 Blob 错误体用例。

## 验收标准
- AC1: 三条边界规则生效，`npx eslint .` 0 error。验证: athena run --covers AC1 -- npx eslint .
- AC2: 违例全部修复，且有守卫测试证明规则会拦截（构造违例样例走 ESLint API）。验证: athena run --covers AC2 -- bun test src/lint/boundaries.test.ts
- AC3: sidebar 过渡与表格导航不触发 view transition。验证: athena run --covers AC3,AC4 -- bun test src/components/ui/motion-classes.test.ts src/hooks/use-table-url-state.test.ts
- AC4: Switch thumb reduced-motion、bulk-actions 改 token。验证: 同 AC3
- AC5: getApiErrorMessage 非 string message 回退、Blob 用例。验证: athena run --covers AC5 -- bun test src/lib/api-error.test.ts
- AC6: typecheck。验证: athena run --covers AC6 -- npx tsc -b --noEmit

## 允许写集
eslint.config.js、src/**

## 不做
表格/对话框统一（fe-3）；env/CI（fe-4）。
