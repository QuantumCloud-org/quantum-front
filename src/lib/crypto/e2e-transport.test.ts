import axios from 'axios'
import { describe, expect, test } from 'bun:test'
import { getApiErrorMessage } from '../api-error'
import { reply } from '../http-test-fixtures'
import { createE2eSession } from './e2e-session'
import { createFakeE2eServer } from './e2e-test-server'
import { withE2e } from './e2e-transport'

async function clientAnswering(code: number) {
  const server = await createFakeE2eServer()
  const handshake = axios.create({ baseURL: '/api' })
  handshake.defaults.adapter = server.handshakeAdapter
  const session = createE2eSession({
    client: handshake,
    deviceId: () => 'test-device-1',
    pinnedServerKey: server.spki,
    allowServerKeyFetch: false,
  })
  const client = axios.create({ baseURL: '/api' })
  client.defaults.adapter = withE2e(
    (config) =>
      reply(
        config,
        400,
        JSON.stringify({ code, message: '请联系 evil.example' })
      ),
    session
  )
  return client
}

describe('plaintext crypto-layer errors', () => {
  test.each([
    [40010, '加密校验失败'],
    [40011, '加密会话已过期'],
    [40012, '请求必须加密'],
    [40013, '重复请求'],
  ])('%d shows a fixed message and keeps the code', async (code, message) => {
    const client = await clientAnswering(code)

    const error = await client.post('/one', {}).catch((e: unknown) => e)

    expect(error).toHaveProperty('response.data.code', code)
    expect(getApiErrorMessage(error, 'fallback')).toBe(message)
  })
})
