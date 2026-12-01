import { createElement } from 'react'
import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { type NavigateFn, useTableUrlState } from './use-table-url-state'

function renderTableUrlState(navigate: NavigateFn) {
  let state!: ReturnType<typeof useTableUrlState>
  function Probe() {
    state = useTableUrlState({
      search: { page: 3, filter: 'a', status: ['active'] },
      navigate,
      columnFilters: [
        { columnId: 'status', searchKey: 'status', type: 'array' },
      ],
    })
    return null
  }
  renderToStaticMarkup(createElement(Probe))
  return state
}

test('table URL updates never start a view transition', () => {
  const calls: Parameters<NavigateFn>[0][] = []
  const state = renderTableUrlState((opts) => calls.push(opts))

  state.onPaginationChange({ pageIndex: 3, pageSize: 20 })
  state.onGlobalFilterChange?.('b')
  state.onColumnFiltersChange([{ id: 'status', value: ['inactive'] }])
  state.ensurePageInRange(1)

  expect(calls).toHaveLength(4)
  for (const call of calls) expect(call.viewTransition).toBe(false)
})
