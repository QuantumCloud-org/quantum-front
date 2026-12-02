import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const featuresRoot = new URL('./', import.meta.url).pathname

// Auth screens render their own card layout outside the app shell (no Main).
const sources = readdirSync(featuresRoot, { recursive: true })
  .map(String)
  .filter(
    (path) =>
      /\.tsx?$/.test(path) &&
      !/\.test\.tsx?$/.test(path) &&
      !path.startsWith('auth/')
  )
  .map((path) => ({
    path,
    code: readFileSync(join(featuresRoot, path), 'utf8'),
  }))

const offenders = (pattern: RegExp) =>
  sources.filter(({ code }) => pattern.test(code)).map(({ path }) => path)

const listPages = [
  'system/user/index.tsx',
  'system/role/index.tsx',
  'system/menu/index.tsx',
  'system/dept/index.tsx',
  'system/dict/index.tsx',
  'system/file/index.tsx',
  'monitor/oper-log/index.tsx',
  'monitor/login-log/index.tsx',
  'monitor/online/index.tsx',
  'monitor/cache/index.tsx',
  'monitor/server/index.tsx',
]

describe('page layout guard', () => {
  test('features render no card or page-header descriptions', () => {
    expect(offenders(/CardDescription/)).toEqual([])
    expect(offenders(/<PageHeader[^>]*\bdescription=/)).toEqual([])
  })

  test('pagination only comes from TableCard', () => {
    expect(offenders(/DataTablePagination/)).toEqual([])
  })

  test('every page using Main titles itself with PageHeader', () => {
    const missing = sources
      .filter(({ code }) => code.includes('<Main'))
      .filter(({ code }) => !code.includes('<PageHeader'))
      .map(({ path }) => path)
    expect(missing).toEqual([])
  })

  test('list and split pages fill the viewport via Main fixed', () => {
    const notFixed = listPages.filter(
      (path) =>
        !readFileSync(join(featuresRoot, path), 'utf8').includes('<Main fixed')
    )
    expect(notFixed).toEqual([])
  })

  test('page panels carry no viewport height hacks', () => {
    // Dialogs size against the viewport by design; pages size via Main fixed.
    const hacks = offenders(/\d+(s|d)?vh/).filter(
      (path) => !path.includes('dialog')
    )
    expect(hacks).toEqual([])
  })
})
