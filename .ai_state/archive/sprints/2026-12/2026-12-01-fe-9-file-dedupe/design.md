---
sprint: "2026-12-01-fe-9-file-dedupe"
path: "Feature"
created: "2026-12-01"
req: "requirements/governance-2026-12.md"
roadmap: "2026-12-governance"
item: "fe-9-file-dedupe"
base_commit: "0b08249"
review_ignore: []
---

# Design — 上传前 SHA-256 秒传（D16）

## 背景
后端 be-12 已提供：`GET /system/file/check?sha256&size` → Result<Boolean>；`POST /system/file/instant` {sha256,size,originalName,bizType?,bizId?} → Result<SysFile>，未命中 HTTP 404 / 业务码 404；权限 system:file:upload；仅当前用户数据范围内命中；sha256 为 64 位小写 hex。前端上传在 src/features/system/file（api.ts upload/uploadBatch 带进度，file-upload-dialog.tsx）。

## 方案
- `src/lib/hash/sha256-file.ts` + Worker：hash-wasm `createSHA256()` 按 4MB 分块读 `file.slice().arrayBuffer()` 流式更新，进度回报；主线程不阻塞。WebCrypto `subtle.digest` 需整文件入内存，否决。新增依赖 hash-wasm（维护活跃、MIT、无运行时依赖）。
- 上传流程：哈希阶段（进度 0–N%）→ check 命中则 instant（404 回退普通上传）→ 未命中走原 upload。批量上传逐个文件走同流程。
- 进度：对话框显示「校验中 / 上传中」两阶段，复用现有进度组件，不新增说明文字。
- 备选：服务端判重即可、前端不算哈希。否决：重复文件仍要传完整字节，不满足"不重复上传"。

## 验收标准
- AC1: Worker 内分块计算的 SHA-256 与已知向量一致（空文件、小文件、跨块边界）。验证: athena run --covers AC1 -- bun test src/lib/hash/sha256-file.test.ts
- AC2: check 命中 → 调 instant 不调 upload；instant 404 → 回退 upload；未命中 → upload。验证: athena run --covers AC2,AC3 -- bun test src/features/system/file/upload-flow.test.ts
- AC3: 进度回调覆盖哈希与上传两阶段。验证: 同 AC2
- AC4: typecheck + build。验证: athena run --covers AC4 -- npx tsc -b --noEmit

## 允许写集
src/features/system/file/**、src/lib/hash/**、package.json、bun.lock

## 不做
分片上传、断点续传。
