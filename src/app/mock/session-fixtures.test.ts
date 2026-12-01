import { isSupportedBackendComponent } from '@/app/navigation/page-registry'
import type { BackendMenuRouter } from '@/app/navigation/types'
import { describe, expect, spyOn, test } from 'bun:test'
import {
  findUnpairedRouteComponents,
  MOCK_MENU_ROUTERS,
  warnOnUnpairedMockRoutes,
} from './session-fixtures'

// Pure orphan-detection logic (the core of the F2 pairing-contract guard):
// nested tree traversal + a "is this component registered" predicate.
describe('findUnpairedRouteComponents', () => {
  const supported = (component: string) => component === 'system/user/index'

  test('returns leaf components the predicate does not recognise', () => {
    const routers: BackendMenuRouter[] = [
      { name: 'Ghost', path: 'ghost', component: 'system/ghost/index' },
    ]
    expect(findUnpairedRouteComponents(routers, supported)).toEqual([
      'system/ghost/index',
    ])
  })

  test('traverses nested children and skips group nodes without a component', () => {
    const routers: BackendMenuRouter[] = [
      {
        name: 'System',
        path: '/system',
        component: undefined,
        children: [
          { name: 'User', path: 'user', component: 'system/user/index' }, // paired
          { name: 'Ghost', path: 'ghost', component: 'system/ghost/index' }, // orphan
        ],
      },
    ]
    expect(findUnpairedRouteComponents(routers, supported)).toEqual([
      'system/ghost/index',
    ])
  })

  test('returns [] when every leaf resolves', () => {
    const routers: BackendMenuRouter[] = [
      { name: 'User', path: 'user', component: 'system/user/index' },
    ]
    expect(findUnpairedRouteComponents(routers, supported)).toEqual([])
  })
})

describe('MOCK_MENU_ROUTERS', () => {
  test('every leaf resolves in page-registry', () => {
    expect(
      findUnpairedRouteComponents(
        MOCK_MENU_ROUTERS,
        isSupportedBackendComponent
      )
    ).toEqual([])
  })
})

describe('warnOnUnpairedMockRoutes', () => {
  test('warns once per orphan and dedups repeated calls', () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {})
    // The shipped fixtures are paired, so append an orphan leaf to exercise the
    // warning path. Three calls must produce exactly one warn — the dedup Set
    // suppresses the rest.
    MOCK_MENU_ROUTERS.push({
      name: 'Ghost',
      path: 'ghost',
      component: 'system/ghost/index',
    })
    try {
      warnOnUnpairedMockRoutes()
      warnOnUnpairedMockRoutes()
      warnOnUnpairedMockRoutes()

      expect(spy.mock.calls.length).toBe(1)
      expect(String(spy.mock.calls[0][0])).toContain('system/ghost/index')
    } finally {
      MOCK_MENU_ROUTERS.pop()
      spy.mockRestore()
    }
  })
})
