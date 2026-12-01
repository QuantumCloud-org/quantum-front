# Log — 2026-12-01-fe-9-file-dedupe

- 2026-12-01 start: path=Feature item=fe-9-file-dedupe

## 2026-12-01 collect
- rebase+ff 合入 3 commit；hash-wasm ^4.13.0（MIT，无运行时依赖）
- 偏离：无批量上传入口，"批量逐个走同流程"无接点
- 已知：小文件秒传命中时进度停在 hashing 阶段后关闭对话框
- 运行时验证留到用户导入新 init.sql（含 be-12 sha256 列）后联调
- 2026-12-01 review 0a666bb5: CONCERNS (3 findings)
- 2026-12-01 shipped (evidence 6f13024f7dd1, review 0a666bb5-b2f0-4ef3-b3fc-38c08d00ec0a)
