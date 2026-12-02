import { Outlet, useLocation } from '@tanstack/react-router'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'

const settingsPageMeta = {
  profile: {
    title: '个人资料',
  },
  password: {
    title: '修改密码',
  },
} as const

export function Settings() {
  const pathname = useLocation({ select: (location) => location.pathname })
  const pageMeta = pathname.startsWith('/settings/password')
    ? settingsPageMeta.password
    : settingsPageMeta.profile

  return (
    <>
      {/* ===== Top Heading ===== */}
      <Header>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <PageHeader title={pageMeta.title} />
        <div className='pe-2 pb-10'>
          <Outlet />
        </div>
      </Main>
    </>
  )
}
