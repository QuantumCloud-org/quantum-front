---
sprint: "2026-12-02-x-2-transport-fe"
path: "Refactor"
created: "2026-12-02"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "x-2-transport-fe"
base_commit: "72717cb"
review_ignore: []
---

# Design — 前端 CSP 与传输加固

## 背景
SPA 无 CSP（index.html 无 meta、netlify.toml 无 [[headers]]）；后端 CSP 只作用于 API 响应。fe-7 已去 Google Fonts 外链；fe-9 的 hash-wasm 需要 WebAssembly 编译与同源 Worker；验证码为 data: 图片，文件预览用 blob:；motion/Radix 使用 style 属性。x-1-fe 复审 P3：明文 400+40010..40013 协议错误展示了未经认证的服务端 message。部署方式未定（仓库有 netlify.toml，实际可能为 nginx），故 CSP 以构建产物内 meta 为主、netlify.toml headers 为辅。

## 方案
- 生产构建时由 vite 插件（transformIndexHtml，仅 command=build）注入 `<meta http-equiv="Content-Security-Policy">`；dev 不注入（HMR 需要 inline/ws）。策略：
  `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' <API 源（VITE_API_BASE_URL 为绝对地址时）>; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'`
  （meta 不支持 frame-ancestors，放到 headers）。
- netlify.toml `[[headers]]`：同一 CSP + `frame-ancestors 'none'`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`Permissions-Policy`；nginx 示例写入 deploy 说明（docs 或 README 段落，≤15 行）。
- CSP 字符串单点：`src/config/csp.ts` 生成，vite 插件与测试共用；netlify.toml 由测试校验与之一致。
- x-1-fe P3：明文 400 + 40010..40013 时 E2eError 使用固定中文文案（按码映射），不展示服务端 message。
- 备选：nonce 型 CSP。否决：纯静态 SPA 无服务端渲染，无法逐请求下发 nonce。

## 验收标准
- AC1: 生产构建 index.html 含 CSP meta 且策略含 wasm-unsafe-eval、worker-src 'self'、无外部源；dev 模式不注入。验证: athena run --covers AC1,AC2 -- bun test src/config/csp.test.ts src/config/build-output.test.ts
- AC2: netlify.toml headers 的 CSP 与 csp.ts 一致并含 frame-ancestors 'none' 等安全头。验证: 同 AC1
- AC3: 协议错误码固定文案。验证: athena run --covers AC3 -- bun test src/lib/crypto
- AC4: typecheck。验证: athena run --covers AC4 -- npx tsc -b --noEmit
- AC5: 运行时：vite preview 下浏览器控制台无 CSP 违规（登录页、秒传哈希 Worker、验证码图片、字体），主 agent 执行。

## 允许写集
vite.config.ts、src/config/**、src/lib/crypto/**、netlify.toml、README.md（部署段）

## 不做
后端 CSP（已有）；SRI。
