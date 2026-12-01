# Log — 2026-12-01-fe-7-perf

- 2026-12-01 start: path=Refactor item=fe-7-perf

## 2026-12-01 collect
- rebase+ff 合入 7 commit；入口 253.07→28.45 kB（gzip 80.16→10.13）；modulepreload 29→20；首屏 JS gzip 合计 194.9→191.7 kB
- 生产预览冒烟（vite preview + Playwright）：Inter 自托管已加载、无外部请求、登录页不加载 recharts、无运行时错误（唯一 404 为 preview 无后端的 /talent_manger/auth/refresh）
- 接受：字体来源 Google Fonts 官方子集（OFL 1.1，许可证随附），未用 rsms 352KB 全量；tanstack/radix 仅收首屏模块；recharts 组关递归依赖；app-devtools 保留内联 import.meta.env.DEV（env.test 例外）
- 遗留：5 个文件编译器跳过（不支持写法，行为同基线）；build-output 测试与 dict/api.test 同进程时 follow-redirects 报错（基线已有）
- 2026-12-01 review baa031d9: CONCERNS (3 findings)
- review P2/P3 修复（主 agent 直改）：recharts 组纳入 d3-*/victory-vendor/internmap 消除 analytics<->vendor-recharts 循环 + 无循环/归属守卫测试；dict 切换类型不复用上一类型占位数据；均先红后绿
- 2026-12-01 review 7e4ae55d: PASS (1 findings)
- 2026-12-01 shipped (evidence b4c5c78212d5, review 7e4ae55d-de46-4f36-ab70-2b87964205f1)
