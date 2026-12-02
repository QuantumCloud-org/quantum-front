---
sprint: "2026-12-02-fe-13-page-layout"
path: "Refactor"
created: "2026-12-02"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-13-page-layout"
base_commit: "cd1127f"
review_ignore: []
---

# Design — 全局页面布局规范（用户 2026-12-02 截图：菜单/字典页高度、分页位置、页头不一致）

## 背景
13 个 feature 页用 `components/layout/main.tsx` 的 `Main`（fixed/auto 两种），各页自行拼页头、卡片、表格与分页：菜单页面板撑到底，字典页按内容高度；分页紧跟表格而非卡片底部；字典页页头有说明文字、字典项面板头有「分组编码…创建时间…」次行，菜单页没有。违反 ui.md U4/U5 与「同一语义一种实现」。

## 规范（唯一标准）
| 页面类型 | 高度 | 滚动 |
|---|---|---|
| 列表页、主从分栏页（user/role/menu/dept/dict/file/oper-log/login-log/online/cache/server） | 占满视口剩余高度，底部内缩 = 顶部内缩（Main 的 py 同值） | 只在面板/表格体内滚动，页面本身不滚 |
| 内容页（settings、dashboard、错误页） | 按内容 | 页面滚动 |
- 页头 `PageHeader`：标题 + 右侧操作，**无说明文字**。
- 面板 `Panel`（Card）：头 = 标题 + 右侧操作（可选紧凑元信息作为标题旁 muted 内联文字，不另起行）；体 `flex-1 min-h-0 overflow-auto`；可选 `footer`。
- 表格卡片 `TableCard`：筛选区 + 表格体（滚动）+ **分页固定在卡片底部**（footer），行少时留白在表格与分页之间。
- 间距/圆角/边框/表头样式统一来自这些组件，feature 内不再写卡片外观类。

## 方案
- 扩展 `components/layout/main.tsx`（fixed 模式即「视口高度」）并新增 `components/layout/page-header.tsx`、`components/panel.tsx`、`components/data-table/table-card.tsx`（复用现有 DataTablePagination），不新建平行 Main。
- 逐页迁移上表所有页面；删除各页自写的外层卡片/高度/分页包裹与说明文字。
- 守卫测试：features 下不出现 `CardDescription`/页头说明段（PageHeader 不接受 description prop）；列表页使用 TableCard（扫描 DataTablePagination 只能在 TableCard 内使用）。
- 备选：只改 CSS 让各页凑齐。否决：不能防回归，仍是多实现。

## 验收标准
- AC1: 列表/分栏页使用 Main fixed + Panel/TableCard，页面不出现整页滚动条，底部内缩与顶部一致。验证: athena run --covers AC1,AC2,AC3,AC4 -- bun test src/components/layout src/components/panel.test.tsx src/components/data-table src/features/page-layout.test.ts
- AC2: 所有分页位于 TableCard 底部 footer。验证: 同 AC1
- AC3: 页头/面板头无说明文字（字典页说明、字典项次行移除或改内联）。验证: 同 AC1
- AC4: 骨架组件单点 + 守卫测试。验证: 同 AC1
- AC5: typecheck。验证: athena run --covers AC5 -- npx tsc -b --noEmit
- AC6: 运行时：mock 模式（VITE_FEATURE_MOCK=true）dev server 下 Playwright 逐页 1440×900 截图，核对高度/底部内缩/分页位置（主 agent）。

## 允许写集
src/components/**、src/app/layout/**、src/features/**、src/styles/**

## 不做
视觉主题改版；表格列内容调整。
