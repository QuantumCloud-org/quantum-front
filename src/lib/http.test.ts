import axios, { AxiosError, isCancel, type AxiosAdapter } from 'axios'
import type { ApiResult } from '@/types/api'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { useAuthStore } from '@/stores/auth-store'
import { getApiErrorMessage } from './api-error'
import {
  closeSessionRequests,
  setAuthFailureHandler,
} from './auth-session-channel'
import { E2eError, createE2eSession } from './crypto/e2e-session'
import {
  createFakeE2eServer,
  type ReceivedRequest,
  type Reply,
} from './crypto/e2e-test-server'
import { withE2e } from './crypto/e2e-transport'
import {
  apiClient,
  e2eHandshakeClient,
  refreshClient,
  refreshAccessToken,
  unwrap,
} from './http'
import { gate, reply } from './http-test-fixtures'

const originalAdapter = apiClient.defaults.adapter
const originalRefreshAdapter = refreshClient.defaults.adapter
const originalHandshakeAdapter = e2eHandshakeClient.defaults.adapter
const state = () => useAuthStore.getState()

beforeEach(() => {
  state().reset()
  state().setAccessToken('test-old-token', 'test-session')
  setAuthFailureHandler(undefined)
})

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  refreshClient.defaults.adapter = originalRefreshAdapter
  e2eHandshakeClient.defaults.adapter = originalHandshakeAdapter
  setAuthFailureHandler(undefined)
  state().reset()
})

