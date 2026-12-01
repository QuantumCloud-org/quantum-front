# Log — 2026-12-01-fe-6-modern-web

- 2026-12-01 start: path=Refactor item=fe-6-modern-web

## 2026-12-01 collect
- rebase+ff 合入 5 commit
- 偏离（接受）：menu/dept 不用 keepDirtyValues（会替换 version 致覆盖他人改动），改 edit-form-values 保留整份草稿含 version；dict 弹窗拆外壳+内表单；profile-account-form 一并改；toLocaleString 数字格式化也迁移（formatCount）
- 未改：roles/users-action-dialog 的 useLayoutEffect(form.reset) 为 R6 冻结快照修法，保留
- 已知边界：树为空且有脏草稿不重置；同父节点连点两次新建不清空
- 2026-12-01 review 469f7fd5: PASS (3 findings)
- 2026-12-01 shipped (evidence 66e98f4767da, review 469f7fd5-24b0-4775-a7da-9e8fd296170e)
