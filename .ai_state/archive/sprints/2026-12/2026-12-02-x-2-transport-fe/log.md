# Log — 2026-12-02-x-2-transport-fe

- 2026-12-02 start: path=Refactor item=x-2-transport-fe

## 2026-12-02 collect + runtime-verify (AC5)
- rebase+ff 合入 4 commit；接受 AC3 偏差（保留 AxiosError，response.data 换成 {code, 固定文案}，否则 getApiErrorMessage 不显示）
- vite preview 生产构建 + Playwright：CSP meta 已注入；WebAssembly.compile 通过（wasm-unsafe-eval）；同源 sha256.worker 在 CSP 下启动并完成 hash-wasm 计算；Inter 自托管字体加载；控制台 0 条 CSP 违规（验证码 data: 图片因 preview 无后端未覆盖，img-src data: 已在策略内）
- 2026-12-02 review 20e9c9ce: PASS (3 findings)
- 2026-12-02 shipped (evidence cebdea9f424e, review 20e9c9ce-ca2a-4038-b93b-578fbca71436)
