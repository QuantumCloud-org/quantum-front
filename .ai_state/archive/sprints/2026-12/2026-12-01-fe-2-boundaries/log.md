# Log — 2026-12-01-fe-2-boundaries

- 2026-12-01 start: path=Refactor item=fe-2-boundaries

## 2026-12-01 collect
- rebase 到 main 后 ff 合入 5 commit；eslint . exit 0（lint 非可证明类，AC1 由 boundaries.test 证据覆盖）
- design 偏离（接受）：进 src/app/layout/ 的为 9 个文件（header、authenticated-layout、nav-group、backend-menu-icon 连带）；components/layout/types.ts 并入 app/navigation/types.ts
- 记录：fe-8 的 --default-transition-duration/timing-function 覆盖为 120ms + ease-out，全局 transition* 随 token 变化，已接受
- 已知限制：规则只拦 @/ 别名，相对路径跨 feature 与动态 import 不拦（现无违例）；不支持 :active-view-transition-type 的浏览器上仅 search 变化仍整页过渡（表格导航已显式关闭）
- 用户 2026-12-01：不加 CI（D7/D22 作废）
- 2026-12-01 review 625071a2: PASS (4 findings)
- 2026-12-01 shipped (evidence d6b6b89c01b3, review 625071a2-9e75-4198-9368-7343939bf531)
