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
import { useOperLogAccess } from './access'
import {
  cleanOperLog,
  deleteOperLogs,
  fetchOperLogDetail,
  fetchOperLogPage,
} from './api'
import { OperLogDetailDrawer } from './components/oper-log-detail-drawer'
import {
  OperLogSearchForm,
  type OperLogSearchFormState,
} from './components/oper-log-search-form'
import { OperLogTable } from './components/oper-log-table'
import { type OperLog } from './model'
import { fromOperLogSearchForm, toOperLogSearchForm } from './search-form-state'
import { operLogSearchSchema, type OperLogSearchState } from './search-schema'

type Props = {
  search: Record<string, unknown>
  navigate: NavigateFn
}

export function OperLogPage({ search, navigate }: Props) {
  const parsed = operLogSearchSchema.parse(search)
  const queryClient = useQueryClient()
  const { canQueryDetail, canRemoveLogs } = useOperLogAccess()
  const canCleanLogs = useAuthStore((state) => logCleanAccess(state.user))

  const [detailLog, setDetailLog] = useState<OperLog | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [cleanOpen, setCleanOpen] = useState(false)

  const [localFilters, setLocalFilters] = useState<OperLogSearchFormState>(() =>
    toOperLogSearchForm(parsed)
  )

  const filterSource = JSON.stringify([
    parsed.beginTime,
    parsed.businessType,
    parsed.endTime,
    parsed.operName,
    parsed.status,
    parsed.title,
  ])
  const [previousFilterSource, setPreviousFilterSource] = useState(filterSource)
  if (previousFilterSource !== filterSource) {
    setPreviousFilterSource(filterSource)
    setLocalFilters(toOperLogSearchForm(parsed))
  }

  const query = {
    pageNum: parsed.page ?? 1,
    pageSize: parsed.pageSize ?? 10,
    title: parsed.title,
    operName: parsed.operName,
    businessType: parsed.businessType,
    status: parsed.status,
    beginTime: parsed.beginTime,
    endTime: parsed.endTime,
  }
  const [selectedIds, setSelectedIds] = usePageSelection(JSON.stringify(query))

  const logsQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.operLogPage(query),
      queryFn: () => fetchOperLogPage(query),
      placeholderData: keepPreviousData,
    })
  )

  const deleteMutation = useMutation({
    mutationFn: (ids: string[]) => deleteOperLogs(ids),
    onSuccess: async () => {
      toast.success('删除成功')
      setSelectedIds(new Set())
      await queryClient.invalidateQueries({ queryKey: queryKeys.operLog() })
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, '删除失败')
      toast.error(message)
    },
  })

  const cleanMutation = useMutation({
    mutationFn: () => cleanOperLog(),
    onSuccess: async () => {
      toast.success('已清空操作日志')
      setSelectedIds(new Set())
      await queryClient.invalidateQueries({ queryKey: queryKeys.operLog() })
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
    records: [] as OperLog[],
  }

  const table = useServerTable({
    search: parsed,
    navigate,
    data: page.records,
    pageCount: page.pages,
    total: page.total,
    isPageResolved: logsQuery.isSuccess && !logsQuery.isPlaceholderData,
  })

  function updateSearch(next: Partial<OperLogSearchState>) {
    navigate({
      search: (prev) => ({ ...prev, ...next }),
      replace: true,
      viewTransition: false,
    })
  }

  function applyFilters() {
    updateSearch({ ...fromOperLogSearchForm(localFilters), page: 1 })
  }

  function resetFilters() {
    setLocalFilters(toOperLogSearchForm({}))
    updateSearch({
      ...fromOperLogSearchForm(toOperLogSearchForm({})),
      page: 1,
    })
  }

  function toggleSelectAll(checked: boolean) {
    if (!checked) {
      setSelectedIds(new Set())
      return
    }
    setSelectedIds(new Set(page.records.map((l) => l.operId)))
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleShowDetail(logId: string) {
    try {
      const detail = await fetchOperLogDetail(logId)
      setDetailLog(detail)
      setDetailOpen(true)
    } catch {
      toast.error('详情加载失败')
    }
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
          title='操作日志'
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
            <OperLogSearchForm
              value={localFilters}
              onChange={setLocalFilters}
              onSubmit={applyFilters}
              onReset={resetFilters}
            />
          }
        >
          <OperLogTable
            records={page.records}
            selectedIds={selectedIds}
            isLoading={logsQuery.isLoading}
            allowSelection={canRemoveLogs}
            selectionDisabled={logsQuery.isPlaceholderData}
            canShowDetail={canQueryDetail}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelect={toggleSelect}
            onShowDetail={(item) => {
              void handleShowDetail(item)
            }}
          />

          {canRemoveLogs ? (
            <LogBulkActions
              entityName='操作日志'
              selectedCount={selectedIds.size}
              onClearSelection={() => setSelectedIds(new Set())}
              onDelete={() => setBulkDeleteOpen(true)}
            />
          ) : null}
        </TableCard>
      </Main>

      <OperLogDetailDrawer
        log={detailLog}
        open={detailOpen}
        onOpenChange={(next) => {
          setDetailOpen(next)
          if (!next) setDetailLog(null)
        }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title='批量删除操作日志'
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
        title='清空操作日志'
        desc={`确定清空全部 ${page.total} 条操作日志吗?此操作不可撤销。`}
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
