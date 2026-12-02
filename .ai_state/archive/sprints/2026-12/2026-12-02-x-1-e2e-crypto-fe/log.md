# Log — 2026-12-02-x-1-e2e-crypto-fe

- 2026-12-02 start: path=System item=x-1-e2e-crypto-fe

## 2026-12-02 runtime-verify（浏览器联调，Playwright Chromium）
- 环境：main 构建，后端加密开启（dev 临时签名密钥 + /crypto/server-key TOFU），启动参数关验证码、追加 CORS 源 localhost:5199（5173 被用户另一项目占用）；前端 vite.config.local.ts 代理
- 发现并修复：HandshakeResponse.expiresIn 为 long，被全局 JacksonConfig 序列化为字符串 "1800"，前端拒绝握手 → 39d2b73 改 int + 守卫测试（两端单测各用自己的序列化器，仅运行时可见）
- 结果：handshake 200 且验签通过；POST /auth/login 请求体为 {"ct":...}+X-E2E-Kid/Ts/Nonce/Iv，响应 X-E2E:1 密文；GET /auth/info 带 X-E2E-Ct，响应密文；refresh 401 错误响应同样加密；明文请求业务接口 → 40012
- 强制改密：登录后跳 /change-password、无侧栏；直接访问 /system/user 被重定向回改密页（未实际改密，用户要求暂不改）

- 联调发现：前端单测的假服务端用 number，未覆盖 Long→String；后端已改 int 修复
- 接受：适配器包装代替拦截器（每次实际发送都重新生成 nonce/iv）；prod 未 pin 公钥时运行期拒绝
- 2026-12-02 review 2735adf6: CONCERNS (3 findings)
- review CONCERNS → 92163a0 未经认证的明文非 2xx（除 400+40010..40013）统一拒绝且不带 data，不进 401 刷新/40301/toast；c01345c 单请求 adapter 覆盖改写回加密传输（删除会回落 axios 全局明文 adapter）
- 2026-12-02 review 039228fe: PASS (1 findings)
- 2026-12-02 shipped (evidence 46fcc9dddf0a, review 039228fe-0dbb-402f-904c-3ebd197b9d53)
