import { queryOptions, keepPreviousData, useQuery } from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { queryKeys } from '@/lib/query-keys'
import { type NavigateFn } from '@/hooks/use-table-url-state'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { fetchUsers } from './api'
import { UsersProvider } from './components/users-dialog-context'
import { UsersDialogs } from './components/users-dialogs'
import { UsersPrimaryButtons } from './components/users-primary-buttons'
import { UsersTable } from './components/users-table'
import { userManagementSearchSchema } from './search-schema'

type UserManagementPageProps = {
  search: Record<string, unknown>
  navigate: NavigateFn
}

export function UserManagementPage({
  search,
  navigate,
}: UserManagementPageProps) {
  const parsedSearch = userManagementSearchSchema.parse(search)
  const usersQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.userList(parsedSearch),
      queryFn: ({ signal }) => fetchUsers(parsedSearch, signal),
      placeholderData: keepPreviousData,
    })
  )

  const userPage = usersQuery.data ?? {
    pageNum: parsedSearch.page,
    pageSize: parsedSearch.pageSize,
    total: 0,
    pages: 0,
    records: [],
  }

  return (
    <UsersProvider>
      <Header fixed>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>用户管理</h2>
          </div>
          <UsersPrimaryButtons search={parsedSearch} />
        </div>
        <UsersTable
          data={userPage.records}
          total={userPage.total}
          pageCount={userPage.pages}
          isPageResolved={usersQuery.isSuccess && !usersQuery.isPlaceholderData}
          isLoading={usersQuery.isFetching && !usersQuery.data}
          search={parsedSearch}
          navigate={navigate}
        />
      </Main>

      <UsersDialogs />
    </UsersProvider>
  )
}
