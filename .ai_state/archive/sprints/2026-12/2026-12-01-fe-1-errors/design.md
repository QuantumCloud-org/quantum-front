---
sprint: "2026-12-01-fe-1-errors"
path: "Refactor"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-1-errors"
base_commit: "50926a1"
review_ignore: []
---

# Design — 错误处理收敛 + 修 data.msg（P0-7）

## 背景
错误信息提取 5 套并存；4 处读 `data.msg`（后端字段 `message`，types/api.ts:4）致后端错误原因不显示；7 处显式 `onError: handleServerError` 覆盖全局 mutation onError（丢 304 分支）；13 个 api.ts 手写 `response.data.data`。

## 方案
- 选：`src/lib/api-error.ts` 导出 `getApiErrorMessage(err, fallback)`（读 `response.data.message`，兼容 blob 错误体已在调用处解析的情形不在此处理）；`handleServerError` 复用它；monitor 三处本地 `getErrorMessage`、routes/_authenticated/route.tsx、log-clean.ts、4 处 `.msg` 全部迁移后删除旧实现。`lib/http.ts` 加 `unwrap<T>(p: Promise<AxiosResponse<ApiResult<T>>>)`，13 个 api.ts 迁移。
- 备选：axios 响应拦截器直接返回 `data.data`。否决：改变 apiClient 返回类型，影响 refresh 流程与 blob 下载，爆炸半径大。

## 验收标准
- AC1: 4 处原 `.msg` 位置显示后端 `message`；`rg "data\??\.msg" src` 0 命中。验证: athena run --covers AC1,AC2 -- bun test src/lib/api-error.test.ts
- AC2: 错误信息提取只剩 `lib/api-error.ts` 一处；monitor 本地 getErrorMessage 删除。验证: 同 AC1（测试含各错误形态用例）
- AC3: 显式 `onError: handleServerError` 0 处，`handle-server-error.ts` 无 204 分支；全局 mutation onError 覆盖。验证: athena run --covers AC3 -- bun test src/app/providers
- AC4: 13 个 api.ts 改用 `unwrap`，`rg "\.data\.data" src --glob '!*.test.ts'` 仅剩 http.ts 内部。验证: athena run --covers AC4 -- bun test src/lib/http.test.ts
- AC5: typecheck + lint 绿。验证: athena run --covers AC5 -- bunx tsc -b --noEmit

## 允许写集
src/lib/**、src/features/**、src/app/**、src/routes/**

## 不做
边界 lint（fe-2）；表格统一（fe-3）；E2E 加密（x-1）。
