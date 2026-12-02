# Log — 2026-12-02-fe-12-ui-polish

- 2026-12-02 start: path=Feature item=fe-12-ui-polish

## 2026-12-02 collect
- rebase+ff 合入（含追加 AC7 业务类型、AC8 全局日期控件、AC9 导入导出上限；react-day-picker 10.0.2 + date-fns 4.4.0 用户批准安装）
- 上传策略按后端新契约：forbidden 优先、allowed 非空必须命中、无扩展名拒绝；accept 仅 allowed 非空时设置
- 「本月」= 本月 1 日至今天；日志时间按整天范围
- 2026-12-02 review 3dfc4d29: REWORK (4 findings)
- REWORK 修复：7a89462（扩展名规则=最后一个点之后、trim、小写，与后端 be-4 统一规则一致）、a58fad2（起止按日历日直接拼 T00:00:00/T23:59:59，不受 DST 影响）、c283925（旧 URL 半开区间可见且可清除）、bc56497（DST 测试子进程隔离）
- 依赖：后端 be-4 落地同一扩展名规则前，后端仍用 Hutool extName（tar.gz 特例）
- 2026-12-02 review 83b247b1: PASS (1 findings)
- AC6 运行时：前后端已重启供用户在浏览器核对（用户已改密，主 agent 无法登录截图）；用户反馈的问题另开修复
- 2026-12-02 shipped (evidence 32d7cc73156a, review 83b247b1-28d1-467b-b6da-5c5ed7d98e43)
