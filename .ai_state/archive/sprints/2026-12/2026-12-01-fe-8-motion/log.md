# Log — 2026-12-01-fe-8-motion

- 2026-12-01 start: path=Feature item=fe-8-motion

## 2026-12-01 runtime-verify (AC6)
- dev server :5199，Playwright Chromium，登录页可用按钮（data-slot=button）
- 按压采样 scale: 0.987 → 0.9687（过冲）→ 0.970（收敛），transition 0.2s + linear() spring
- emulate reduced-motion：:active 下 scale=none、duration=0s
- document.startViewTransition 可用；路由过渡需登录后验证（后端未起，留待 be-7 后联调）
- 偏离 design 已接受：header 不设 view-transition-name（保毛玻璃）、Collapsible 保留 keyframes（Radix Presence）、触发按钮 max-md:scale-125 改 size-9
- 2026-12-01 review 7e366973: CONCERNS (5 findings)
- 2026-12-01 shipped (evidence 2ac9feb01835, review 7e366973-baa1-4fc1-af05-9b6748e6e28c)
