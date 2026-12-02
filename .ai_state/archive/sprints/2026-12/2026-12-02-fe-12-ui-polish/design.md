---
sprint: "2026-12-02-fe-12-ui-polish"
path: "Feature"
created: "2026-12-02"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-12-ui-polish"
base_commit: "760f6b0"
review_ignore: []
---

# Design — 头像下拉改密入口 / 内部改密页美化 / 上传直接拦截（用户 2026-12-02 截图）

## 背景
用户要求：1) 头像下拉（profile-dropdown：主题切换、布局设置、个人资料、退出登录）加入「修改密码」；2) 个人中心内部改密页（/settings/password）更好看；3) 上传对话框去掉「最大 100MB · 禁止 exe/bat/sh 等危险类型」说明，不向用户暴露禁止类型清单，改为前后端按类型直接拦截。现状：前端 MAX_UPLOAD_SIZE_MB=100 与后端 50MB 不一致；前端只做黑名单，后端为白名单（FileProperties.Upload.allowedExtensions + forbiddenExtensions，含 svg）。UI 原则：不加副标题与说明段（rules/ui.md U2/U4/U5）。

## 方案
- 下拉：在「个人资料」同组加入「修改密码」（KeyRound 图标）→ /settings/password；遵守现有菜单项结构与快捷键风格。
- 改密页：与 settings 其他页一致的标题区 + 卡片；表单 max-w（如 md），字段间距统一，提交按钮右对齐且非通栏；密码强度/规则不写说明文字，由字段校验错误呈现；强制改密卡片（forced-password-change）复用同一表单组件，不改其流程。
- 上传（2026-12-02 用户改：D27）：删除说明行与前端写死的大小/类型常量，经 GET /system/file/policy 读取 {maxSizeMb, allowedExtensions, forbiddenExtensions}，规则与后端一致（无扩展名拒绝、forbidden 优先、allowed 非空时必须命中）；`accept` 仅在 allowed 非空时设置；选择不合规文件时在拖放区显示简短错误（如「不支持的文件类型」「文件超过大小限制」），不列举禁止类型；后端校验不变（权威）。白名单常量注释注明「与后端 FileProperties.Upload 同步」。
- 备选：后端新增上传策略接口供前端读取。暂不做（跨仓，记为后续项）。

## 验收标准
- AC1: profile-dropdown 含「修改密码」项并跳转 /settings/password。验证: athena run --covers AC1,AC2 -- bun test src/app/layout src/features/settings
- AC2: 改密页结构调整（标题区 + 限宽卡片 + 右对齐按钮），强制改密流程测试不变。验证: 同 AC1
- AC3: 上传对话框源码不含大小/类型说明文案；不在白名单的扩展名与 >50MB 被拒，合规文件通过。验证: athena run --covers AC3,AC4 -- bun test src/features/system/file
- AC4: input accept 与白名单常量一致。验证: 同 AC3
- AC7: 上传对话框无业务类型/业务 ID 字段（固定 other、无 bizId）；列表无业务类型筛选，「关联业务」列无 bizId 显示「自主上传」。验证: athena run --covers AC7 -- bun test src/features/system/file
- AC8: 全局日历/时间控件统一（D28）：ui/calendar（react-day-picker v10 + date-fns zh-CN）、DatePicker、DateRangePicker（预设 今天/最近7天/最近30天/本月，整天范围）；src 无原生 date/time 输入（守卫测试）。验证: athena run --covers AC8 -- bun test src/components
- AC9: 用户导入/导出不显示也不写死行数上限，超限显示后端提示。验证: athena run --covers AC9 -- bun test src/features/system/user
- AC5: typecheck。验证: athena run --covers AC5 -- npx tsc -b --noEmit
- AC6: 浏览器截图核对三处 UI（主 agent）。

## 允许写集
src/app/layout/**、src/features/settings/**、src/features/system/file/**、src/features/system/user/**、src/features/monitor/**、src/components/**、src/lib/query-keys.ts、package.json、bun.lock
