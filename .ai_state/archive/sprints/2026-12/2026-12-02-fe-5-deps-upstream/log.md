# Log — 2026-12-02-fe-5-deps-upstream

- 2026-12-02 start: path=Refactor item=fe-5-deps-upstream

## 2026-12-02 collect
- rebase+ff 合入 3 commit + 主 agent 直改 typescript-eslint 8.74（faceted-filter 改 import type）
- bun outdated 仅剩 typescript 7、@babel/core 8（跨主版本，D13/compiler peer）
- recharts 3.11.3 引入 es-toolkit 循环 → vendor-recharts 分组纳入 es-toolkit（循环守卫测试拦下）
- ui/ 规范类名 46 处（tailwind canonicalizeCandidates + candidatesToCss 核对等价）；px 任意值保留（长辈模式根字号 18px）
- 2026-12-02 review 4cecefe1: PASS (5 findings)
- 越写集：src/components/data-table/faceted-filter.tsx（typescript-eslint 8.74 要求 import type），复审确认正确
- bun outdated 复核：仅 @babel/core 8.1.4、typescript 7.0.2
- 2026-12-02 shipped (evidence bc834d015306, review 4cecefe1-1709-4e27-a5cc-e21f4cf121b6)
