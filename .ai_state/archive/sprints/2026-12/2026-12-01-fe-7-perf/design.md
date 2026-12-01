---
sprint: "2026-12-01-fe-7-perf"
path: "Refactor"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-7-perf"
base_commit: "d678dd1"
review_ignore: []
---

# Design — 性能：懒加载 / 字体自托管 / 分包 / React Compiler + review 债务

## 背景
基线（2026-12-01 main@d678dd1，`npx vite build`）：入口 index-*.js 253.07 kB / gzip 80.16 kB；index.html modulepreload 29 个；CSS 105.94 kB / gzip 17.82 kB。扫描：dashboard Overview 同步 import recharts；Google Fonts 外链阻塞渲染；4 个 context value 为内联对象；devtools 静态 import；无 vendor 分包；React Compiler 未开。债务：toSorted 需 Firefox 115+（fe-6）；dict 字典项无 placeholderData 致分页闪 0、entity-dialog-context 设行时未清清行定时器（fe-3）。

## 方案
- dashboard 的 Overview/Analytics 用 `lazy` + Suspense 骨架；recharts 不进首屏预加载。
- 字体：Inter / Manrope 可变字体 woff2 自托管于 public/fonts，`@font-face` + `font-display: swap`，index.html preload 主字体，删除 Google Fonts 外链与 preconnect（同时为 x-2 CSP 去外链）。字体文件来源：官方发布（Google Fonts / rsms Inter GitHub release），SIL OFL，许可证文件一并放入。
- 分包：Vite 8（rolldown）`build.rollupOptions.output.advancedChunks`（或当前版本等价 API，先查文档）把 react/react-dom、@tanstack/*、radix、recharts 分组为长期缓存 vendor 块。
- React Compiler：@vitejs/plugin-react 6 接入 babel-plugin-react-compiler（先查 plugin-react 6 文档的正确接入方式）；eslint-plugin-react-hooks 7 的 compiler 规则全绿；之后删除非 ui/ 的手写 useMemo/useCallback（29 处），保留确有语义需求的（如作为 effect 依赖的稳定引用且编译器无法推断时，逐处注明）。
- context value：开启 Compiler 后自动稳定；若某 provider 不在编译范围再手动 memo。
- devtools：`import.meta.env.DEV` 下 lazy 加载，生产产物不含。
- 构建目标：`build.target` 显式设为覆盖 Firefox 115+ 的 baseline（或把 toSorted 换回 `[...x].sort` 并在 legacy-scan 中标注例外，二选一，取改动小且不违背 fe-6 AC1 的方案）。
- 债务：dict 字典项查询 `placeholderData: keepPreviousData`；entity-dialog-context 的 setCurrentRow 清掉待执行的清行定时器。
- 备选：手写 manualChunks 精细拆分。否决：维护成本高，advancedChunks 分组足够。

## 验收标准
- AC1: 生产构建首屏不预加载 recharts（index.html 的 modulepreload / 入口静态依赖不含 recharts 块）。验证: athena run --covers AC1,AC2,AC3,AC6 -- bun test src/config/build-output.test.ts
- AC2: 产物与 index.html 无 fonts.googleapis.com / fonts.gstatic.com；public/fonts 含 woff2 与许可证。验证: 同 AC1
- AC3: 入口 JS gzip ≤ 80.16 kB（基线），vendor 分组块存在。验证: 同 AC1
- AC4: React Compiler 启用（构建产物含编译器运行时标识），非 ui/ 手写 useMemo/useCallback 仅剩注明理由者。验证: athena run --covers AC4,AC5 -- bun test src/config/react-compiler.test.ts
- AC5: 生产产物不含 devtools 代码。验证: 同 AC4
- AC6: toSorted 兼容处理完成；dict placeholderData 与 dialog 定时器修复有测试。验证: 同 AC1 + athena run --covers AC6 -- bun test src/components/entity-dialog-context.test.tsx src/features/system/dict
- AC7: typecheck。验证: athena run --covers AC7 -- npx tsc -b --noEmit

## 允许写集
vite.config.ts、index.html、public/fonts/**、src/**、package.json、bun.lock、eslint.config.js

## 不做
图片优化（无大图）；SSR。
