# quantum-front Architecture

最近更新：2026-12-02（roadmap 2026-12-governance）

## 当前形态

React 19 + Vite 8 + TanStack Router / Query / Table + shadcn/ui + Tailwind CSS 4，bun 管理依赖；React Compiler 自动记忆化，vendor 分包（react / tanstack / radix / recharts）。

| 目录 | 职责 |
|---|---|
| `src/app` | 应用壳：providers、导航、mock fixture（仅 `VITE_FEATURE_MOCK` 本地演示，构建时强制关闭） |
| `src/config` | 环境变量唯一读取点 `env.ts`、CSP 生成 `csp.ts` |
| `src/lib` | http（axios + refresh 单飞）、crypto（E2E 适配器）、query keys、密码规则等跨 feature 工具 |
| `src/components` | 通用组件与页面骨架（`PageHeader` / `Panel` / `TableCard` / `StatCard`、日期控件） |
| `src/features` | 业务 feature；feature 之间不互相引用（ESLint 边界规则） |

## 约定

- 阈值不写死：上传大小与类型来自 `GET /system/file/policy`；全局请求超时 `VITE_REQUEST_TIMEOUT`（默认 15s），文件传输类请求不设超时。
- 列表页批量操作的勾选按「页码 + 筛选」作用域保存，翻页或改筛选即清空；占位数据期间勾选禁用。
- 宽屏页面占满视口、面板内滚动（`fit` 变体）；窄屏或矮屏整页滚动；信息面板与表单按内容高度。

## 验证

本轮后按用户决策 D26 删除全部自动化测试；验证方式为 `bun run build`（`tsc --noEmit` + vite build）、`eslint`、`prettier --check`、`knip` 与手动联调。TypeScript 配置只有一个 `tsconfig.json`。

## 子系统索引

- [auth-session.md](auth-session.md)
