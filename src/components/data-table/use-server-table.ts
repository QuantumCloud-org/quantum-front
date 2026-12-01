import { useEffect } from 'react'
import {
  type ColumnDef,
  type RowData,
  type TableOptions,
  useTable,
} from '@tanstack/react-table'
import { type NavigateFn, useTableUrlState } from '@/hooks/use-table-url-state'
import {
  serverTableFeatures,
  type ServerTableFeatures,
} from './server-table-features'

type ColumnFilterConfig = NonNullable<
  Parameters<typeof useTableUrlState>[0]['columnFilters']
>

type ServerTableOptions<TData extends RowData> = Omit<
  TableOptions<ServerTableFeatures, TData>,
  | 'features'
  | 'columns'
  | 'manualPagination'
  | 'manualFiltering'
  | 'pageCount'
  | 'rowCount'
  | 'onPaginationChange'
  | 'onColumnFiltersChange'
> & {
  search: Record<string, unknown>
  navigate: NavigateFn
  columns?: ColumnDef<ServerTableFeatures, TData>[]
  pageCount: number
  total: number
  /** Gates the out-of-range page reset until the current page is loaded. */
  isPageResolved: boolean
  columnFilters?: ColumnFilterConfig
}

const noColumns: ColumnDef<ServerTableFeatures, RowData>[] = []

/**
 * Server-paginated table whose page, page size and column filters live in
 * the search state; out-of-range pages snap back to the last page.
 */
export function useServerTable<TData extends RowData>({
  search,
  navigate,
  columns,
  pageCount,
  total,
  isPageResolved,
  columnFilters: columnFiltersConfig,
  state,
  ...options
}: ServerTableOptions<TData>) {
  const {
    columnFilters,
    onColumnFiltersChange,
    pagination,
    onPaginationChange,
    ensurePageInRange,
  } = useTableUrlState({
    search,
    navigate,
    pagination: { defaultPage: 1, defaultPageSize: 10 },
    globalFilter: { enabled: false },
    columnFilters: columnFiltersConfig,
  })
  const resolvedPageCount = Math.max(pageCount, 1)

  const table = useTable({
    ...options,
    features: serverTableFeatures,
    // An empty list holds no column reading TData, so it fits any row type.
    columns: columns ?? (noColumns as ColumnDef<ServerTableFeatures, TData>[]),
    state: { ...state, pagination, columnFilters },
    manualPagination: true,
    manualFiltering: true,
    pageCount: resolvedPageCount,
    rowCount: total,
    onPaginationChange,
    onColumnFiltersChange,
  })

  useEffect(() => {
    if (isPageResolved)
      ensurePageInRange(resolvedPageCount, { resetTo: 'last' })
  }, [resolvedPageCount, ensurePageInRange, isPageResolved])

  return table
}
