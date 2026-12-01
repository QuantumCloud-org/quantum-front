---
sprint: "2026-12-01-fe-8-motion"
path: "Feature"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-8-motion"
base_commit: "e34cb0c"
review_ignore: []
---

# Design — 动效 token + 阻尼按压 + reduced-motion + View Transitions

## 背景
无时长/缓动 token；可点击元素无按压反馈；全仓无 prefers-reduced-motion；motion 仅 tree-view 用且写死 0.12s；sheet 开 500ms 偏慢。用户要按钮/点击有阻尼感、质感提升。

## 方案
- 选：CSS 优先。`theme.css` 定义唯一 token：`--ease-spring`（`linear()` 采样阻尼弹簧，轻微过冲）、`--ease-out`、`--ease-in`、`--dur-fast 120ms`、`--dur-base 200ms`、`--dur-slow 320ms`；Tailwind 4 `@theme` 暴露为 `ease-spring` / `duration-*` 工具类。`src/lib/motion.ts` 导出 motion spring 预设（数值与 token 对齐），JS 动画只从这取。
- 按压：Button（link 变体除外）、SidebarMenuButton、Switch（滑块拉伸）、Checkbox（外框 active 缩放 + 勾选 @starting-style 弹入）用 `active:scale-*` + `transition-[...,scale]` + spring；`transition-all` 改为显式属性。
- 弹层：Dialog/AlertDialog/Sheet/Popover/Select/Dropdown/Tooltip 保留 Radix + tw-animate，只换时长/缓动 token（开≈200ms spring，关≈150ms ease-in）；关闭按钮 `focus:` → `focus-visible:`。
- Tabs 选中指示条：motion `layoutId` 滑动。TreeView 改用共享 spring 预设。Collapsible 高度用 `interpolate-size` + token。
- 路由：router `defaultViewTransition: true` + `::view-transition-*` 淡入；侧栏/顶栏 `view-transition-name` 固定。
- 无障碍：`@media (prefers-reduced-motion: reduce)` 全局把 token 时长归零、禁 scale；根节点 `<MotionConfig reducedMotion="user">`。
- 备选：全部用 motion 组件包裹。否决：每个原语多一层 JS、包体与渲染成本上升，Radix 弹层挂载卸载与 motion 冲突。
- UI 原则：不加说明文字；菜单项、表格行只做颜色过渡不缩放。

## 验收标准
- AC1: theme.css 含唯一 token 集，lib/motion.ts 预设与之对齐；组件内无写死的 duration 数值（ui/ 内 `duration-[0-9]` 与 motion `duration:` 字面量 0 处）。验证: athena run --covers AC1,AC3 -- bun test src/styles/motion-tokens.test.ts
- AC2: Button/SidebarMenuButton/Switch/Checkbox 有 active 缩放 + spring 过渡，link 变体无缩放；ui/ 无 `transition-all`。验证: athena run --covers AC2 -- bun test src/components/ui/motion-classes.test.ts
- AC3: reduced-motion 全局规则存在且覆盖 token；MotionConfig reducedMotion="user" 挂在根。验证: 同 AC1
- AC4: 路由 View Transitions 开启。验证: athena run --covers AC4 -- bun test src/app/router.test.ts
- AC5: typecheck + build 绿。验证: athena run --covers AC5 -- npx tsc -b --noEmit
- AC6: 运行时：dev 环境 Playwright 点击按钮截图确认按压态；emulate reduced-motion 下无缩放（主 agent 执行）。

## 允许写集
src/styles/**、src/lib/motion.ts、src/components/ui/**、src/app/**、src/components/layout/**、src/styles 与 ui 对应测试

## 不做
依赖升级（fe-5）；新组件；文案。
