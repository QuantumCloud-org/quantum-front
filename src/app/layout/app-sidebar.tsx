import { useNavigation } from '@/app/navigation/use-navigation'
import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { AppTitle } from '@/components/layout/app-title'
import { NavUser } from '@/components/layout/nav-user'
import { NavGroup } from './nav-group'

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  const { navGroups, user } = useNavigation()

  return (
    <Sidebar
      collapsible={collapsible}
      variant={variant}
      className='[view-transition-name:app-sidebar]'
    >
      <SidebarHeader>
        <AppTitle />
      </SidebarHeader>
      <SidebarContent className='gap-0.5 pb-1'>
        {navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
