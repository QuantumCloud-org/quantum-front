import { afterEach, beforeEach, expect, test } from 'bun:test'
import { useAuthStore } from '@/stores/auth-store'
import { setAuthFailureHandler } from '@/lib/auth-session-channel'
import { apiClient, refreshAccessToken, refreshClient } from '@/lib/http'
import { reply } from '@/lib/http-test-fixtures'
import { loginByPassword } from './api'

const originalAdapter = apiClient.defaults.adapter
const originalRefreshAdapter = refreshClient.defaults.adapter
const state = () => useAuthStore.getState()

beforeEach(() => {
  state().reset()
  state().setAccessToken('test-old-token', 'test-session')
  setAuthFailureHandler(undefined)
})

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  refreshClient.defaults.adapter = originalRefreshAdapter
  setAuthFailureHandler(undefined)
  state().reset()
})

test('login and refresh share the device ID and read their current response bodies', async () => {
  const command = {
    username: 'test-user',
    password: 'test-password',
    captchaCode: '1234',
    captchaKey: 'test-captcha',
    rememberMe: true,
    deviceId: state().ensureDeviceId(),
  }
  const login = {
    userId: '21',
    username: 'test-user',
    nickname: 'Test',
    accessToken: 'test-login-token',
    sessionId: 'test-session',
    expiresIn: 1800,
    expireTime: '2026-11-18T12:00:00',
  }
  apiClient.defaults.adapter = (config) => {
    expect(config.url).toBe('/auth/login')
    expect(config.headers.get('X-Device-Id')).toBe(command.deviceId)
    expect(config.headers.has('Authorization')).toBe(false)
    return reply(config, 200, { code: 200, data: login })
  }
  refreshClient.defaults.adapter = (config) => {
    expect(config.method).toBe('post')
    expect(config.url).toBe('/auth/refresh')
    expect(config.baseURL).toBe(apiClient.defaults.baseURL)
    expect(config.withCredentials).toBe(true)
    expect(config.data).toBeUndefined()
    expect(config.headers.has('Authorization')).toBe(false)
    expect(config.headers.get('X-Device-Id')).toBe(command.deviceId)
    return reply(
      config,
      200,
      {
        code: 200,
        data: {
          accessToken: 'test-new-token',
          sessionId: 'test-session',
          expiresIn: 1800,
        },
      },
      { Authorization: 'Bearer test-header-token' }
    )
  }

  await expect(loginByPassword(command)).resolves.toEqual(login)
  await expect(refreshAccessToken()).resolves.toBe('test-new-token')
  expect(state().accessToken).toBe('test-new-token')
})
