import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { selectedIn, updateSelection } from './use-page-selection'

const pageA = JSON.stringify({ pageNum: 1, title: 'a' })
const pageB = JSON.stringify({ pageNum: 2, title: 'a' })
const filtered = JSON.stringify({ pageNum: 1, title: 'b' })

describe('page-scoped selection', () => {
  test('keeps ids selected in the current scope', () => {
    const selection = updateSelection(
      { scope: pageA, ids: new Set() },
      pageA,
      new Set(['1'])
    )
    const next = updateSelection(selection, pageA, (prev) =>
      new Set(prev).add('2')
    )
    expect([...selectedIn(next, pageA)]).toEqual(['1', '2'])
  })

  test.each([
    ['page change', pageB],
    ['filter change', filtered],
  ])('%s clears the selection', (_, scope) => {
    const selection = updateSelection(
      { scope: pageA, ids: new Set() },
      pageA,
      new Set(['1'])
    )
    expect(selectedIn(selection, scope).size).toBe(0)
    const next = updateSelection(selection, scope, (prev) =>
      new Set(prev).add('9')
    )
    expect([...selectedIn(next, scope)]).toEqual(['9'])
  })

  test.each([
    'src/features/monitor/oper-log/index.tsx',
    'src/features/monitor/login-log/index.tsx',
    'src/features/system/file/index.tsx',
  ])('%s scopes its selection to the page query', (path) => {
    const source = readFileSync(join(import.meta.dir, '../..', path), 'utf8')
    expect(source).toContain('usePageSelection(JSON.stringify(query))')
  })
})
