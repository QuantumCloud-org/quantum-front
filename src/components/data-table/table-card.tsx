import { type ReactTable, type RowData } from '@tanstack/react-table'
import { Panel, type PanelProps } from '@/components/panel'
import { DataTablePagination } from './pagination'
import { type ServerTableFeatures } from './server-table-features'

type TableCardProps<TData extends RowData> = Omit<
  PanelProps,
  'footer' | 'className' | 'bodyClassName'
> & {
  table: ReactTable<ServerTableFeatures, TData>
}

/**
 * Panel for a paginated table: filters on top, the table body scrolls, and
 * pagination is pinned to the card bottom so short pages leave the gap above
 * it. The only place feature pages get DataTablePagination from.
 */
export function TableCard<TData extends RowData>({
  table,
  ...panelProps
}: TableCardProps<TData>) {
  return (
    <Panel
      {...panelProps}
      // The fixed bulk-action bar would cover the pagination on small screens
      className='max-sm:has-[div[role="toolbar"]]:mb-16'
      bodyClassName='p-0'
      footer={<DataTablePagination table={table} />}
    />
  )
}
