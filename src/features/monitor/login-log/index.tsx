import { useState } from 'react'
import {
  queryOptions,
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { getApiErrorMessage } from '@/lib/api-error'
import { queryKeys } from '@/lib/query-keys'
import { usePageSelection } from '@/hooks/use-page-selection'
import { type NavigateFn } from '@/hooks/use-table-url-state'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { TableCard } from '@/components/data-table'
import { useServerTable } from '@/components/data-table/use-server-table'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'
import { LogBulkActions, LogPageActions } from '@/features/monitor/log-actions'
import { getLogCleanError, logCleanAccess } from '@/features/monitor/log-clean'
import { useLoginLogAccess } from './access'
import { cleanLoginLog, deleteLoginLogs, fetchLoginLogPage } from './api'
import {
  LoginLogSearchForm,
  type LoginLogSearchFormState,
} from './components/login-log-search-form'
import { LoginLogTable } from './components/login-log-table'
import { type LoginLog } from './model'
import { loginLogSearchSchema, type LoginLogSearchState } from './search-schema'

type Props = {
  search: Record<string, unknown>
  navigate: NavigateFn
}

export function LoginLogPage({ search, navigate }: Props) {
  const parsed = loginLogSearchSchema.parse(search)
  const queryClient = useQueryClient()
  const { canRemoveLogs } = useLoginLogAccess()
  const canCleanLogs = useAuthStore((state) => logCleanAccess(state.user))

  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [cleanOpen, setCleanOpen] = useState(false)

  const [localFilters, setLocalFilters] = useState<LoginLogSearchFormState>({
    username: parsed.username ?? '',
    ipaddr: parsed.ipaddr ?? '',
    status: parsed.status !== undefined ? String(parsed.status) : '',
    beginTime: parsed.beginTime ?? '',
    endTime: parsed.endTime ?? '',
  })

  const filterSource = JSON.stringify([
    parsed.beginTime,
    parsed.endTime,
    parsed.ipaddr,
    parsed.status,
    parsed.username,
  ])
  const [previousFilterSource, setPreviousFilterSource] = useState(filterSource)
  if (previousFilterSource !== filterSource) {
    setPreviousFilterSource(filterSource)
    setLocalFilters({
      username: parsed.username ?? '',
      ipaddr: parsed.ipaddr ?? '',
      status: parsed.status !== undefined ? String(parsed.status) : '',
      beginTime: parsed.beginTime ?? '',
      endTime: parsed.endTime ?? '',
    })
  }

  const query = {
    pageNum: parsed.page ?? 1,
    pageSize: parsed.pageSize ?? 10,
    username: parsed.username,
    ipaddr: parsed.ipaddr,
    status: parsed.status,
    beginTime: parsed.beginTime,
    endTime: parsed.endTime,
  }
  const [selectedIds, setSelectedIds] = usePageSelection(JSON.stringify(query))

  const logsQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.loginLogPage(query),
      queryFn: () => fetchLoginLogPage(query),
      placeholderData: keepPreviousData,
    })
  )

  const deleteMutation = useMutation({
    mutationFn: (ids: string[]) => deleteLoginLogs(ids),
    onSuccess: async () => {
      toast.success('删除成功')
      setSelectedIds(new Set())
      await queryClient.invalidateQueries({ queryKey: queryKeys.loginLog() })
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, '删除失败')
      toast.error(message)
    },
  })

  const cleanMutation = useMutation({
    mutationFn: () => cleanLoginLog(),
    onSuccess: async () => {
      toast.success('已清空登录日志')
      setSelectedIds(new Set())
      await queryClient.invalidateQueries({ queryKey: queryKeys.loginLog() })
    },
    onError: (err) => {
      toast.error(getLogCleanError(err))
    },
  })

  const page = logsQuery.data ?? {
    pageNum: query.pageNum,
    pageSize: query.pageSize,
    total: 0,
    pages: 0,
    records: [] as LoginLog[],
  }

  const table = useServerTable({
    search: parsed,
    navigate,
    data: page.records,
    pageCount: page.pages,
    total: page.total,
    isPageResolved: logsQuery.isSuccess && !logsQuery.isPlaceholderData,
  })

  function updateSearch(next: Partial<LoginLogSearchState>) {
    navigate({
      search: (prev) => ({ ...prev, ...next }),
      replace: true,
      viewTransition: false,
    })
  }

  function applyFilters() {
    updateSearch({
      username: localFilters.username || undefined,
      ipaddr: localFilters.ipaddr || undefined,
      status:
        localFilters.status === '' ? undefined : Number(localFilters.status),
      beginTime: localFilters.beginTime || undefined,
      endTime: localFilters.endTime || undefined,
      page: 1,
    })
  }

  function resetFilters() {
    setLocalFilters({
      username: '',
      ipaddr: '',
      status: '',
      beginTime: '',
      endTime: '',
    })
    updateSearch({
      username: undefined,
      ipaddr: undefined,
      status: undefined,
      beginTime: undefined,
      endTime: undefined,
      page: 1,
    })
  }

  function toggleSelectAll(checked: boolean) {
    if (!checked) {
      setSelectedIds(new Set())
      return
    }
    setSelectedIds(new Set(page.records.map((l) => l.infoId)))
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <>
      <Header fixed>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed>
        <PageHeader
          title='登录日志'
          actions={
            <LogPageActions
              isRefreshing={logsQuery.isFetching}
              onRefresh={() => {
                void logsQuery.refetch()
              }}
              onClean={canCleanLogs ? () => setCleanOpen(true) : undefined}
            />
          }
        />

        <TableCard
          table={table}
          toolbar={
            <LoginLogSearchForm
              value={localFilters}
              onChange={setLocalFilters}
              onSubmit={applyFilters}
              onReset={resetFilters}
            />
          }
        >
          <LoginLogTable
            records={page.records}
            selectedIds={selectedIds}
            isLoading={logsQuery.isLoading}
            allowSelection={canRemoveLogs}
            selectionDisabled={logsQuery.isPlaceholderData}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelect={toggleSelect}
          />

          {canRemoveLogs ? (
            <LogBulkActions
              entityName='登录日志'
              selectedCount={selectedIds.size}
              onClearSelection={() => setSelectedIds(new Set())}
              onDelete={() => setBulkDeleteOpen(true)}
            />
          ) : null}
        </TableCard>
      </Main>

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title='批量删除登录日志'
        desc={`确定删除选中的 ${selectedIds.size} 条日志吗?此操作不可撤销。`}
        confirmText='删除'
        destructive
        isLoading={deleteMutation.isPending}
        disabled={!canRemoveLogs || selectedIds.size === 0}
        handleConfirm={() => {
          deleteMutation.mutate(Array.from(selectedIds), {
            onSuccess: () => setBulkDeleteOpen(false),
          })
        }}
      />

      <ConfirmDialog
        open={canCleanLogs && cleanOpen}
        onOpenChange={setCleanOpen}
        title='清空登录日志'
        desc={`确定清空全部 ${page.total} 条登录日志吗?此操作不可撤销。`}
        confirmText='清空'
        destructive
        isLoading={cleanMutation.isPending}
        disabled={!canCleanLogs}
        handleConfirm={() => {
          cleanMutation.mutate(undefined, {
            onSuccess: () => setCleanOpen(false),
          })
        }}
      />
    </>
  )
}
