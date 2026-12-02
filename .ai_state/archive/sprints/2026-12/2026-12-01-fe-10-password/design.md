---
sprint: "2026-12-01-fe-10-password"
path: "Feature"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-10-password"
base_commit: "095195b"
review_ignore: []
status: "active"
resume_when: "用户导入新 init.sql 后与 be-13 一起做 AC5 运行时验证"
paused_stage: "impl"
---

# Design — 首次登录强制改密页 + 个人中心改密（D19）

## 背景
后端 be-13 契约：PASSWORD_CHANGE_REQUIRED 业务码 40301 / HTTP 403；白名单 PUT /system/user/profile/password、POST /auth/logout、GET /auth/info、POST /auth/refresh、GET /auth/captcha；改密 body {oldPassword,newPassword}，成功 code 200 且该用户全部会话失效（含当前）需重新登录；错误 HTTP 400（旧密码错 / 新旧相同 / 长度 8–20 / 72 字节上限），409 版本冲突，403 ACCOUNT_LOCKED（多次输错旧密码锁定）；登录响应 data.pwdResetRequired 与 GET /auth/info data.pwdResetRequired。前端改密入口此前已收起（merged-findings S4）。

## 方案
- 路由 `/_authenticated/change-password`（或 settings 下独立页），登录成功若 pwdResetRequired=true 直接跳转；`_authenticated` 路由 beforeLoad 读取会话中的 pwdResetRequired，为真时除改密页外一律重定向到改密页（不可绕过）。
- http 拦截：任意响应 HTTP 403 且业务码 40301 → 写入会话标记并跳改密页（覆盖会话中途被管理员重置的情况）；与 401 刷新流程、普通 403 区分。
- 个人中心：settings/account 增加改密表单（旧密码 / 新密码 / 确认），强度规则与后端一致（8–20 位，≤72 UTF-8 字节，与旧密码不同），zod 校验单点导出供两处表单复用。
- 成功：toast 后清本地会话，跳登录页（后端已失效全部会话）。
- 错误：400/403 ACCOUNT_LOCKED/409 显示后端 message（getApiErrorMessage）。
- UI：不加说明段落；强制改密页只有表单与登出按钮。

## 验收标准
- AC1: pwdResetRequired 为真时访问任意受保护路由均重定向到改密页；40301 响应触发同样跳转且不进入 401 刷新。验证: athena run --covers AC1 -- bun test src/app/auth/password-change-guard.test.ts
- AC2: 密码 schema 与后端一致（长度、字节上限、确认一致、新旧不同），两处表单共用。验证: athena run --covers AC2 -- bun test src/features/settings/password/password-schema.test.ts
- AC3: 改密成功清会话并跳登录；失败显示后端 message。验证: athena run --covers AC3 -- bun test src/features/settings/password/change-password-flow.test.ts
- AC4: typecheck。验证: athena run --covers AC4 -- npx tsc -b --noEmit
- AC5: 运行时：用户导入新 init.sql 后，admin 登录被强制改密，改密后重新登录可正常使用（主 agent 与用户联调）。

## 允许写集
src/features/settings/**、src/app/auth/**、src/app/layout/**、src/routes/**、src/lib/http.ts、src/stores/**

## 不做
密码过期策略；找回密码。
