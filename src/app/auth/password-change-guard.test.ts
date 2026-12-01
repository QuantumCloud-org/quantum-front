import { QueryClient } from '@tanstack/react-query'
import { createMemoryHistory, createRouter } from '@tanstack/react-router'
import { routeTree } from '@/routeTree.gen'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { useAuthStore } from '@/stores/auth-store'
import { apiClient, refreshClient } from '@/lib/http'
import { reply } from '@/lib/http-test-fixtures'
import { CHANGE_PASSWORD_PATH } from './password-change-guard'

const originalAdapter = apiClient.defaults.adapter
const originalRefreshAdapter = refreshClient.defaults.adapter
const state = () => useAuthStore.getState()
const user = {
  id: '1',
  username: 'admin',
  nickname: '',
  roles: [],
  permissions: [],
  canClearAuditLogs: false,
}
const passwordChangeRequired = {
  code: 40301,
  message: '请先修改初始密码',
  data: null,
}
let refreshes = 0

async function load(target: string) {
  const history = createMemoryHistory({ initialEntries: [target] })
  const router = createRouter({
    routeTree,
    history,
    isServer: false,
    origin: 'https://example.invalid',
    context: { queryClient: new QueryClient() },
  })
  await router.load()
  return history.location.pathname
}

beforeEach(() => {
  state().reset()
  state().setAccessToken('test-token', 'test-session')
  refreshes = 0
  refreshClient.defaults.adapter = (config) => {
    refreshes++
    return reply(config, 401)
  }
})

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  refreshClient.defaults.adapter = originalRefreshAdapter
  state().reset()
})

describe('AC1 forced password change guard', () => {
  test('pwdResetRequired from /auth/info redirects a protected URL to the change page', async () => {
    apiClient.defaults.adapter = (config) =>
      config.url === '/auth/info'
        ? reply(config, 200, { data: { ...user, pwdResetRequired: true } })
        : reply(config, 403, passwordChangeRequired)

    expect(await load('/system/user')).toBe(CHANGE_PASSWORD_PATH)
    expect(state().passwordChangeRequired).toBe(true)
    expect(refreshes).toBe(0)
  })

  test('a required change cannot be bypassed by typing another URL', async () => {
    state().setUser(user)
    state().setPasswordChangeRequired(true)
    apiClient.defaults.adapter = (config) =>
      reply(config, 403, passwordChangeRequired)

    for (const target of ['/', '/settings', '/system/role?page=2']) {
      expect(await load(target)).toBe(CHANGE_PASSWORD_PATH)
    }
    expect(await load(CHANGE_PASSWORD_PATH)).toBe(CHANGE_PASSWORD_PATH)
  })

  test('a mid-session 40301 marks the session and redirects without refreshing', async () => {
    state().setUser(user)
    apiClient.defaults.adapter = (config) =>
      reply(config, 403, passwordChangeRequired)

    expect(await load('/system/user')).toBe(CHANGE_PASSWORD_PATH)
    expect(state().passwordChangeRequired).toBe(true)
    expect(refreshes).toBe(0)
  })

  test('40301 rejects the request and marks the session without a refresh', async () => {
    state().setUser(user)
    apiClient.defaults.adapter = (config) =>
      reply(config, 403, passwordChangeRequired)

    await expect(apiClient.get('/system/user/list')).rejects.toHaveProperty(
      'response.status',
      403
    )
    expect(state().passwordChangeRequired).toBe(true)
    expect(refreshes).toBe(0)
  })

  test('an ordinary 403 leaves the session unmarked', async () => {
    state().setUser(user)
    apiClient.defaults.adapter = (config) =>
      reply(config, 403, { code: 403, message: '没有权限', data: null })

    await expect(apiClient.get('/system/user/list')).rejects.toHaveProperty(
      'response.status',
      403
    )
    expect(state().passwordChangeRequired).toBe(false)
    expect(refreshes).toBe(0)
  })
})
