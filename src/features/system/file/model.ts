import { getRecord, toNullableString } from '@/lib/api-normalize'
import { toId } from '@/lib/ids'

export type SysFile = {
  id: string
  originalName: string
  storageName: string
  filePath: string
  url: string | null
  size: number
  sizeFormatted: string
  extension: string
  contentType: string | null
  md5: string | null
  storageType: string
  bucket: string | null
  bizType: string | null
  bizId: string | null
  uploadBy: string | null
  uploadTime: string | null
  createTime: string | null
}

export type SysFileQuery = {
  pageNum: number
  pageSize: number
  originalName?: string
  extension?: string
  uploadBy?: string
  beginTime?: string
  endTime?: string
}

export type SysFilePage = {
  pageNum: number
  pageSize: number
  total: number
  pages: number
  records: SysFile[]
}

export const BIZ_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'other', label: '其它' },
  { value: 'avatar', label: '头像' },
  { value: 'attachment', label: '附件' },
  { value: 'talent_attachment', label: '人才附件' },
  { value: 'import', label: '导入' },
  { value: 'export', label: '导出' },
  { value: 'icon', label: '图标' },
]

/**
 * Labels the business object a file is linked to; files without a bizId were
 * uploaded by hand from File Management.
 */
export function formatBizLink(file: Pick<SysFile, 'bizType' | 'bizId'>) {
  if (!file.bizId) return '自主上传'
  const label =
    BIZ_TYPE_OPTIONS.find((opt) => opt.value === file.bizType)?.label ??
    file.bizType ??
    '其它'
  return `${label} #${file.bizId}`
}

const previewMimeTypes = new Map([
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['gif', 'image/gif'],
  ['webp', 'image/webp'],
  ['bmp', 'image/bmp'],
  ['ico', 'image/x-icon'],
  ['pdf', 'application/pdf'],
])

/** Restricts inline previews to application-selected image and PDF MIME types. */
export function getPreviewMimeType(extension?: string | null) {
  return extension ? previewMimeTypes.get(extension.toLowerCase()) : undefined
}

/** Upload limits served by the backend (GET /system/file/policy). */
export type UploadPolicy = {
  maxSizeMb: number
  /** Empty means no allowlist: anything not forbidden passes. */
  allowedExtensions: string[]
  forbiddenExtensions: string[]
}

function normalizeExtensions(value: unknown) {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().replace(/^\./, '').toLowerCase())
        .filter(Boolean)
    : []
}

/**
 * Parses the backend upload policy, lowercasing extensions and dropping a
 * leading dot.
 *
 * @throws Error when the payload carries no positive size limit, so the query
 *   fails and uploads stay disabled instead of running unchecked.
 */
export function normalizeUploadPolicy(input: unknown): UploadPolicy {
  const record = getRecord(input)
  const maxSizeMb = Number(record.maxSizeMb)
  if (
    record.maxSizeMb == null ||
    !Number.isFinite(maxSizeMb) ||
    maxSizeMb <= 0
  ) {
    throw new Error('Invalid upload policy: maxSizeMb')
  }

  return {
    maxSizeMb,
    allowedExtensions: normalizeExtensions(record.allowedExtensions),
    forbiddenExtensions: normalizeExtensions(record.forbiddenExtensions),
  }
}

/** Value for the file input `accept` attribute; none without an allowlist. */
export function getUploadAccept(policy: UploadPolicy) {
  if (policy.allowedExtensions.length === 0) return undefined
  return policy.allowedExtensions.map((extension) => `.${extension}`).join(',')
}

/**
 * Same rule as the backend (be-4): the trimmed, lower-cased text after the
 * last '.'; '' when there is no '.' or nothing follows it.
 */
function getFileExtension(name: string) {
  const lastDot = name.lastIndexOf('.')
  if (lastDot === -1) {
    return ''
  }

  return name
    .slice(lastDot + 1)
    .trim()
    .toLowerCase()
}

/**
 * Validates a picked file against the backend upload policy, using the same
 * rule as the server: no extension or a forbidden one is rejected; a
 * non-empty allowlist must also contain the extension. This is a convenience
 * guard, not a security boundary — the server still validates every upload.
 *
 * @param file - Name and byte size of the picked file.
 * @param policy - Size ceiling and extension lists from the backend.
 * @returns A user-facing rejection reason, or null when the file is acceptable.
 */
export function getUploadRejectionReason(
  file: { name: string; size: number },
  policy: UploadPolicy
): string | null {
  if (file.size > policy.maxSizeMb * 1024 * 1024) {
    return '文件超过大小限制'
  }

  const extension = getFileExtension(file.name)
  const matches = (item: string) => item.toLowerCase() === extension
  const forbidden = policy.forbiddenExtensions.some(matches)
  const allowed =
    policy.allowedExtensions.length === 0 ||
    policy.allowedExtensions.some(matches)
  if (!extension || forbidden || !allowed) {
    return '不支持的文件类型'
  }

  return null
}

export function formatFileSize(size: number) {
  if (!size && size !== 0) {
    return '-'
  }
  if (size < 1024) {
    return `${size} B`
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(2)} KB`
  }
  if (size < 1024 * 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(2)} MB`
  }
  return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function canPreview(extension: string | null | undefined) {
  return Boolean(getPreviewMimeType(extension))
}

export function normalizeSysFile(input: unknown): SysFile {
  const record = getRecord(input)
  const size = Number(record.size ?? 0)

  return {
    id: toId(record.id),
    originalName: String(record.originalName ?? ''),
    storageName: String(record.storageName ?? ''),
    filePath: String(record.filePath ?? ''),
    url: toNullableString(record.url),
    size,
    sizeFormatted: formatFileSize(size),
    extension: String(record.extension ?? '').toLowerCase(),
    contentType: toNullableString(record.contentType),
    md5: toNullableString(record.md5),
    storageType: String(record.storageType ?? 'local'),
    bucket: toNullableString(record.bucket),
    bizType: toNullableString(record.bizType),
    bizId:
      record.bizId === null || record.bizId === undefined
        ? null
        : toId(record.bizId),
    uploadBy:
      record.uploadBy === null || record.uploadBy === undefined
        ? null
        : toId(record.uploadBy),
    uploadTime: toNullableString(record.uploadTime),
    createTime: toNullableString(record.createTime),
  }
}
