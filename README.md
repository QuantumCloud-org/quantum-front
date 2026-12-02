# quantum-front

基础开发脚手架的管理端前端（React 19、Vite 8、TanStack Router / Query / Table、shadcn/ui、Tailwind CSS 4）。

## 快速开始

```sh
bun install
bun run dev
```

开发服务器把 `/api` 代理到 `VITE_API_PROXY_TARGET`。后端在本机运行时，把代理目标设为 `http://localhost:8080`，并让 `VITE_API_PROXY_PREFIX` 为空。

## 常用命令

| 命令                   | 作用                     |
| ---------------------- | ------------------------ |
| `bun run dev`          | 启动开发服务器（热更新） |
| `bun run build`        | 类型检查并生成生产构建   |
| `bun run preview`      | 本地预览生产构建         |
| `bun test`             | 运行测试                 |
| `bun run lint`         | ESLint（含分层边界规则） |
| `bun run format:check` | Prettier 检查            |
| `bun run knip`         | 检查未使用的文件与导出   |

## 环境变量

环境文件按 Vite 约定命名：`.env.development`、`.env.production`。代码中只在 `src/config/env.ts` 读取环境变量。

| 变量                     | 说明                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `VITE_APP_TITLE`         | 系统标题                                                                                                   |
| `VITE_API_BASE_URL`      | 浏览器访问 API 的前缀，例如 `/baseweb`；默认 `/api`                                                        |
| `VITE_API_PROXY_TARGET`  | 开发代理目标地址                                                                                           |
| `VITE_API_PROXY_PREFIX`  | 开发代理目标期望的路径前缀（与生产 `VITE_API_BASE_URL` 一致）；直连后端时留空                              |
| `VITE_REQUEST_TIMEOUT`   | 全局请求超时（毫秒），默认 `15000`；上传、导入、导出不限时                                                 |
| `VITE_E2E_SERVER_PUBKEY` | 后端端到端加密签名公钥（SPKI DER，base64）。生产构建必须提供；开发环境未提供时从 `/crypto/server-key` 获取 |
| `VITE_FEATURE_MOCK`      | 仅本地演示：`true` 时登录会话与菜单使用本地 fixture。只通过命令行传入，所有构建强制为 `false`              |

## 约定

- **端到端加密**：除白名单（上传、下载、预览、导入导出、验证码、加密握手）外，所有接口请求与响应都经应用层加密（ECDH P-256 + AES-256-GCM），实现位于 `src/lib/crypto`。
- **阈值不写死**：上传大小、允许的文件类型、导入导出行数等限制只在后端配置；前端通过 `GET /system/file/policy` 读取上传策略，界面不展示这些数值。
- **页面骨架**：列表页与分栏页使用 `Main fixed` + `PageHeader` + `Panel` / `TableCard`；页头不写说明文字。宽屏下页面占满视口、在面板内滚动，窄屏或矮屏时改为整页滚动。
- **日期控件**：统一使用 `DatePicker` / `DateRangePicker`，不使用原生日期输入框。
- **动效**：时长与缓动在 `src/styles/theme.css` 中统一定义，并尊重系统的「减少动态效果」设置。

## 部署

生产构建会把 `src/config/csp.ts` 生成的 Content-Security-Policy 以 meta 标签写入 `dist/index.html`。meta 无法设置 `frame-ancestors`，因此服务器还需要下发以下响应头（`netlify.toml` 已配置）。浏览器会同时执行两份策略；如果 `VITE_API_BASE_URL` 是绝对地址，响应头的 `connect-src` 也要加上该源。nginx 等价配置如下：

```nginx
location / {
    root /srv/quantum-front/dist;
    try_files $uri /index.html;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
}
```
