import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { TableCard } from './table-card'
import { useServerTable } from './use-server-table'

type Row = { id: string; name: string }

function Probe() {
  const table = useServerTable<Row>({
    search: { page: 1, pageSize: 10 },
    navigate: () => {},
    data: [{ id: '1', name: 'Alice' }],
    columns: [{ accessorKey: 'name', header: 'Name' }],
    getRowId: (row) => row.id,
    pageCount: 1,
    total: 1,
    isPageResolved: true,
  })
  return (
    <TableCard table={table} toolbar={<input aria-label='filter' />}>
      <table data-testid='rows' />
    </TableCard>
  )
}

test('TableCard orders filters, scrolling body, then pinned pagination', () => {
  const markup = renderToStaticMarkup(<Probe />)
  const filter = markup.indexOf('aria-label="filter"')
  const body = markup.indexOf('data-testid="rows"')
  const pagination = markup.indexOf('共 1 条')

  expect(filter).toBeGreaterThan(-1)
  expect(body).toBeGreaterThan(filter)
  expect(pagination).toBeGreaterThan(body)
  expect(markup).toContain('min-h-0 flex-1 overflow-auto')
  expect(markup).toContain('border-t')
})
