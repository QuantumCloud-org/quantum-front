import { isSupportedBackendComponent } from '@/app/navigation/page-registry'
import type { BackendMenuRouter } from '@/app/navigation/types'
import type { AuthUser } from '@/types/auth'

/**
 * Session + menu fixtures for the local demo (`VITE_FEATURE_MOCK=true`).
 *
 * Pairing contract: each `MOCK_MENU_ROUTERS` leaf `component` must resolve in
 * page-registry.tsx and its `meta.permission` must be held by `MOCK_DEMO_USER`,
 * otherwise the dynamic route 404s or 403s.
 *
 * The demo user is deliberately not a super admin: `admin` / `*:*:*` would
 * pass every guard and hide the real permission branches. The permission list
 * is deliberately partial: create and edit stay hidden because
 * `system:role:query` is missing; reset password, import and export are not
 * granted.
 */
export const MOCK_DEMO_USER: AuthUser = {
  id: '900001',
  username: 'demo.user',
  nickname: '演示用户管理员',
  email: 'demo.user@example.com',
  deptName: '综合管理部',
  status: 1,
  roles: ['user-operator'],
  permissions: [
    'system:user:list',
    'system:user:query',
    'system:user:add',
    'system:user:edit',
    'system:user:remove',
    'system:dept:treeselect',
  ],
}

export const MOCK_MENU_ROUTERS: BackendMenuRouter[] = [
  {
    name: 'System',
    path: '/system',
    component: undefined,
    meta: { title: '系统管理', icon: 'Settings' },
    children: [
      {
        name: 'User',
        path: 'user',
        component: 'system/user/index',
        meta: {
          title: '用户管理',
          icon: 'Users',
          permission: 'system:user:list',
        },
      },
    ],
  },
]

function collectRouteComponents(routers: BackendMenuRouter[]): string[] {
  return routers.flatMap((router) =>
    router.children?.length
      ? collectRouteComponents(router.children)
      : router.component
        ? [router.component]
        : []
  )
}

function findUnpairedRouteComponents(
  routers: BackendMenuRouter[],
  isSupported: (component: string) => boolean
): string[] {
  return collectRouteComponents(routers).filter(
    (component) => !isSupported(component)
  )
}

// fetchMenuRouters runs once per consumer; warn once per orphan.
const warnedOrphans = new Set<string>()

/** Dev-only: warns when a fixture `component` no longer resolves, instead of a silent 404. */
export function warnOnUnpairedMockRoutes(): void {
  const orphans = findUnpairedRouteComponents(
    MOCK_MENU_ROUTERS,
    isSupportedBackendComponent
  ).filter((component) => !warnedOrphans.has(component))

  if (orphans.length > 0) {
    orphans.forEach((component) => warnedOrphans.add(component))
    // eslint-disable-next-line no-console
    console.warn(
      `[mock] menu fixture references component(s) not registered in ` +
        `page-registry: ${orphans.join(', ')}. The paired entity module was ` +
        `likely rolled back — regenerate it (scaffold-page-gen) or update ` +
        `src/app/mock/session-fixtures.ts. The demo page will 404 until then.`
    )
  }
}
