# Log — 2026-12-01-fe-10-password

- 2026-12-01 start: path=Feature item=fe-10-password

## 2026-12-01 collect
- rebase+ff 合入 3 commit；新路由 /change-password（强制改密，无侧栏）；/settings/password 启用表单
- 偏离（接受）：routeTree.gen.ts 由 router-generator 生成追加；表单落在 /settings/password（settings/account 已重定向）；pwdResetRequired 只取 /auth/info（登录后必拉）
- AC5 待用户导入新 init.sql 后联调
- 2026-12-01 review 73daf076: CONCERNS (2 findings)
- review P2 修复（主 agent 直改）：/change-password 在非强制会话时重定向 /settings/password，测试先红后绿
- 2026-12-01 review 599d92ed: PASS (0 findings)
- 2026-12-01 paused at impl (head 9caa269415c669f497ef542d88ebd13450378913): resume when 用户导入新 init.sql 后与 be-13 一起做 AC5 运行时验证
- 2026-12-02 resumed at impl (head bb5d798bcaf358f14549753e4c6958473ccaf5d1)

## 2026-12-02 runtime-verify (AC5)
- 用户在浏览器（Edge）用 admin 完成强制改密：登录→跳 /change-password→改密成功（后端日志：PUT /system/user/profile/password 后强制下线 userId 1）→ 用新密码重新登录正常进入系统
- DB 只读核对：admin pwd_reset_required=0
- 过程中发现前端改密成功后被布局守卫拉回改密页（会话清理晚于导航）→ quantum-front d0f2e7b 修复（先清会话再导航，测试先红后绿）；Edge 原生 reveal 图标重复 → 6e1a406
- 2026-12-02 review bba21ac4: PASS (3 findings)
- 已接受偏离：6e1a406（src/styles/index.css）、bb5d798（登录页布局，用户 2026-12-02 截图要求）不在原写集
- 2026-12-02 shipped (evidence 7f1a570edee1, review bba21ac4-db0d-43ab-991f-c261d3b1e4a7)
