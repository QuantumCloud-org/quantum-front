# Log — 2026-12-01-fe-4-config-ci

- 2026-12-01 start: path=Refactor item=fe-4-config-ci

## 2026-12-01 collect
- rebase+ff 合入 6 commit；env 文件仅 git mv（未读内容）
- 偏离（接受）：vite.config 保留 production 模式 VITE_FEATURE_MOCK=false 的 define，防 shell 残留把 mock 打进生产包，AC2 依赖它
- bun.lock 无需改动（frozen install 通过）
- 2026-12-01 review 78338d35: PASS (4 findings)
- 2026-12-01 shipped (evidence dc10204acd47, review 78338d35-1287-4b4c-b90f-dad881bc7f03)
