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

const subtitleAfterHeader = /<PageHeader[\s\S]*?\/>\s*<p\b[^>]*muted-foreground/
const viewportHeight =
  /\d+(s|l|d)?vh\b|\b(min-h|max-h|h)-(screen|svh|lvh|dvh)\b/
const rendersTable = /<(TableCard|Table|Panel)\b/

// Feature roots (e.g. system/user) whose index renders a table or panel.
const tablePages = sources
  .filter(({ path }) => /^[^/]+\/[^/]+\/index\.tsx$/.test(path))
  .filter(({ path }) => {
    const root = path.replace(/index\.tsx$/, '')
    return sources.some(
      ({ path: other, code }) =>
        other.startsWith(root) && rendersTable.test(code)
    )
  })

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

  test('pages rendering tables or panels fill the viewport via Main fixed', () => {
    expect(tablePages.length).toBeGreaterThanOrEqual(11)
    const notFixed = tablePages
      .filter(({ code }) => !code.includes('<Main fixed'))
      .map(({ path }) => path)
    expect(notFixed).toEqual([])
  })

  test('page panels carry no viewport height hacks', () => {
    // Only panel pages size via Main fixed; full-screen error and forced
    // password screens own the viewport, and dialogs size against it.
    const roots = tablePages.map(({ path }) => path.replace(/index\.tsx$/, ''))
    const hacks = offenders(viewportHeight).filter(
      (path) =>
        roots.some((root) => path.startsWith(root)) &&
        !path.endsWith('-dialog.tsx')
    )
    expect(hacks).toEqual([])
  })

  test('no muted subtitle paragraph follows a PageHeader', () => {
    expect(offenders(subtitleAfterHeader)).toEqual([])
  })

  test('guard patterns catch the shapes they target', () => {
    expect(
      subtitleAfterHeader.test(
        "<PageHeader title='x' />\n<p className='text-sm text-muted-foreground'>"
      )
    ).toBe(true)
    for (const hack of [
      'h-[calc(100vh-1rem)]',
      'min-h-screen',
      'h-svh',
      'max-h-[80dvh]',
    ]) {
      expect(viewportHeight.test(hack)).toBe(true)
    }
  })
})
