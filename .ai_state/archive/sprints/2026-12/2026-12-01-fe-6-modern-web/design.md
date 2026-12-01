---
sprint: "2026-12-01-fe-6-modern-web"
path: "Refactor"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-6-modern-web"
base_commit: "4b3ced3"
review_ignore: []
---

# Design — Modern Web Guidance 现代写法 + fe-4 review 债务

## 背景
`modern-web-guidance legacy-scan src` 报 3 处（monitor/cache/index.tsx:83 `[...stats]`、monitor/server/index.tsx:124 `[...x].sort`、lib/http-test-fixtures.ts:31 外泄 resolve 的 new Promise）。扫描另见：4 处 `toLocaleString` 各自新建格式化器（profile-view-model.ts:33、roles-columns.tsx:27、users-columns.tsx:27、dict/model.ts:147）；header.tsx:21 scroll 监听每帧 setState；`useEffect` 调 `form.reset` 同步外部数据（dict-type-dialog.tsx:69、users-reset-password-dialog.tsx:84、menu/index.tsx:132,140、dept/index.tsx:123,131、dict-data-dialog）；otp-form.tsx:39 `form.watch` + eslint-disable。fe-4 review：边界规则可被相对路径绕过；session-fixtures 注释权限描述不实；AC2 缺产物断言。

## 方案
- legacy-scan 命中：`toSorted()` / 去掉无意义拷贝；`Promise.withResolvers()`。
- `src/lib/format.ts`：模块级缓存 `Intl.DateTimeFormat`（zh-CN），导出 `formatDateTime`；4 处迁移。
- header：页顶哨兵 + IntersectionObserver，只切换一个布尔。
- 表单：用 RHF `values` + `resetOptions: { keepDirtyValues: true }` 或 `key` 重挂载替代 effect reset；保持 R6 已修的"保留草稿"行为（先写锁定该行为的测试）。`watch` → `useWatch`，删 eslint-disable。
- fe-4 债务：eslint 增加相对路径越界拦截（`no-restricted-imports` patterns 匹配跨出本 feature 的 `../` 组合，或 `import/no-relative-packages` 不引新插件则用 patterns）；system/versioned-edits.test.ts 改别名或豁免测试文件；session-fixtures 注释改为如实描述；新增产物断言测试（构建产物不含 fixture 标识，测试内用 vite build API 构建到临时目录）。
- 备选：引入 date-fns 统一日期。否决：Intl 已足够，新增依赖违背 P1。

## 验收标准
- AC1: `npx modern-web-guidance legacy-scan src` 0 finding。验证: athena run --covers AC1 -- bun test src/lint/legacy-scan.test.ts
- AC2: lib/format.ts 单一格式化入口，4 处迁移，`toLocaleString(` 在 src（非测试）0 处。验证: athena run --covers AC2 -- bun test src/lib/format.test.ts
- AC3: header 无 scroll 监听。验证: athena run --covers AC3,AC4 -- bun test src/app/layout src/features/system
- AC4: 无 effect 同步 form.reset；草稿保留行为有测试锁定；otp 用 useWatch 且无 eslint-disable。验证: 同 AC3
- AC5: 相对路径越界被拦（boundaries.test 新用例）；产物断言测试通过。验证: athena run --covers AC5 -- bun test src/lint/boundaries.test.ts src/config/build-output.test.ts
- AC6: typecheck。验证: athena run --covers AC6 -- npx tsc -b --noEmit

## 允许写集
src/**、eslint.config.js

## 不做
性能 / React Compiler（fe-7）；表格统一（fe-3）。
