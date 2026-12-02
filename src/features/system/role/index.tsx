import { queryOptions, keepPreviousData, useQuery } from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { queryKeys } from '@/lib/query-keys'
import { type NavigateFn } from '@/hooks/use-table-url-state'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'
import { fetchRoles } from './api'
import { RolesProvider } from './components/roles-dialog-context'
import { RolesDialogs } from './components/roles-dialogs'
import { RolesPrimaryButtons } from './components/roles-primary-buttons'
import { RolesTable } from './components/roles-table'
import { roleManagementSearchSchema } from './search-schema'

type RoleManagementPageProps = {
  search: Record<string, unknown>
  navigate: NavigateFn
}

export function RoleManagementPage({
  search,
  navigate,
}: RoleManagementPageProps) {
  const parsedSearch = roleManagementSearchSchema.parse(search)
  const rolesQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.roleList(parsedSearch),
      queryFn: ({ signal }) => fetchRoles(parsedSearch, signal),
      placeholderData: keepPreviousData,
    })
  )

  const rolePage = rolesQuery.data ?? {
    pageNum: parsedSearch.page,
    pageSize: parsedSearch.pageSize,
    total: 0,
    pages: 0,
    records: [],
  }

  return (
    <RolesProvider>
      <Header fixed>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed>
        <PageHeader title='角色管理' actions={<RolesPrimaryButtons />} />
        <RolesTable
          data={rolePage.records}
          total={rolePage.total}
          pageCount={rolePage.pages}
          isPageResolved={rolesQuery.isSuccess && !rolesQuery.isPlaceholderData}
          isLoading={rolesQuery.isFetching && !rolesQuery.data}
          search={parsedSearch}
          navigate={navigate}
        />
      </Main>

      <RolesDialogs />
    </RolesProvider>
  )
}
