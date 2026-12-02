import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { formatBizLink } from './model'
import { fileManagementSearchSchema } from './search-schema'

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('formatBizLink', () => {
  test('shows self-upload when the file has no business link', () => {
    expect(formatBizLink({ bizType: 'other', bizId: null })).toBe('自主上传')
    expect(formatBizLink({ bizType: null, bizId: null })).toBe('自主上传')
  })

  test('shows the business type label and id when linked', () => {
    expect(formatBizLink({ bizType: 'avatar', bizId: '42' })).toBe('头像 #42')
  })

  test('falls back to the raw business type when it is unknown', () => {
    expect(formatBizLink({ bizType: 'contract', bizId: '7' })).toBe(
      'contract #7'
    )
  })
})

describe('manual business type fields', () => {
  test('the list search state has no business type filter', () => {
    expect(Object.keys(fileManagementSearchSchema.shape)).not.toContain(
      'bizType'
    )
    expect(source('./components/file-search-form.tsx')).not.toContain(
      '全部业务类型'
    )
  })

  test('the upload dialog sends a fixed self-upload type', () => {
    const dialog = source('./components/file-upload-dialog.tsx')
    expect(dialog).not.toMatch(/业务类型|业务 ID|setBizType|setBizId/)
    expect(dialog).toContain("bizType: 'other'")
  })

  test('the list shows a linked-business column', () => {
    const table = source('./components/file-table.tsx')
    expect(table).toContain('关联业务')
    expect(table).toContain('formatBizLink(file)')
  })
})
