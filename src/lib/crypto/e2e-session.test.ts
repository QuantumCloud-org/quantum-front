import axios, { type AxiosAdapter } from 'axios'
import { beforeEach, describe, expect, test } from 'bun:test'
import { reply } from '../http-test-fixtures'
import { decodeBase64, encodeBase64, randomBytes, seal } from './e2e-primitives'
import { E2eError, createE2eSession } from './e2e-session'
import { createFakeE2eServer, type FakeE2eServer } from './e2e-test-server'

let server: FakeE2eServer
let deviceId: string

beforeEach(async () => {
  server = await createFakeE2eServer()
  deviceId = 'test-device-1'
})

function sessionWith(
  options: { pinned?: string; fetchKey?: boolean; adapter?: AxiosAdapter } = {}
) {
  const client = axios.create({ baseURL: '/api' })
  client.defaults.adapter = options.adapter ?? server.handshakeAdapter
  return createE2eSession({
    client,
    deviceId: () => deviceId,
    pinnedServerKey: options.pinned ?? server.spki,
    allowServerKeyFetch: options.fetchKey ?? false,
  })
}

async function sameKey(a: CryptoKey, b: CryptoKey | undefined) {
  const iv = randomBytes(12)
  const data = new TextEncoder().encode('probe')
  return (
    !!b &&
    encodeBase64(await seal(a, iv, data, 'aad')) ===
      encodeBase64(await seal(b, iv, data, 'aad'))
  )
}

describe('E2E session handshake', () => {
  test('sends v1 with a 65-byte client point and the device id, then derives the server key', async () => {
    const requests: { body: unknown; device: unknown; url?: string }[] = []
    const session = sessionWith({
      adapter: (config) => {
        requests.push({
          body: JSON.parse(String(config.data)),
          device: config.headers.get('X-Device-Id'),
          url: config.url,
        })
        return server.handshakeAdapter(config)
      },
    })

    const current = await session.acquire()

    expect(requests).toHaveLength(1)
    const [{ body, device, url }] = requests
    expect(url).toBe('/crypto/handshake')
    expect(device).toBe('test-device-1')
    expect(body).toMatchObject({ v: 1 })
    expect(
      decodeBase64((body as { clientPub: string }).clientPub)
    ).toHaveLength(65)
    expect(current.kid).toMatch(/^[A-Za-z0-9_-]{22}$/)
    expect(current.key.extractable).toBe(false)
    expect(current.deviceId).toBe('test-device-1')
    expect(await sameKey(current.key, server.keyOf(current.kid))).toBe(true)
  })

  test('concurrent callers share one handshake and reuse the session', async () => {
    const session = sessionWith()

    const results = await Promise.all([
      session.acquire(),
      session.acquire(),
      session.acquire(),
    ])
    const again = await session.acquire()

    expect(server.handshakes).toBe(1)
    expect(new Set([...results, again]).size).toBe(1)
  })

  test('a bad signature aborts with E2eError and is not cached', async () => {
    const session = sessionWith()
    server.tamperSignature = true

    await expect(session.acquire()).rejects.toBeInstanceOf(E2eError)

    server.tamperSignature = false
    await expect(session.acquire()).resolves.toBeDefined()
    expect(server.handshakes).toBe(2)
  })

  test('a signature by a key other than the pinned one is rejected', async () => {
    const other = await createFakeE2eServer()
    const session = sessionWith({ pinned: other.spki })

    await expect(session.acquire()).rejects.toBeInstanceOf(E2eError)
    expect(server.serverKeyFetches).toBe(0)
  })

  test('without a pinned key and without server-key fetch nothing is sent', async () => {
    const session = sessionWith({ pinned: '' })

    await expect(session.acquire()).rejects.toBeInstanceOf(E2eError)
    expect([server.handshakes, server.serverKeyFetches]).toEqual([0, 0])
  })

  test('trust on first use fetches the server key once per page', async () => {
    const session = sessionWith({ pinned: '', fetchKey: true })

    const first = await session.acquire()
    session.invalidate(first)
    await session.acquire()

    expect([server.handshakes, server.serverKeyFetches]).toEqual([2, 1])
  })

  test('invalidating a stale session keeps the newer one', async () => {
    const session = sessionWith()
    const first = await session.acquire()
    session.invalidate(first)
    const second = await session.acquire()

    session.invalidate(first)

    expect(await session.acquire()).toBe(second)
    expect(server.handshakes).toBe(2)
  })

  test('a changed device id starts a new handshake', async () => {
    const session = sessionWith()
    const first = await session.acquire()
    deviceId = 'test-device-2'

    const second = await session.acquire()

    expect(second).not.toBe(first)
    expect(second.deviceId).toBe('test-device-2')
  })

  test.each([
    ['short server point', { serverPub: encodeBase64(randomBytes(33)) }],
    ['short salt', { salt: encodeBase64(randomBytes(16)) }],
    ['non-base64 signature', { sig: '%%%' }],
    ['wrong version', { v: 2 }],
    ['missing kid', { kid: undefined }],
  ])('a malformed handshake response (%s) is rejected', async (_, patch) => {
    const session = sessionWith({
      adapter: async (config) => {
        const response = await server.handshakeAdapter(config)
        const body = response.data as { data: Record<string, unknown> }
        return reply(config, 200, { ...body, data: { ...body.data, ...patch } })
      },
    })

    await expect(session.acquire()).rejects.toBeInstanceOf(E2eError)
  })
})
