import { setSessionCacheClearer } from '@/app/auth/session'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { useAuthStore } from '@/stores/auth-store'
import { apiClient } from '@/lib/http'
import { reply } from '@/lib/http-test-fixtures'
import { submitPasswordChange } from './change-password-flow'

const originalAdapter = apiClient.defaults.adapter
const state = () => useAuthStore.getState()
const values = {
  oldPassword: 'old-pass-1',
  newPassword: 'new-pass-1',
  confirmPassword: 'new-pass-1',
}
let signedOut = 0
let cacheCleared = 0
const onSignedOut = () => {
  signedOut++
}

beforeEach(() => {
  state().reset()
  state().setAccessToken('test-token', 'test-session')
  state().setUser({
    id: '1',
    username: 'admin',
    nickname: '',
    roles: [],
    permissions: [],
  })
  state().setPasswordChangeRequired(true)
  signedOut = 0
  cacheCleared = 0
  setSessionCacheClearer(() => {
    cacheCleared++
  })
})

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  setSessionCacheClearer(undefined)
  state().reset()
})

describe('AC3 change password flow', () => {
  test('success sends old and new password, clears the session and goes to sign-in', async () => {
    const requests: unknown[] = []
    apiClient.defaults.adapter = (config) => {
      requests.push([
        config.method,
        config.url,
        JSON.parse(String(config.data)),
      ])
      return reply(config, 200, { code: 200, message: '成功', data: null })
    }

    await expect(submitPasswordChange(values, onSignedOut)).resolves.toBe(
      undefined
    )

    expect(requests).toEqual([
      [
        'put',
        '/system/user/profile/password',
        { oldPassword: 'old-pass-1', newPassword: 'new-pass-1' },
      ],
    ])
    expect(signedOut).toBe(1)
    expect(cacheCleared).toBe(1)
    expect(state().accessToken).toBe('')
    expect(state().user).toBeNull()
    expect(state().passwordChangeRequired).toBe(false)
  })

  test.each([
    [400, { code: 400, message: '旧密码不正确', data: null }],
    [403, { code: 403, message: '账号已锁定', data: null }],
    [409, { code: 409, message: '用户信息已变更，请刷新后重试', data: null }],
  ])(
    'HTTP %d returns the backend message and keeps the session',
    async (status, body) => {
      apiClient.defaults.adapter = (config) => reply(config, status, body)

      await expect(submitPasswordChange(values, onSignedOut)).resolves.toBe(
        body.message
      )

      expect(signedOut).toBe(0)
      expect(state().accessToken).toBe('test-token')
      expect(state().passwordChangeRequired).toBe(true)
    }
  )

  test('the session is already cleared when navigation to sign-in starts', async () => {
    apiClient.defaults.adapter = (config) =>
      reply(config, 200, { code: 200, message: '成功', data: null })
    let seenAtNavigation: { required: boolean; token: string } | undefined
    const navigateToSignIn = () => {
      seenAtNavigation = {
        required: state().passwordChangeRequired,
        token: state().accessToken,
      }
    }

    await submitPasswordChange(values, navigateToSignIn)

    // The authenticated layout redirects to /change-password while the flag is
    // set, which would cancel a navigation to /sign-in started before the reset.
    expect(seenAtNavigation).toEqual({ required: false, token: '' })
  })

  test('a response without a message falls back to a generic error', async () => {
    apiClient.defaults.adapter = (config) => reply(config, 500, null)

    await expect(submitPasswordChange(values, onSignedOut)).resolves.toBe(
      '修改密码失败，请重试'
    )
  })
})
