---
sprint: "2026-12-02-x-1-e2e-crypto-fe"
path: "System"
created: "2026-12-02"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "x-1-e2e-crypto-fe"
base_commit: "fa06cd2"
review_ignore: []
---

# Design — 应用层端到端加密（前端 API 层）按线协议 v1

## 背景
后端 x-1 已实现线协议 v1（权威来源：quantum-backend `.ai_state/sprints/2026-12-01-x-1-e2e-crypto-be/design.md`「线协议 v1」+ 同目录 log.md「主 agent 接受的协议解释」；跨语言向量：quantum-backend `quantum-common/quantum-common-security/src/test/java/com/alpha/security/crypto/E2eVectorTest.java`）。后端默认开启（D21），前端未接入前所有非白名单请求返回 40012。

## 方案
- `src/lib/crypto/`（lib 层，不依赖 app/features）：
  - `e2e-primitives.ts`：WebCrypto ECDH P-256、HKDF-SHA256、AES-256-GCM、ECDSA P-256 验签（P1363 原生格式）、base64/base64url 工具。
  - `e2e-session.ts`：握手（`POST /crypto/handshake`，经 refreshClient 同类的裸 axios 实例避免拦截器递归）、验签（失败即中止并抛错，不得降级为明文）、派生 key（CryptoKey non-extractable）、内存保存 {kid, key, expiresAt}；单飞握手；每标签页独立；页面不持久化 key。
  - 服务端签名公钥：`src/config/env.ts` 新增 `E2E_SERVER_PUBKEY`（VITE_E2E_SERVER_PUBKEY，SPKI base64，生产构建期 pin）；未配置且非生产时 TOFU：`GET /crypto/server-key` 获取并在本页生命周期内缓存；生产且未配置 → 构建期失败（vite config 校验）或运行期拒绝请求（二选一取简单可靠者）。
- `src/lib/http.ts` 拦截器：
  - 请求：非白名单路径在发送前加密：自行序列化 URL（baseURL 去前缀后得到后端路径 + query，与实际发送字节一致），生成 ts/nonce/iv，设 X-E2E-* 与 X-Device-Id，body → `{ct}`，无 body → `X-E2E-Ct`；每次发送（含 401 刷新重放、409 重试、40011 重握手重试）都重新生成 nonce/iv。
  - 响应：带 `X-E2E: 1` 时用 AAD `resp\n{nonce}` 解密 body 后再交给现有逻辑（40301、401 刷新、错误消息）；HEAD/204/304 无 body。
  - 错误：40011 → 清会话、重新握手、重试一次；40010/40013 → 抛错不重试；40012 → 抛错（说明前端漏加密）。
  - 白名单（与后端一致，按后端路径匹配）：/crypto/**、/system/file/upload、/system/file/upload/batch、/system/file/download/**、/system/file/preview/**、/system/user/import、/system/user/export、/auth/captcha。
  - multipart / blob 请求本就在白名单；其余 JSON 请求统一加密。
- 跨语言一致性：测试用后端 E2eVectorTest 的常量（复制为测试 fixture，注明来源与同步要求）验证 HKDF key、请求 ct、GET X-E2E-Ct、响应解密、签名验签逐字节一致。
- 备选：Service Worker 透明加密。否决：调试与生命周期复杂，axios 拦截器已是唯一出口。

## 验收标准
- AC1: 跨语言向量全部一致（key、请求 ct、空明文 ct、响应解密、签名验证 true、篡改签名验证 false）。验证: athena run --covers AC1 -- bun test src/lib/crypto/e2e-primitives.test.ts
- AC2: 握手验签失败中止且不发业务请求；单飞握手；40011 重握手后重试一次。验证: athena run --covers AC2,AC3,AC4 -- bun test src/lib/crypto/e2e-session.test.ts src/lib/http.test.ts
- AC3: 非白名单请求全部加密（头、body/X-E2E-Ct、AAD 用实际发送的路径+query），白名单明文；401 重放/409 重试/40011 重试均换新 nonce/iv。验证: 同 AC2
- AC4: 加密响应正确解密后 40301/401/错误消息逻辑照常工作。验证: 同 AC2
- AC5: typecheck + build。验证: athena run --covers AC5 -- npx tsc -b --noEmit
- AC6: 运行时：本地后端开启加密，浏览器 Network 中业务接口载荷为密文、登录/列表/增删改/上传下载全通（主 agent 执行，同时完成后端 x-1 AC7）。

## 允许写集
src/lib/**、src/config/**、src/app/auth/**、vite.config.ts

## 不做
CSP（x-2-transport-fe）；密钥持久化；MCP。
