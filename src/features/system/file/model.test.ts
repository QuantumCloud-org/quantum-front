import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  type UploadPolicy,
  canPreview,
  formatFileSize,
  getPreviewMimeType,
  getUploadAccept,
  getUploadRejectionReason,
  normalizeUploadPolicy,
} from './model'

const MB = 1024 * 1024

const policy: UploadPolicy = {
  maxSizeMb: 2,
  allowedExtensions: ['pdf', 'jpg'],
  forbiddenExtensions: [],
}

function fileLike(name: string, size = 1) {
  return { name, size }
}

describe('getUploadRejectionReason', () => {
  test('accepts an extension the policy allows', () => {
    expect(getUploadRejectionReason(fileLike('resume.pdf'), policy)).toBeNull()
  })

  test('rejects extensions outside the policy', () => {
    for (const name of ['payload.exe', 'logo.svg', 'notes.docx']) {
      expect(getUploadRejectionReason(fileLike(name), policy)).toBe(
        '不支持的文件类型'
      )
    }
  })

  test('compares extensions case-insensitively', () => {
    expect(getUploadRejectionReason(fileLike('PHOTO.JPG'), policy)).toBeNull()
    expect(
      getUploadRejectionReason(fileLike('photo.jpg'), {
        ...policy,
        allowedExtensions: ['JPG'],
      })
    ).toBeNull()
  })

  test('judges by the trailing extension, not an earlier one', () => {
    expect(
      getUploadRejectionReason(fileLike('invoice.pdf.exe'), policy)
    ).not.toBeNull()
    expect(
      getUploadRejectionReason(fileLike('archive.exe.pdf'), policy)
    ).toBeNull()
  })

  test('rejects a file carrying no extension', () => {
    for (const name of ['README', 'trailing.']) {
      expect(getUploadRejectionReason(fileLike(name), policy)).toBe(
        '不支持的文件类型'
      )
    }
  })

  test('accepts a file exactly at the size ceiling', () => {
    expect(
      getUploadRejectionReason(fileLike('edge.pdf', 2 * MB), policy)
    ).toBeNull()
  })

  test('rejects a file one byte above the size ceiling', () => {
    expect(
      getUploadRejectionReason(fileLike('big.pdf', 2 * MB + 1), policy)
    ).toBe('文件超过大小限制')
  })
})

describe('extension rule shared with the backend', () => {
  const archives: UploadPolicy = {
    maxSizeMb: 2,
    allowedExtensions: ['gz', 'pdf'],
    forbiddenExtensions: [],
  }

  test('uses the trimmed, lower-cased segment after the last dot', () => {
    for (const name of ['backup.tar.gz', 'A.TAR.GZ', 'a.pdf ', '.pdf']) {
      expect(getUploadRejectionReason(fileLike(name), archives)).toBeNull()
    }
  })

  test('treats no dot or a trailing dot as no extension', () => {
    for (const name of ['README', 'a.', 'a. ']) {
      expect(getUploadRejectionReason(fileLike(name), archives)).toBe(
        '不支持的文件类型'
      )
    }
  })
})

describe('forbidden extensions', () => {
  const openPolicy: UploadPolicy = {
    maxSizeMb: 2,
    allowedExtensions: [],
    forbiddenExtensions: ['exe'],
  }

  test('a forbidden extension wins over the allowlist', () => {
    expect(
      getUploadRejectionReason(fileLike('a.exe'), {
        ...openPolicy,
        allowedExtensions: ['pdf', 'exe'],
      })
    ).toBe('不支持的文件类型')
  })

  test('an empty allowlist accepts anything not forbidden', () => {
    expect(getUploadRejectionReason(fileLike('a.exe'), openPolicy)).toBe(
      '不支持的文件类型'
    )
    expect(
      getUploadRejectionReason(fileLike('a.custom'), openPolicy)
    ).toBeNull()
  })

  test('an empty allowlist still rejects files without an extension', () => {
    expect(getUploadRejectionReason(fileLike('README'), openPolicy)).toBe(
      '不支持的文件类型'
    )
  })

  test('compares forbidden extensions case-insensitively', () => {
    expect(
      getUploadRejectionReason(fileLike('A.EXE'), openPolicy)
    ).not.toBeNull()
    expect(
      getUploadRejectionReason(fileLike('a.exe'), {
        ...openPolicy,
        forbiddenExtensions: ['EXE'],
      })
    ).not.toBeNull()
  })

  test('sets no accept attribute without an allowlist', () => {
    expect(getUploadAccept(openPolicy)).toBeUndefined()
  })
})

describe('upload policy', () => {
  test('derives the picker accept list from the policy', () => {
    expect(getUploadAccept(policy)).toBe('.pdf,.jpg')
  })

  test('normalizes the backend payload', () => {
    expect(
      normalizeUploadPolicy({
        maxSizeMb: '50',
        allowedExtensions: ['PDF', '.png', 3, ''],
        forbiddenExtensions: ['EXE'],
      })
    ).toEqual({
      maxSizeMb: 50,
      allowedExtensions: ['pdf', 'png'],
      forbiddenExtensions: ['exe'],
    })
  })

  test('treats missing lists as empty', () => {
    expect(normalizeUploadPolicy({ maxSizeMb: 1 })).toEqual({
      maxSizeMb: 1,
      allowedExtensions: [],
      forbiddenExtensions: [],
    })
  })

  test('refuses a payload without a usable size limit', () => {
    expect(() =>
      normalizeUploadPolicy({ maxSizeMb: null, allowedExtensions: ['pdf'] })
    ).toThrow()
  })
})

describe('file feature sources', () => {
  const root = new URL('./', import.meta.url).pathname
  const sources = readdirSync(root, { recursive: true })
    .map(String)
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
    .map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') }))

  test('hard-code no upload size limit or extension list', () => {
    for (const { path, text } of sources) {
      expect({ path, hit: text.match(/\b[A-Z_]*_MB\s*=\s*\d/) }).toEqual({
        path,
        hit: null,
      })
      expect({
        path,
        hit: text.match(/['"](exe|bat|sh|svg|docx|xlsx|zip|7z|mp4|mp3)['"]/),
      }).toEqual({ path, hit: null })
    }
  })

  test('upload dialog shows no size or type caption', () => {
    const dialog = sources.find((source) =>
      source.path.endsWith('file-upload-dialog.tsx')
    )
    expect(dialog?.text).not.toMatch(/危险类型|最大 \{|MB ·/)
    expect(dialog?.text).toContain('accept={')
  })
})

describe('formatFileSize', () => {
  test('scales through the unit ladder', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.00 KB')
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.00 MB')
  })
})

describe('canPreview', () => {
  test('accepts known image and pdf extensions case-insensitively', () => {
    expect(canPreview('PNG')).toBe(true)
    expect(canPreview('pdf')).toBe(true)
  })

  test('rejects unknown or absent extensions', () => {
    expect(canPreview('docx')).toBe(false)
    expect(canPreview(null)).toBe(false)
  })
})

test('inline file previews use an allowlist of known MIME types', () => {
  expect(getPreviewMimeType('PDF')).toBe('application/pdf')
  expect(getPreviewMimeType('jpeg')).toBe('image/jpeg')
  expect(getPreviewMimeType('html')).toBeUndefined()
  expect(canPreview('svg')).toBe(false)
  expect(canPreview('constructor')).toBe(false)
})
