import { createElement } from 'react'
import { expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { type NavigateFn } from '@/hooks/use-table-url-state'
import { useServerTable } from './use-server-table'

type Row = { id: string; name: string }

const rows: Row[] = [
  { id: '1', name: 'Alice' },
  { id: '2', name: 'Bob' },
]

function renderServerTable(
  search: Record<string, unknown>,
  navigate: NavigateFn
) {
  let table!: ReturnType<typeof useServerTable<Row>>
  function Probe() {
    table = useServerTable({
      search,
      navigate,
      data: rows,
      columns: [{ accessorKey: 'name', header: 'Name' }],
      getRowId: (row) => row.id,
      pageCount: 5,
      total: 42,
      isPageResolved: true,
      columnFilters: [{ columnId: 'name', searchKey: 'name', type: 'string' }],
    })
    return null
  }
  renderToStaticMarkup(createElement(Probe))
  return table
}

test('server table reads page, size and filters from the search state', () => {
  const table = renderServerTable(
    { page: 3, pageSize: 20, name: 'ali' },
    () => {}
  )

  expect(table.state.pagination).toEqual({ pageIndex: 2, pageSize: 20 })
  expect(table.state.columnFilters).toEqual([{ id: 'name', value: 'ali' }])
  expect(table.getPageCount()).toBe(5)
  expect(table.getRowCount()).toBe(42)
  expect(table.getRowModel().rows.map((row) => row.id)).toEqual(['1', '2'])
})

test('server table writes page changes back through navigate', () => {
  const calls: Parameters<NavigateFn>[0][] = []
  const table = renderServerTable({}, (opts) => calls.push(opts))

  table.setPageIndex(3)

  expect(calls).toHaveLength(1)
  const update = calls[0].search
  expect(typeof update).toBe('function')
  if (typeof update === 'function') {
    expect(update({ name: 'ali' })).toEqual({
      name: 'ali',
      page: 4,
      pageSize: undefined,
    })
  }
})

const featuresRoot = join(import.meta.dir, '../../features')

function listSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listSources(path)
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : []
  })
}

test('features build server-paginated lists only through useServerTable', () => {
  const offenders = listSources(featuresRoot).filter((path) =>
    /\buseTable\(|\buseTableUrlState\(|paginationTable/.test(
      readFileSync(path, 'utf8')
    )
  )

  expect(offenders).toEqual([])
  expect(
    existsSync(
      join(featuresRoot, 'system/dict/components/dict-data-pagination.tsx')
    )
  ).toBe(false)
})