describe('S17 HTTP recovery', () => {
  test('shares one refresh for three simultaneous 401s and replays each with the new token', async () => {
    const original = gate()
    const refreshStarted = gate()
    const captured: [string | undefined, unknown][] = []
    let refreshes = 0
    apiClient.defaults.adapter = (config) => {
      const auth = config.headers.get('Authorization')
      captured.push([config.url, auth])
      return reply(config, auth === 'Bearer test-new-token' ? 200 : 401)
    }
    refreshClient.defaults.adapter = async (config) => {
      refreshes++
      refreshStarted.release()
      await original.wait
      return reply(config, 200, {
        data: {
          accessToken: 'test-new-token',
          sessionId: 'test-session',
          expiresIn: 1800,
        },
      })
    }

    const paths = ['/one', '/two', '/three']
    const pending = Promise.all(paths.map((path) => apiClient.get(path)))
    await refreshStarted.wait
    expect(refreshAccessToken()).toBe(refreshAccessToken())
    original.release()
    await pending

    expect(refreshes).toBe(1)
    for (const path of paths) {
      expect(captured.filter(([url]) => url === path)).toEqual([
        [path, 'Bearer test-old-token'],
        [path, 'Bearer test-new-token'],
      ])
    }
  })

  test('a replayed 401 terminates recovery after a successful refresh', async () => {
    let attempts = 0
    let refreshes = 0
    let failures = 0
    setAuthFailureHandler(() => {
      failures++
    })
    apiClient.defaults.adapter = (config) => {
      attempts++
      return reply(config, 401)
    }
    refreshClient.defaults.adapter = (config) => {
      refreshes++
      return reply(config, 200, {
        data: {
          accessToken: 'test-new-token',
          sessionId: 'test-session',
          expiresIn: 1800,
        },
      })
    }

    await expect(apiClient.get('/protected')).rejects.toBeInstanceOf(AxiosError)
    expect([attempts, refreshes, failures]).toEqual([2, 1, 0])
    expect(state().accessToken).toBe('test-new-token')
  })

  test('a failed shared refresh clears the session and invokes the redirect handler once', async () => {
    let failures = 0
    let refreshes = 0
    const pendingRefresh = gate()
    const started = gate()
    const generation = state().sessionGeneration
    setAuthFailureHandler(() => {
      failures++
    })
    apiClient.defaults.adapter = (config) => reply(config, 401)
    refreshClient.defaults.adapter = async (config) => {
      refreshes++
      started.release()
      await pendingRefresh.wait
      return reply(config, 401)
    }

    const pending = Promise.allSettled([
      apiClient.get('/one'),
      apiClient.get('/two'),
    ])
    await started.wait
    pendingRefresh.release()
    expect((await pending).map((result) => result.status)).toEqual([
      'rejected',
      'rejected',
    ])
    expect([refreshes, failures]).toEqual([1, 1])
    expect(state().accessToken).toBe('')
    expect(state().sessionGeneration).toBe(generation + 1)
  })

  test.each([503, AxiosError.ERR_NETWORK])(
    'a temporary refresh failure %s preserves the session and allows another request to retry',
    async (failure) => {
      const generation = state().sessionGeneration
      let refreshes = 0
      let invalidations = 0
      setAuthFailureHandler(() => {
        invalidations++
      })
      apiClient.defaults.adapter = (config) =>
        reply(
          config,
          config.headers.get('Authorization') === 'Bearer test-retry-token'
            ? 200
            : 401
        )
      refreshClient.defaults.adapter = (config) => {
        if (++refreshes === 1) {
          if (typeof failure === 'number') return reply(config, failure)
          return Promise.reject(new AxiosError('offline', failure, config))
        }
        return reply(config, 200, {
          data: {
            accessToken: 'test-retry-token',
            sessionId: 'test-session',
            expiresIn: 1800,
          },
        })
      }

      const error = await apiClient
        .get('/protected')
        .catch((error: unknown) => error)
      expect(error).toMatchObject(
        typeof failure === 'number'
          ? { response: { status: failure } }
          : { code: failure }
      )
      expect(state().accessToken).toBe('test-old-token')
      expect(state().sessionGeneration).toBe(generation)
      expect(invalidations).toBe(0)
      await expect(apiClient.get('/protected')).resolves.toHaveProperty(
        'status',
        200
      )
      expect(refreshes).toBe(2)
    }
  )

  test.each([false, true])(
    'a refresh conflict retries once when the obsolete response arrives first=%s',
    async (obsoleteFirst) => {
      const session = state().sessionGeneration
      const started = gate()
      const releaseObsolete = gate()
      const received: string[] = []
      let cookie = 'test-old-cookie'
      apiClient.defaults.adapter = (config) =>
        reply(
          config,
          config.headers.get('Authorization') === 'Bearer test-retry-token'
            ? 200
            : 401
        )
      refreshClient.defaults.adapter = async (config) => {
        received.push(cookie)
        if (cookie === 'test-old-cookie') {
          started.release()
          await releaseObsolete.wait
          return reply(config, 409)
        }
        return reply(config, 200, {
          data: {
            accessToken: 'test-retry-token',
            sessionId: 'test-session',
            expiresIn: 1800,
          },
        })
      }

      const pending = apiClient.get('/protected')
      await started.wait
      if (!obsoleteFirst) cookie = 'test-next-cookie'
      releaseObsolete.release()
      if (obsoleteFirst) {
        await expect(pending).rejects.toHaveProperty('response.status', 409)
        expect(received).toEqual(['test-old-cookie', 'test-old-cookie'])
        cookie = 'test-next-cookie'
        await expect(apiClient.get('/protected')).resolves.toHaveProperty(
          'status',
          200
        )
      } else {
        await expect(pending).resolves.toHaveProperty('status', 200)
      }
      expect(state().sessionGeneration).toBe(session)
      expect(received).toEqual(
        obsoleteFirst
          ? ['test-old-cookie', 'test-old-cookie', 'test-next-cookie']
          : ['test-old-cookie', 'test-next-cookie']
      )
    }
  )

  test('login and refresh 401s bypass recovery, and 403 stays a permission error', async () => {
    let refreshes = 0
    let failures = 0
    setAuthFailureHandler(() => {
      failures++
    })
    apiClient.defaults.adapter = (config) => {
      const forbidden = config.url === '/protected'
      expect(config.headers.has('Authorization')).toBe(forbidden)
      return reply(config, forbidden ? 403 : 401)
    }
    refreshClient.defaults.adapter = (config) => {
      refreshes++
      return reply(config, 401)
    }

    await expect(apiClient.post('/auth/login')).rejects.toBeInstanceOf(
      AxiosError
    )
    await expect(apiClient.post('/auth/refresh')).rejects.toBeInstanceOf(
      AxiosError
    )
    await expect(apiClient.get('/protected')).rejects.toBeInstanceOf(AxiosError)
    expect(refreshes).toBe(0)
    await expect(refreshAccessToken()).rejects.toBeInstanceOf(AxiosError)
    expect([refreshes, failures]).toEqual([1, 0])
  })

  test.each([
    ['/auth/captcha', 200],
    ['/auth/login', 200],
    ['/auth/refresh', 401],
  ] as const)(
    '%s preserves its %i response across a session change',
    async (path, status) => {
      const sent = gate()
      const finish = gate()
      let refreshes = 0
      refreshClient.defaults.adapter = (config) => {
        refreshes++
        return reply(config, 401)
      }
      const caller = new AbortController()
      apiClient.defaults.adapter = async (config) => {
        sent.release()
        await finish.wait
        expect(config.headers.has('Authorization')).toBe(false)
        expect(config.signal).toBe(caller.signal)
        return reply(config, status)
      }

      const pending = apiClient.request({
        url: path,
        signal: caller.signal,
      })
      await sent.wait
      closeSessionRequests()
      state().setAccessToken(
        'test-replacement-token',
        'test-replacement-session'
      )
      finish.release()

      if (status === 200) {
        await expect(pending).resolves.toHaveProperty('status', 200)
      } else {
        await expect(pending).rejects.toHaveProperty('response.status', 401)
      }
      expect(refreshes).toBe(0)
    }
  )

  test('a refresh response without a body token fails even when a header is present', async () => {
    refreshClient.defaults.adapter = (config) =>
      reply(
        config,
        200,
        { code: 200, data: { expiresIn: 1800 } },
        {
          Authorization: 'Bearer test-header-token',
        }
      )

    await expect(refreshAccessToken()).rejects.toThrow('刷新响应缺少访问令牌')
    expect(state().accessToken).toBe('test-old-token')
  })

  test('a late old-token 401 replays with the token that already replaced it', async () => {
    const oldRequest = gate()
    const started = gate()
    const seen: unknown[] = []
    apiClient.defaults.adapter = async (config) => {
      const token = config.headers.get('Authorization')
      seen.push(token)
      if (token === 'Bearer test-old-token') {
        started.release()
        await oldRequest.wait
        return reply(config, 401)
      }
      return reply(config, 200)
    }
    refreshClient.defaults.adapter = () => {
      throw new Error('late response should reuse the current access token')
    }

    const request = apiClient.get('/protected')
    await started.wait
    state().setAccessToken('test-new-token', 'test-session')
    oldRequest.release()
    await request
    expect(seen).toEqual(['Bearer test-old-token', 'Bearer test-new-token'])
  })

  test('a request canceled during refresh does not replay', async () => {
    const controller = new AbortController()
    const started = gate()
    const stop = gate()
    let requests = 0
    apiClient.defaults.adapter = (config) => {
      requests++
      return reply(config, 401)
    }
    refreshClient.defaults.adapter = async (config) => {
      started.release()
      await stop.wait
      return reply(config, 200, {
        data: {
          accessToken: 'test-new-token',
          sessionId: 'test-session',
          expiresIn: 1800,
        },
      })
    }

    const outcome = apiClient
      .get('/protected', { signal: controller.signal })
      .catch(isCancel)
    await started.wait
    controller.abort()
    stop.release()
    await expect(outcome).resolves.toBe(true)
    expect(requests).toBe(1)
  })

  test('a refresh started by an old session cannot update a replacement session', async () => {
    const started = gate()
    const stop = gate()
    refreshClient.defaults.adapter = async (config) => {
      started.release()
      await stop.wait
      return reply(config, 200, {
        data: {
          accessToken: 'test-stale-token',
          sessionId: 'test-session',
          expiresIn: 1800,
        },
      })
    }

    const outcome = refreshAccessToken().catch(isCancel)
    await started.wait
    state().reset()
    state().setAccessToken('test-replacement-token', 'test-session')
    stop.release()
    await expect(outcome).resolves.toBe(true)
    expect(state().accessToken).toBe('test-replacement-token')
  })

  test('replay preserves JSON, multipart, query parameters, blob mode and upload progress', async () => {
    const form = new FormData()
    form.append('name', 'example')
    const blob = new Blob(['example'], { type: 'application/pdf' })
    const onUploadProgress = () => undefined
    const params = { id: '42' }
    const calls: Parameters<AxiosAdapter>[0][] = []
    apiClient.defaults.adapter = (config) => {
      calls.push(config)
      if (config.headers.get('Authorization') === 'Bearer test-old-token') {
        return reply(config, 401)
      }
      return reply(config, 200, config.responseType === 'blob' ? blob : null)
    }
    refreshClient.defaults.adapter = (config) =>
      reply(config, 200, {
        data: {
          accessToken: 'test-new-token',
          sessionId: 'test-session',
          expiresIn: 1800,
        },
      })

    const [, , download] = await Promise.all([
      apiClient.patch('/json', { example: 42 }, { params }),
      apiClient.post('/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      }),
      apiClient.get('/download', { responseType: 'blob' }),
    ])

    expect(download.data).toBe(blob)
    const json = calls.filter((config) => config.url === '/json')
    expect(
      json.map(({ method, data, params }) => ({ method, data, params }))
    ).toEqual([
      { method: 'patch', data: '{"example":42}', params },
      { method: 'patch', data: '{"example":42}', params },
    ])
    const uploads = calls.filter((config) => config.url === '/upload')
    expect(uploads).toHaveLength(2)
    for (const config of uploads) {
      expect(config.data).toBe(form)
      expect(config.onUploadProgress).toBe(onUploadProgress)
      expect(config.headers.get('Content-Type')).toBe('multipart/form-data')
    }
  })
})

describe('unwrap', () => {
  test('resolves to ApiResult.data of the response', async () => {
    apiClient.defaults.adapter = (config) =>
      reply(config, 200, { code: 200, message: 'ok', data: { id: '7' } })

    const data = await unwrap(apiClient.get<ApiResult<{ id: string }>>('/one'))

    expect(data).toEqual({ id: '7' })
  })

  test('rejects with the original axios error', async () => {
    apiClient.defaults.adapter = (config) =>
      reply(config, 400, { code: 400, message: '参数错误', data: null })

    const error = await unwrap(apiClient.get('/one')).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(AxiosError)
    expect((error as AxiosError).response?.status).toBe(400)
  })
})

const refreshed: Reply = {
  status: 200,
  data: {
    code: 200,
    data: {
      accessToken: 'test-new-token',
      sessionId: 'test-session',
      expiresIn: 1800,
    },
  },
}

/** Puts both clients behind the E2E transport talking to a fake backend filter. */
async function setupE2e(
  handler: (request: ReceivedRequest) => Reply = () => ({
    status: 200,
    data: { code: 200, message: 'ok', data: null },
  }),
  wrapTransport: (transport: AxiosAdapter) => AxiosAdapter = (t) => t
) {
  const server = await createFakeE2eServer(handler)
  const client = axios.create({ baseURL: '/api' })
  client.defaults.adapter = server.handshakeAdapter
  const session = createE2eSession({
    client,
    deviceId: () => state().ensureDeviceId(),
    pinnedServerKey: server.spki,
    allowServerKeyFetch: false,
  })
  const transport = wrapTransport(server.transport)
  apiClient.defaults.adapter = withE2e(transport, session)
  refreshClient.defaults.adapter = withE2e(transport, session)
  return server
}

const unique = (values: string[]) => new Set(values).size === values.length

describe('E2E transport', () => {
  test('encrypts a JSON body with AAD over the exact path and query sent', async () => {
    const server = await setupE2e(({ plaintext }) => ({
      status: 200,
      data: { code: 200, message: 'ok', data: { echo: plaintext } },
    }))
    const body = { name: '张三', note: 'a b' }
    const params = { deptId: 1, q: 'a b&c=/张', ids: [1, 2], skip: undefined }

    const response = await apiClient.post('/system/user', body, { params })

    expect(response.data.data).toEqual({ echo: JSON.stringify(body) })
    const [received] = server.received
    expect(received.method).toBe('POST')
    expect(received.path).toBe(
      `/system/user?${axios.getUri({ url: '', params }).slice(1)}`
    )
    expect(received.path).toStartWith(
      '/system/user?deptId=1&q=a+b%26c%3D%2F%E5'
    )
    const wire = JSON.parse(String(received.wireBody)) as Record<
      string,
      unknown
    >
    expect(Object.keys(wire)).toEqual(['ct'])
    expect(String(received.wireBody)).not.toContain('张三')
    expect(received.headers).toMatchObject({
      'X-E2E-Kid': received.kid,
      'X-Device-Id': state().deviceId,
      'Content-Type': 'application/json',
    })
    expect(received.headers['X-E2E-Ts']).toMatch(/^\d{13}$/)
  })

  test('a request without a body authenticates method, path and query via X-E2E-Ct', async () => {
    const server = await setupE2e()

    await apiClient.get('/system/user/list', {
      params: { pageNum: 1, pageSize: 10 },
    })
    await apiClient.delete('/system/user/7,8')

    const [list, remove] = server.received
    expect(list).toMatchObject({
      method: 'GET',
      path: '/system/user/list?pageNum=1&pageSize=10',
      plaintext: '',
      wireBody: undefined,
    })
    expect(list.headers['X-E2E-Ct']).toBeString()
    expect(remove).toMatchObject({ method: 'DELETE', path: '/system/user/7,8' })
  })

  test('whitelisted paths go out in plaintext without a handshake; lookalikes are encrypted', async () => {
    const plain: { url?: string; kid: unknown; data: unknown }[] = []
    const server = await setupE2e(undefined, (transport) => (config) => {
      if (config.headers.has('X-E2E-Kid')) return transport(config)
      plain.push({
        url: config.url,
        kid: config.headers.get('X-E2E-Kid'),
        data: config.data,
      })
      return reply(config, 200, null)
    })
    const form = new FormData()
    const whitelisted = [
      '/auth/captcha',
      '/system/file/upload',
      '/system/file/upload/batch',
      '/system/file/download/1',
      '/system/file/preview/a/b',
      '/system/user/import',
      '/system/user/export',
    ]

    for (const url of whitelisted) {
      await apiClient.post(url, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    }
    expect(server.handshakes).toBe(0)
    await apiClient.post('/system/file/upload/x', {})
    await apiClient.post('/system/user/exports', {})
    await apiClient.post('/auth/login', { username: 'a' })

    expect(plain.map(({ url }) => url)).toEqual(whitelisted)
    expect(
      plain.every(({ kid, data }) => kid === undefined && data === form)
    ).toBe(true)
    expect(server.received.map(({ path }) => path)).toEqual([
      '/system/file/upload/x',
      '/system/user/exports',
      '/auth/login',
    ])
  })

  test('a 401 replay and the 409 refresh retry each use a fresh nonce and IV', async () => {
    let protectedCalls = 0
    let refreshCalls = 0
    const server = await setupE2e(({ path }) => {
      if (path === '/auth/refresh') {
        return ++refreshCalls === 1 ? { status: 409, data: {} } : refreshed
      }
      return ++protectedCalls === 1
        ? { status: 401, data: { code: 401 } }
        : { status: 200, data: { code: 200, data: 'done' } }
    })

    const response = await apiClient.post('/protected', { a: 1 })

    expect(response.data.data).toBe('done')
    expect(server.received.map(({ path }) => path)).toEqual([
      '/protected',
      '/auth/refresh',
      '/auth/refresh',
      '/protected',
    ])
    expect(server.received.map(({ plaintext }) => plaintext)).toEqual([
      '{"a":1}',
      '',
      '',
      '{"a":1}',
    ])
    expect(unique(server.received.map(({ nonce }) => nonce))).toBe(true)
    expect(unique(server.received.map(({ iv }) => iv))).toBe(true)
    expect(server.received.at(-1)?.headers.Authorization).toBe(
      'Bearer test-new-token'
    )
  })

  test('40011 drops the session, re-handshakes and retries once with a new nonce', async () => {
    const server = await setupE2e()
    await apiClient.get('/one')
    server.expireAll()

    await apiClient.put('/two', { b: 2 })

    expect(server.handshakes).toBe(2)
    const [first, second] = server.received
    expect(second).toMatchObject({ path: '/two', plaintext: '{"b":2}' })
    expect(second.kid).not.toBe(first.kid)
    expect(second.nonce).not.toBe(first.nonce)
  })

  test('a second 40011 is not retried again', async () => {
    let sent = 0
    const server = await setupE2e(undefined, () => (config) => {
      sent++
      return reply(config, 400, JSON.stringify({ code: 40011 }))
    })

    const error = await apiClient.get('/one').catch((e: unknown) => e)

    expect(error).toHaveProperty('response.data.code', 40011)
    expect([sent, server.handshakes]).toEqual([2, 2])
  })

  test.each([40010, 40012, 40013])(
    '%d is surfaced without a retry',
    async (code) => {
      let sent = 0
      await setupE2e(undefined, () => (config) => {
        sent++
        return reply(config, 400, JSON.stringify({ code, message: 'm' }))
      })

      const error = await apiClient.post('/one', {}).catch((e: unknown) => e)

      expect(error).toHaveProperty('response.data.code', code)
      expect(sent).toBe(1)
    }
  )

  test('a bad handshake signature aborts before any business request is sent', async () => {
    let sent = 0
    const server = await setupE2e(undefined, (transport) => (config) => {
      sent++
      return transport(config)
    })
    server.tamperSignature = true

    await expect(apiClient.post('/one', { a: 1 })).rejects.toBeInstanceOf(
      E2eError
    )
    await expect(refreshAccessToken()).rejects.toBeInstanceOf(E2eError)
    expect(sent).toBe(0)
  })

  test('both clients use the E2E transport by default', async () => {
    const server = await createFakeE2eServer()
    server.tamperSignature = true
    e2eHandshakeClient.defaults.adapter = server.handshakeAdapter

    await expect(apiClient.get('/system/user/list')).rejects.toBeInstanceOf(
      E2eError
    )
    await expect(refreshAccessToken()).rejects.toBeInstanceOf(E2eError)
    expect(server.serverKeyFetches).toBe(1)
  })
})

describe('E2E responses feed the existing HTTP logic', () => {
  test('an encrypted 403 40301 still flags the forced password change', async () => {
    await setupE2e(() => ({
      status: 403,
      data: { code: 40301, message: '请先修改密码' },
    }))

    const error = await apiClient
      .get('/system/user/list')
      .catch((e: unknown) => e)

    expect(error).toHaveProperty('response.data.code', 40301)
    expect(state().passwordChangeRequired).toBe(true)
  })

  test('an encrypted 401 triggers one refresh and a replay', async () => {
    let refreshes = 0
    await setupE2e(({ path, headers }) => {
      if (path === '/auth/refresh') {
        refreshes++
        return refreshed
      }
      return headers.Authorization === 'Bearer test-new-token'
        ? { status: 200, data: { code: 200, data: 'ok' } }
        : { status: 401, data: { code: 401, message: '未登录' } }
    })

    const data = await unwrap(apiClient.get<ApiResult<string>>('/one'))

    expect([data, refreshes]).toEqual(['ok', 1])
    expect(state().accessToken).toBe('test-new-token')
  })

  test('an encrypted error body yields the backend message', async () => {
    await setupE2e(() => ({
      status: 500,
      data: { code: 500, message: '服务繁忙' },
    }))

    const error = await apiClient.post('/one', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(AxiosError)
    expect(getApiErrorMessage(error, 'fallback')).toBe('服务繁忙')
  })

  test('a tampered encrypted response is rejected', async () => {
    await setupE2e(undefined, (transport) => async (config) => {
      const response = await transport(config)
      const body = JSON.parse(String(response.data)) as { ct: string }
      const flipped = body.ct[0] === 'A' ? 'B' : 'A'
      response.data = JSON.stringify({
        ...body,
        ct: flipped + body.ct.slice(1),
      })
      return response
    })

    await expect(apiClient.get('/one')).rejects.toBeInstanceOf(E2eError)
  })

  test('a plaintext 2xx answer to an encrypted request is rejected', async () => {
    await setupE2e(() => ({ status: 200, data: { code: 200 }, plain: true }))

    await expect(apiClient.get('/one')).rejects.toBeInstanceOf(E2eError)
  })

  test('HEAD and 204 responses carry no body to decrypt', async () => {
    await setupE2e(() => ({ status: 204 }))

    const head = await apiClient.head('/one')
    const empty = await apiClient.delete('/two')

    expect([head.status, empty.status]).toEqual([204, 204])
  })
})

describe('E2E rejects unauthenticated plaintext replies', () => {
  const plainReply = (status: number, data: unknown) =>
    setupE2e(() => ({ status, data, plain: true }))

  test('a plaintext 403 40301 does not set the password change flag', async () => {
    await plainReply(403, { code: 40301, message: '请先修改密码' })

    const error = await apiClient.get('/one').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(E2eError)
    expect(error).toMatchObject({ status: 403 })
    expect(error).not.toHaveProperty('response')
    expect(state().passwordChangeRequired).toBe(false)
  })

  test('a plaintext 401 neither refreshes nor fails the session', async () => {
    let failures = 0
    setAuthFailureHandler(() => {
      failures++
    })
    const server = await plainReply(401, { code: 401 })

    await expect(apiClient.get('/one')).rejects.toBeInstanceOf(E2eError)
    expect(server.received.map(({ path }) => path)).toEqual(['/one'])
    expect(failures).toBe(0)
    expect(state().accessToken).toBe('test-old-token')
  })

  test.each([
    [400, { code: 400, message: 'phish' }],
    [502, { message: 'phish' }],
  ])('a plaintext %d does not surface its message', async (status, data) => {
    await plainReply(status, data)

    const error = await apiClient.post('/one', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(E2eError)
    expect(error).toMatchObject({ status })
    expect(getApiErrorMessage(error, 'fallback')).toBe('fallback')
  })

  test('a plaintext 400 40012 is still a protocol error', async () => {
    await plainReply(400, { code: 40012, message: '请求必须加密' })

    const error = await apiClient.get('/one').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(AxiosError)
    expect(error).toHaveProperty('response.data.code', 40012)
  })
})

describe('E2E transport cannot be bypassed per request', () => {
  test('a per-request adapter override is replaced by the client transport', async () => {
    const server = await setupE2e()
    let bypassed = 0
    const bypass: AxiosAdapter = (config) => {
      bypassed++
      return reply(config, 200, null)
    }

    await apiClient.post('/one', { a: 1 }, { adapter: bypass })
    await refreshClient.post('/two', { b: 2 }, { adapter: bypass })

    expect(bypassed).toBe(0)
    expect(server.received.map(({ path }) => path)).toEqual(['/one', '/two'])
  })
})
