// Test-only fake of the backend E2E filter (wire protocol v1). It reuses the
// primitives, which e2e-primitives.test.ts pins to the backend vectors.
import axios, {
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from 'axios'
import { reply } from '../http-test-fixtures'
import {
  IV_BYTES,
  NONCE_BYTES,
  PROTOCOL_VERSION,
  decodeBase64,
  deriveSessionKey,
  encodeBase64,
  exportPublicKey,
  handshakeTranscript,
  open,
  randomBytes,
  requestAad,
  responseAad,
  seal,
} from './e2e-primitives'

export interface ReceivedRequest {
  method: string
  /** Backend-visible path with query, as rebuilt from what the transport would send. */
  path: string
  plaintext: string
  kid: string
  nonce: string
  iv: string
  /** Raw request body on the wire. */
  wireBody: unknown
  headers: Record<string, string>
}

export interface Reply {
  status: number
  data?: unknown
  /** Answer like the crypto layer itself: plaintext JSON, no X-E2E header. */
  plain?: boolean
}

type Handler = (request: ReceivedRequest) => Reply | Promise<Reply>

const ok = (request: ReceivedRequest): Reply => ({
  status: 200,
  data: { code: 200, message: 'ok', data: request.plaintext },
})

const cryptoError = (code: number): Reply => ({
  status: 400,
  data: { code, message: `e2e-${code}` },
  plain: true,
})

/** Rebuilds the exact request URI the axios transport would put on the wire. */
function wirePath(config: InternalAxiosRequestConfig) {
  const uri = axios.getUri(config)
  const { pathname, search } = new URL(uri, 'http://e2e.test')
  return pathname.slice((config.baseURL ?? '').length) + search
}

export interface FakeE2eServer {
  spki: string
  handler: Handler
  tamperSignature: boolean
  handshakes: number
  serverKeyFetches: number
  received: ReceivedRequest[]
  expireAll: () => void
  keyOf: (kid: string) => CryptoKey | undefined
  handshakeAdapter: AxiosAdapter
  transport: AxiosAdapter
}

export async function createFakeE2eServer(handler: Handler = ok) {
  const signing = (await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign', 'verify']
  )) as CryptoKeyPair
  const spki = encodeBase64(
    new Uint8Array(await crypto.subtle.exportKey('spki', signing.publicKey))
  )
  const sessions = new Map<string, { key: CryptoKey; deviceId: string }>()
  const nonces = new Set<string>()

  const server: FakeE2eServer = {
    spki,
    handler,
    tamperSignature: false,
    handshakes: 0,
    serverKeyFetches: 0,
    received: [],
    /** Drops every session, so the next request gets 40011. */
    expireAll: () => sessions.clear(),
    keyOf: (kid: string) => sessions.get(kid)?.key,

    handshakeAdapter: async (config) => {
      if (config.url === '/crypto/server-key') {
        server.serverKeyFetches++
        return reply(config, 200, {
          code: 200,
          data: { v: PROTOCOL_VERSION, spki },
        })
      }
      server.handshakes++
      const { clientPub } = JSON.parse(String(config.data)) as {
        clientPub: string
      }
      const ephemeral = (await crypto.subtle.generateKey(
        { name: 'ECDH', namedCurve: 'P-256' },
        false,
        ['deriveBits']
      )) as CryptoKeyPair
      const serverPub = encodeBase64(await exportPublicKey(ephemeral.publicKey))
      const salt = randomBytes(32)
      const kid = encodeBase64(randomBytes(16))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
      const sig = new Uint8Array(
        await crypto.subtle.sign(
          { name: 'ECDSA', hash: 'SHA-256' },
          signing.privateKey,
          new TextEncoder().encode(
            handshakeTranscript(clientPub, serverPub, encodeBase64(salt), kid)
          )
        )
      )
      if (server.tamperSignature) sig[0] ^= 1
      sessions.set(kid, {
        key: await deriveSessionKey(
          ephemeral.privateKey,
          decodeBase64(clientPub),
          salt
        ),
        deviceId: config.headers.get('X-Device-Id') as string,
      })
      return reply(config, 200, {
        code: 200,
        data: {
          v: PROTOCOL_VERSION,
          kid,
          serverPub,
          salt: encodeBase64(salt),
          expiresIn: 1800,
          sig: encodeBase64(sig),
        },
      })
    },

    transport: async (config) => {
      const header = (name: string) => String(config.headers.get(name) ?? '')
      const kid = header('X-E2E-Kid')
      const nonce = header('X-E2E-Nonce')
      const iv = header('X-E2E-Iv')
      const ts = header('X-E2E-Ts')
      const session = sessions.get(kid)
      const send = async (answer: Reply) => {
        if (answer.plain || !session) {
          return reply(config, answer.status, JSON.stringify(answer.data))
        }
        // Like the backend: HEAD/204/304 are marked encrypted but carry no body.
        if (config.method === 'head' || [204, 304].includes(answer.status)) {
          return reply(config, answer.status, '', { 'X-E2E': '1' })
        }
        const respIv = randomBytes(IV_BYTES)
        const ct = await seal(
          session.key,
          respIv,
          new TextEncoder().encode(JSON.stringify(answer.data)),
          responseAad(nonce)
        )
        const body = JSON.stringify({
          v: PROTOCOL_VERSION,
          iv: encodeBase64(respIv),
          ct: encodeBase64(ct),
        })
        return reply(config, answer.status, body, { 'X-E2E': '1' })
      }

      if (!kid) return send(cryptoError(40012))
      if (!session) return send(cryptoError(40011))
      if (
        session.deviceId !== header('X-Device-Id') ||
        decodeBase64(nonce).length !== NONCE_BYTES ||
        decodeBase64(iv).length !== IV_BYTES ||
        Math.abs(Date.now() - Number(ts)) > 60_000
      ) {
        return send(cryptoError(40010))
      }
      const path = wirePath(config)
      const method = (config.method ?? 'get').toUpperCase()
      const aad = requestAad(method, path, ts, nonce, kid)
      let ct = header('X-E2E-Ct')
      if (config.data !== undefined) {
        const envelope = JSON.parse(String(config.data)) as Record<
          string,
          unknown
        >
        if (
          header('Content-Type') !== 'application/json' ||
          Object.keys(envelope).join() !== 'ct' ||
          typeof envelope.ct !== 'string'
        ) {
          return send(cryptoError(40010))
        }
        ct = envelope.ct
      }
      let plaintext: string
      try {
        plaintext = new TextDecoder().decode(
          await open(session.key, decodeBase64(iv), decodeBase64(ct), aad)
        )
      } catch {
        return send(cryptoError(40010))
      }
      if (nonces.has(`${kid}:${nonce}`)) return send(cryptoError(40013))
      nonces.add(`${kid}:${nonce}`)

      const received: ReceivedRequest = {
        method,
        path,
        plaintext,
        kid,
        nonce,
        iv,
        wireBody: config.data,
        headers: Object.fromEntries(
          Object.entries(config.headers.toJSON()).map(([name, value]) => [
            name,
            String(value),
          ])
        ),
      }
      server.received.push(received)
      return send(await server.handler(received))
    },
  }
  return server
}
