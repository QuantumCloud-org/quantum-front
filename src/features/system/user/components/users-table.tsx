import { useMemo, useState } from 'react'
import {
  type ColumnVisibilityState,
  type RowSelectionState,
  flexRender,
} from '@tanstack/react-table'
import { useAuthStore } from '@/stores/auth-store'
import { queryKeys } from '@/lib/query-keys'
import { cn } from '@/lib/utils'
import { type NavigateFn } from '@/hooks/use-table-url-state'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DataTablePagination, DataTableToolbar } from '@/components/data-table'
import { DataTableBulkDelete } from '@/components/data-table/bulk-delete'
import { useServerTable } from '@/components/data-table/use-server-table'
import { deleteUsers } from '../api'
import { userSexOptions, userStatuses } from '../data/data'
import { type User } from '../data/schema'
import { type UserManagementSearchState } from '../search-schema'
import { canSelectSystemUser } from '../user-guards'
import { getUserManagementAccess } from '../user-management-access'
import { getUsersColumns } from './users-columns'

const columnFiltersConfig = [
  { columnId: 'username', searchKey: 'username', type: 'string' },
  { columnId: 'nickname', searchKey: 'nickname', type: 'string' },
  { columnId: 'email', searchKey: 'email', type: 'string' },
  { columnId: 'phone', searchKey: 'phone', type: 'string' },
  { columnId: 'sex', searchKey: 'sex', type: 'array' },
  { columnId: 'status', searchKey: 'status', type: 'array' },
] satisfies NonNullable<Parameters<typeof useServerTable>[0]['columnFilters']>

type DataTableProps = {
  data: User[]
  search: UserManagementSearchState
  navigate: NavigateFn
  pageCount: number
  total: number
  isLoading: boolean
  isPageResolved: boolean
}

export function UsersTable({
  data,
  search,
  navigate,
  pageCount,
  total,
  isLoading,
  isPageResolved,
}: DataTableProps) {
  const authUser = useAuthStore((state) => state.user)
  const { canBulkDeleteUsers, hasRowActions } =
    getUserManagementAccess(authUser)
  const columns = useMemo(
    () =>
      getUsersColumns({
        enableBulkActions: canBulkDeleteUsers,
        enableRowActions: hasRowActions,
      }),
    [canBulkDeleteUsers, hasRowActions]
  )

  const selectionScope = JSON.stringify(search)
  const [selection, setSelection] = useState<{
    data: User[]
    scope: string
    rows: RowSelectionState
  }>({ data, scope: selectionScope, rows: {} })
  const selectionIsCurrent =
    selection.data === data && selection.scope === selectionScope
  if (!selectionIsCurrent)
    setSelection({ data, scope: selectionScope, rows: {} })
  const rowSelection =
    selectionIsCurrent && isPageResolved ? selection.rows : {}

  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({})

  const table = useServerTable({
    search,
    navigate,
    columnFilters: columnFiltersConfig,
    data,
    columns,
    getRowId: (row) => row.id,
    state: {
      rowSelection,
      columnVisibility,
    },
    pageCount,
    total,
    isPageResolved,
    enableRowSelection: (row) =>
      isPageResolved && canBulkDeleteUsers && canSelectSystemUser(row.original),
    onRowSelectionChange: (update) => {
      if (!isPageResolved) return
      setSelection({
        data,
        scope: selectionScope,
        rows: typeof update === 'function' ? update(rowSelection) : update,
      })
    },
    onColumnVisibilityChange: setColumnVisibility,
  })

  return (
    <div
      className={cn(
        'max-sm:has-[div[role="toolbar"]]:mb-16',
        'flex flex-1 flex-col gap-4'
      )}
    >
      <DataTableToolbar
        table={table}
        searches={[
          {
            columnId: 'username',
            placeholder: '按用户名检索...',
          },
          {
            columnId: 'nickname',
            placeholder: '按昵称检索...',
          },
          {
            columnId: 'email',
            placeholder: '按邮箱检索...',
          },
          {
            columnId: 'phone',
            placeholder: '按手机号检索...',
          },
        ]}
        filters={[
          {
            columnId: 'sex',
            title: '性别',
            options: userSexOptions.map(({ label, value, icon }) => ({
              label,
              value,
              icon,
            })),
          },
          {
            columnId: 'status',
            title: '状态',
            options: userStatuses.map((status) => ({ ...status })),
          },
        ]}
      />
      <div className='overflow-hidden rounded-md border'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className='group/row'>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    className={cn(
                      'bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted',
                      header.column.columnDef.meta?.className,
                      header.column.columnDef.meta?.thClassName
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center text-muted-foreground'
                >
                  用户数据加载中...
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className='group/row'
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        'bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted',
                        cell.column.columnDef.meta?.className,
                        cell.column.columnDef.meta?.tdClassName
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center'
                >
                  暂无结果。
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} className='mt-auto' />
      {canBulkDeleteUsers && (
        <DataTableBulkDelete
          table={table}
          entityName='用户'
          getTargetName={(row) => row.username}
          deleteRows={deleteUsers}
          listQueryKey={queryKeys.userList()}
          warning='此操作无法撤销。'
        />
      )}
    </div>
  )
}
