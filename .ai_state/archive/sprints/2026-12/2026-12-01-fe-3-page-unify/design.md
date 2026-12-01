---
sprint: "2026-12-01-fe-3-page-unify"
path: "Refactor"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-3-page-unify"
base_commit: "52ed7e0"
review_ignore: []
---

# Design — 页面写法统一：表格 / 对话框 / 选择器 / 权限常量 / 大页拆分

## 背景
扫描 A5/A6/A7/A9/A15：表格 4 种写法（user/role 完整 useTable；oper-log/login-log/file 只为分页建 paginationTable 手写 Table；dict 自写 dict-data-pagination/table；online/cache/server 裸 Table）；users-/roles- provider、dialog-state、dialogs、bulk-actions 成对近似；dept-parent-picker 与 menu-parent-picker 近似；toNullableText/normalizeNullableText 6 份（lib/api-normalize 已有 toNullableString）；menu 868 / dept 713 / dict 616 行巨型 index.tsx；权限判断两种写法、权限字符串散落 10+ 文件。另承接 fe-9 review P2：上传对话框关闭/取消不中止哈希与请求。

## 方案
- 表格：`src/components/data-table/use-server-table.ts`（基于现有 use-table-url-state + react-table v9 server features）作为服务端分页列表的唯一入口；oper-log/login-log/file/dict 迁移；dict 自写分页删除改用 DataTablePagination；online/cache/server 若无分页仅展示，保持裸 Table（非列表页，不强行套）。
- 对话框：`createEntityDialogContext<TRow, TKind>()`（components/）替代 users-/roles- provider + dialog-state 两份；批量操作泛型 `DataTableBulkActions`；`TreeParentPicker`（基于 ui/tree-view）替代 dept/menu 两个 picker。旧副本删除。
- 工具：6 份 nullable 文本函数统一到 lib/api-normalize 的 toNullableString。
- 大页拆分：menu/dept/dict 按 user 目录结构拆为 components/（列表、表单对话框、树面板）+ model/api，index.tsx 只做装配；行为不变。
- 权限：每 feature 一个 `access.ts` 导出权限常量与 `use<Feature>Access()`，页面不再出现权限字面量；user/role 现有 *-management-access.ts 并入此约定。
- 上传取消：uploadWithDedupe 接收 AbortSignal；对话框关闭/取消时 abort → terminate Worker、取消请求、不触发成功回调。
- 备选：引入表格/表单生成框架。否决：抽象过重；现有 ui/data-table 已足够。

## 验收标准
- AC1: 服务端分页列表统一使用 useServerTable；`paginationTable` 与 dict-data-pagination 删除。验证: athena run --covers AC1 -- bun test src/components/data-table/use-server-table.test.ts
- AC2: 对话框上下文、批量操作、上级选择器各只剩一份通用实现，users/roles/dept/menu 迁移。验证: athena run --covers AC2,AC3,AC5 -- bun test src/components src/features/system
- AC3: src 非测试代码无 toNullableText/normalizeNullableText 本地实现。验证: 同 AC2
- AC4: menu/dept/dict index.tsx 各 ≤150 行（基线 868/713/616），拆分后行为不变（现有测试全绿）。验证: athena run --covers AC4 -- bun test src/features/system
- AC5: features 非测试代码无权限字符串字面量出现在 access.ts 之外（守卫测试扫描 `'system:`/`'monitor:`）。验证: 同 AC2
- AC6: 上传对话框关闭时中止哈希 Worker 与请求，不触发 onUploaded。验证: athena run --covers AC6 -- bun test src/features/system/file/upload-flow.test.ts
- AC7: typecheck + lint。验证: athena run --covers AC7 -- npx tsc -b --noEmit

## 允许写集
src/**

## 不做
React Compiler（fe-7）；视觉改动。
