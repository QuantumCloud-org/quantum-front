/**
 * 后端 Long 类型（雪花 ID、外键）在前端统一以 string 形式携带。
 *
 * 原因：雪花 ID 约 19 位，超出 JS Number 安全整数上限 2^53-1，转 Number 会丢精度。
 * 响应侧与请求侧都用 `toId`/`toIdList`，禁止走 `Number()`。
 */
export type Id = string

export function toId(value: unknown): Id {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'bigint') return value.toString()
  return ''
}

export function toIdList(values: unknown): Id[] {
  if (!Array.isArray(values)) return []
  return values.map(toId).filter((value) => value.length > 0)
}
