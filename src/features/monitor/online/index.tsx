import { useDeferredValue, useState } from 'react'
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { Building2, Monitor, RefreshCw, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api-error'
import { queryKeys } from '@/lib/query-keys'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { SelectionBulkActions } from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Panel } from '@/components/panel'
import { Search } from '@/components/search'
import { useOnlineAccess } from './access'
import { fetchOnlineUsers, forceLogoutByTokenId } from './api'
import { OnlineFilters } from './components/online-filters'
import { OnlineLogoutDialog } from './components/online-logout-dialog'
import { OnlineTable } from './components/online-table'
import {
  buildOnlineOverview,
  defaultOnlineUserFilters,
  filterOnlineUsers,
  hasOnlineUserFilters,
  type OnlineUser,
  type OnlineUserFilters,
} from './model'

function OverviewCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string
  value: string | number
  description?: string
  icon: typeof Users
}) {
  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        <Icon className='size-4 text-muted-foreground' />
      </CardHeader>
      <CardContent className='space-y-1'>
        <div className='text-2xl font-semibold tracking-tight'>{value}</div>
        {description ? (
          <p className='text-xs text-muted-foreground'>{description}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function OnlineUserPage() {
  const queryClient = useQueryClient()
  const { canForceLogout } = useOnlineAccess()
  const [filters, setFilters] = useState<OnlineUserFilters>(
    defaultOnlineUserFilters
  )
  const deferredFilters = useDeferredValue(filters)
  const [selectedTokenIds, setSelectedTokenIds] = useState<Set<string>>(
    new Set()
  )
  const [logoutTarget, setLogoutTarget] = useState<OnlineUser | null>(null)
  const [bulkTargets, setBulkTargets] = useState<OnlineUser[] | null>(null)

  const usersQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.onlineList(),
      queryFn: fetchOnlineUsers,
    })
  )

  const logoutMutation = useMutation({
    mutationFn: async (tokenIds: string[]) => {
      const results = await Promise.allSettled(
        tokenIds.map(forceLogoutByTokenId)
      )
      const failedIds = new Set(
        tokenIds.filter((_, index) => results[index].status === 'rejected')
      )
      return failedIds
    },
    onSuccess: async (failedIds, tokenIds) => {
      const successCount = tokenIds.length - failedIds.size
      if (successCount > 0) toast.success(`已强制下线 ${successCount} 个会话`)
      if (failedIds.size > 0)
        toast.error(`${failedIds.size} 个会话下线失败，可以重试`)

      setSelectedTokenIds(failedIds)
      setLogoutTarget((target) =>
        target && failedIds.has(target.tokenId) ? target : null
      )
      setBulkTargets((targets) => {
        const remaining = targets?.filter((target) =>
          failedIds.has(target.tokenId)
        )
        return remaining?.length ? remaining : null
      })
      await queryClient.invalidateQueries({ queryKey: queryKeys.online() })
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, '强制下线失败'))
    },
  })

  const users = usersQuery.data ?? []
  const filteredUsers = filterOnlineUsers(users, deferredFilters)
  const overview = buildOnlineOverview(filteredUsers)
  const hasFilters = hasOnlineUserFilters(filters)
  const selectedUsers = filteredUsers.filter((user) =>
    selectedTokenIds.has(user.tokenId)
  )
  const allSelected =
    selectedUsers.length > 0 && selectedUsers.length === filteredUsers.length
  const someSelected = selectedUsers.length > 0 && !allSelected

  function updateFilter<K extends keyof OnlineUserFilters>(
    key: K,
    value: OnlineUserFilters[K]
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  function resetFilters() {
    setFilters(defaultOnlineUserFilters)
    setSelectedTokenIds(new Set())
  }

  function toggleSelectAll(checked: boolean) {
    if (!checked) {
      setSelectedTokenIds(new Set())
      return
    }

    setSelectedTokenIds(new Set(filteredUsers.map((user) => user.tokenId)))
  }

  function toggleSelect(tokenId: string) {
    setSelectedTokenIds((prev) => {
      const next = new Set(prev)
      if (next.has(tokenId)) {
        next.delete(tokenId)
      } else {
        next.add(tokenId)
      }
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
          title='在线用户'
          actions={
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                void usersQuery.refetch()
              }}
              disabled={usersQuery.isFetching}
            >
              <RefreshCw
                className={usersQuery.isFetching ? 'animate-spin' : undefined}
              />
              刷新数据
            </Button>
          }
        />

        {usersQuery.error ? (
          <Alert variant='destructive'>
            <AlertTitle>在线用户加载失败</AlertTitle>
            <AlertDescription>
              {getApiErrorMessage(usersQuery.error, '请稍后重试')}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-4'>
          <OverviewCard title='在线会话' value={overview.total} icon={Users} />
          <OverviewCard
            title='覆盖部门'
            value={overview.departmentCount}
            icon={Building2}
          />
          <OverviewCard
            title='主力浏览器'
            value={overview.topBrowser?.label ?? '-'}
            description={
              overview.topBrowser
                ? `共 ${overview.topBrowser.value} 个会话`
                : '暂无浏览器信息'
            }
            icon={Monitor}
          />
          <OverviewCard
            title='主力系统'
            value={overview.topOs?.label ?? '-'}
            description={
              overview.topOs
                ? `共 ${overview.topOs.value} 个会话`
                : '暂无系统信息'
            }
            icon={Users}
          />
        </div>

        <Panel
          title='会话列表'
          toolbar={
            <OnlineFilters
              filters={filters}
              hasFilters={hasFilters}
              updateFilter={updateFilter}
              resetFilters={resetFilters}
            />
          }
          bodyClassName='p-0'
        >
          <OnlineTable
            filteredUsers={filteredUsers}
            isLoading={usersQuery.isLoading}
            hasFilters={hasFilters}
            canForceLogout={canForceLogout}
            selectedTokenIds={selectedTokenIds}
            allSelected={allSelected}
            someSelected={someSelected}
            toggleSelectAll={toggleSelectAll}
            toggleSelect={toggleSelect}
            setLogoutTarget={setLogoutTarget}
          />
        </Panel>
      </Main>

      {canForceLogout ? (
        <SelectionBulkActions
          selectedCount={selectedUsers.length}
          entityName='在线会话'
          onClearSelection={() => setSelectedTokenIds(new Set())}
        >
          <Button
            type='button'
            size='sm'
            variant='destructive'
            onClick={() => setBulkTargets(selectedUsers)}
          >
            <Trash2 className='size-4' />
            批量强退
          </Button>
        </SelectionBulkActions>
      ) : null}

      <OnlineLogoutDialog
        target={logoutTarget}
        isLoading={logoutMutation.isPending}
        onClose={() => setLogoutTarget(null)}
        onConfirm={(tokenId) => logoutMutation.mutate([tokenId])}
      />

      <ConfirmDialog
        open={bulkTargets !== null}
        onOpenChange={(open) => {
          if (!open) setBulkTargets(null)
        }}
        title='确认批量强制下线'
        desc={`将强制终止 ${bulkTargets?.length ?? 0} 个会话：${bulkTargets?.map((user) => user.username).join('、') ?? ''}。`}
        destructive
        confirmText='确认批量强退'
        isLoading={logoutMutation.isPending}
        handleConfirm={() => {
          if (bulkTargets && !logoutMutation.isPending) {
            logoutMutation.mutate(bulkTargets.map((target) => target.tokenId))
          }
        }}
      />
    </>
  )
}
