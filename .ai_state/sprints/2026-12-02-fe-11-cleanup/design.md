---
sprint: "2026-12-02-fe-11-cleanup"
path: "Refactor"
created: "2026-12-02"
req: ""
roadmap: "2026-12-governance"
item: "fe-11-cleanup"
base_commit: "838ef56"
review_ignore: []
---

# Design — 收尾清理：全量基线后删除全部测试、tsconfig 合并为单一 tsconfig.json、knip 死代码、.ai_state 清理、过度与看不懂的注释清理（D26）

## 背景

会话末 Opus 整体审查 PASS-WITH-FIXES（1 P1 超时、a11y、4 P2、knip 3 项）；用户 2026-12-02 定 D27 范围=审查标 yes 项；D26 收尾清理（含注释清理）。

## 方案

- 阶段 A（修复 + D27）：上传/导入/导出请求不设超时；全局超时读 `VITE_REQUEST_TIMEOUT`（默认 15000，只在 src/config/env.ts 读）；图标按钮 aria-label、菜单删除按钮 focus-visible 可见；筛选 Input/select 加 aria-label；上传框取消走 resetState；缓存页刷新用 currentCacheName；翻页/改筛选清空 selectedIds；mock 钉死改 `command === 'build'`；字典分组取数与分页选项不再照抄后端 2000（去掉 2000 选项，字典改用按类型全量接口或后端允许范围）；重置密码对话框复用 password-schema；knip：删 date-fns，`fetchUploadPolicy` / `BIZ_TYPE_OPTIONS` 去 export；roadmap AC6/AC7（登录页协议链接常驻下划线；Panel 最小高度只作用于表格/列表/树面板；统计小卡统一组件；面板头按钮尺寸统一）。
- 阶段 B（D26）：全量基线留证后删除全部测试与测试依赖、tsconfig 合并为单一 tsconfig.json、knip 清零、过度与看不懂的注释清理、athena tidy。
- 备选：D27 全部可选项也配置化 —— 用户否（配置膨胀）。

## 验收标准

- AC1: 删除测试前全量测试通过并留证。验证: athena run --covers AC1 -- bun test
- AC2: 无 *.test.* 与测试专用文件，无 test 脚本与测试依赖。验证: athena run --covers AC2 -- bun run build
- AC3: 仅 tsconfig.json 一个 TS 配置，tsc 与 vite build 成功。验证: athena run --covers AC3 -- bun run build
- AC4: knip 无未用依赖/文件/导出。验证: athena run --covers AC4 -- bun run knip
- AC5: lint 与格式通过。验证: athena run --covers AC5 -- bun run lint
- AC6: 审查缺陷与 D27 前端项修复（阶段 A 测试覆盖：超时、选择清空、上传框重置、mock 钉死）。验证: athena run --covers AC6 -- bun test
- AC7: roadmap AC6/AC7 UI 收口；注释清理后无复述代码、变更历史、sprint/刀号注释。验证: athena run --covers AC7 -- bun run build

## 允许写集

src/**、tsconfig*.json、package.json、bun.lock、knip.config.ts、eslint.config.js、vite.config.ts、README.md、.ai_state/**

## 不做

后端改动；D27 可选项。
