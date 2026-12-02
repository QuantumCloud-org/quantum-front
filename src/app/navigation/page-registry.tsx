// Lazy pages live beside their lookup helpers on purpose; the cost is no fast
// refresh for this file.
/* eslint-disable react-refresh/only-export-components */
import { lazy } from 'react'
import { type NavigateFn } from '@/hooks/use-table-url-state'

// Lazy on purpose: the app shell reaches this registry (via the command menu),
// so static imports would put every feature page into the first-paint preload.
// Route-level code splitting does not help since pages resolve through this map.
const CacheMonitorPage = lazy(() =>
  import('@/features/monitor/cache').then((m) => ({
    default: m.CacheMonitorPage,
  }))
)
const LoginLogPage = lazy(() =>
  import('@/features/monitor/login-log').then((m) => ({
    default: m.LoginLogPage,
  }))
)
const OperLogPage = lazy(() =>
  import('@/features/monitor/oper-log').then((m) => ({
    default: m.OperLogPage,
  }))
)
const OnlineUserPage = lazy(() =>
  import('@/features/monitor/online').then((m) => ({
    default: m.OnlineUserPage,
  }))
)
const ServerMonitorPage = lazy(() =>
  import('@/features/monitor/server').then((m) => ({
    default: m.ServerMonitorPage,
  }))
)
const DepartmentManagementPage = lazy(() =>
  import('@/features/system/dept').then((m) => ({
    default: m.DepartmentManagementPage,
  }))
)
const DictManagementPage = lazy(() =>
  import('@/features/system/dict').then((m) => ({
    default: m.DictManagementPage,
  }))
)
const FileManagementPage = lazy(() =>
  import('@/features/system/file').then((m) => ({
    default: m.FileManagementPage,
  }))
)
const MenuManagementPage = lazy(() =>
  import('@/features/system/menu').then((m) => ({
    default: m.MenuManagementPage,
  }))
)
const RoleManagementPage = lazy(() =>
  import('@/features/system/role').then((m) => ({
    default: m.RoleManagementPage,
  }))
)
const UserManagementPage = lazy(() =>
  import('@/features/system/user').then((m) => ({
    default: m.UserManagementPage,
  }))
)

type BackendPageProps = {
  search: Record<string, unknown>
  navigate: NavigateFn
}

type BackendPageDefinition = {
  backendComponent: string
  fullPath: string
  render: (props: BackendPageProps) => React.JSX.Element
}

const backendPageDefinitions: BackendPageDefinition[] = [
  {
    backendComponent: 'system/user/index',
    fullPath: '/system/user',
    render: (props) => <UserManagementPage {...props} />,
  },
  {
    backendComponent: 'system/role/index',
    fullPath: '/system/role',
    render: (props) => <RoleManagementPage {...props} />,
  },
  {
    backendComponent: 'system/menu/index',
    fullPath: '/system/menu',
    render: () => <MenuManagementPage />,
  },
  {
    backendComponent: 'system/dept/index',
    fullPath: '/system/dept',
    render: () => <DepartmentManagementPage />,
  },
  {
    backendComponent: 'system/dict/index',
    fullPath: '/system/dict',
    render: () => <DictManagementPage />,
  },
  {
    backendComponent: 'system/file/index',
    fullPath: '/system/file',
    render: (props) => <FileManagementPage {...props} />,
  },
  {
    backendComponent: 'monitor/online/index',
    fullPath: '/monitor/online',
    render: () => <OnlineUserPage />,
  },
  {
    backendComponent: 'monitor/operlog/index',
    fullPath: '/monitor/operlog',
    render: (props) => <OperLogPage {...props} />,
  },
  {
    backendComponent: 'monitor/loginlog/index',
    fullPath: '/monitor/loginlog',
    render: (props) => <LoginLogPage {...props} />,
  },
  {
    backendComponent: 'monitor/server/index',
    fullPath: '/monitor/server',
    render: () => <ServerMonitorPage />,
  },
  {
    backendComponent: 'monitor/cache/index',
    fullPath: '/monitor/cache',
    render: () => <CacheMonitorPage />,
  },
]

const pageDefinitionByComponent = new Map(
  backendPageDefinitions.map((definition) => [
    definition.backendComponent,
    definition,
  ])
)

const pageDefinitionByPath = new Map(
  backendPageDefinitions.map((definition) => [definition.fullPath, definition])
)

export function getBackendPageByComponent(component?: string | null) {
  return component ? pageDefinitionByComponent.get(component) : undefined
}

export function getBackendPageByPath(pathname: string) {
  return pageDefinitionByPath.get(pathname)
}

export function isSupportedBackendComponent(component?: string | null) {
  return Boolean(getBackendPageByComponent(component))
}
