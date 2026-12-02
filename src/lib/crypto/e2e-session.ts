import type { AxiosInstance } from 'axios'
import {
  POINT_BYTES,
  PROTOCOL_VERSION,
  SALT_BYTES,
  SIGNATURE_BYTES,
  decodeBase64,
  deriveSessionKey,
  encodeBase64,
  exportPublicKey,
  generateEcdhKeyPair,
  handshakeTranscript,
  importSigningKey,
  verifySignature,
} from './e2e-primitives'

const HANDSHAKE_PATH = '/crypto/handshake'
const SERVER_KEY_PATH = '/crypto/server-key'
const DEVICE_ID = 'X-Device-Id'

/** The E2E layer refused to proceed; the request it guarded was not sent in plaintext. */
export class E2eError extends Error {
  /**
   * @param status HTTP status of an unauthenticated reply; its body is
   * deliberately not kept.
   */
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message)
    this.name = 'E2eError'
  }
}

/** An established session; the key lives only in this tab's memory. */
export interface E2eSessionKey {
  kid: string
  key: CryptoKey
  /** Device id the backend bound this kid to. */
  deviceId: string
  expiresAt: number
}

export interface E2eSession {
  /** Returns the live session, running at most one handshake at a time. */
  acquire: () => Promise<E2eSessionKey>
  /** Drops `stale` if it is still the current session (e.g. after 40011). */
  invalidate: (stale: E2eSessionKey) => void
}

export interface E2eSessionOptions {
  /** Bare axios instance: handshake traffic must not pass the E2E transport. */
  client: AxiosInstance
  deviceId: () => string
  /** Pinned server signing key, SPKI DER base64; '' when not configured. */
  pinnedServerKey: string
  /** Trust on first use via GET /crypto/server-key (non-production only). */
  allowServerKeyFetch: boolean
}

function invalidResponse(): never {
  throw new E2eError('加密握手响应无效')
}

function field(record: Record<string, unknown>, name: string) {
  const value = record[name]
  return typeof value === 'string' ? value : invalidResponse()
}

function decode(text: string) {
  try {
    return decodeBase64(text)
  } catch {
    return invalidResponse()
  }
}

function decodeExact(text: string, length: number) {
  const bytes = decode(text)
  return bytes.length === length ? bytes : invalidResponse()
}

/** Reads `Result.data` of a crypto endpoint; the server is outside the trust boundary. */
function resultData(body: unknown): Record<string, unknown> {
  const data: unknown =
    body && typeof body === 'object' && 'data' in body ? body.data : undefined
  return data && typeof data === 'object'
    ? (data as Record<string, unknown>)
    : invalidResponse()
}

/** Parses and size-checks the handshake reply before any key is derived. */
function readHandshake(body: unknown) {
  const data = resultData(body)
  const expiresIn = data.expiresIn
  if (
    data.v !== PROTOCOL_VERSION ||
    typeof expiresIn !== 'number' ||
    !(expiresIn > 0)
  ) {
    invalidResponse()
  }
  const serverPub = field(data, 'serverPub')
  const salt = field(data, 'salt')
  return {
    kid: field(data, 'kid'),
    serverPub,
    salt,
    expiresIn,
    serverPoint: decodeExact(serverPub, POINT_BYTES),
    saltBytes: decodeExact(salt, SALT_BYTES),
    sig: decodeExact(field(data, 'sig'), SIGNATURE_BYTES),
  }
}

/**
 * Per-tab E2E session: signed ECDH handshake, single-flight, memory only.
 * A handshake whose signature does not verify aborts with E2eError.
 */
export function createE2eSession(options: E2eSessionOptions): E2eSession {
  let current: E2eSessionKey | undefined
  let flight: Promise<E2eSessionKey> | undefined
  let signingKey: Promise<CryptoKey> | undefined

  async function loadSigningKey() {
    if (options.pinnedServerKey) {
      return importSigningKey(decodeBase64(options.pinnedServerKey))
    }
    if (!options.allowServerKeyFetch) {
      throw new E2eError('未配置服务端签名公钥')
    }
    const response = await options.client.get<unknown>(SERVER_KEY_PATH)
    return importSigningKey(decode(field(resultData(response.data), 'spki')))
  }

  function getSigningKey() {
    signingKey ??= loadSigningKey().catch((error: unknown) => {
      signingKey = undefined
      throw error
    })
    return signingKey
  }

  async function handshake(): Promise<E2eSessionKey> {
    const verifier = await getSigningKey()
    const deviceId = options.deviceId()
    const pair = await generateEcdhKeyPair()
    const clientPub = encodeBase64(await exportPublicKey(pair.publicKey))
    const response = await options.client.post<unknown>(
      HANDSHAKE_PATH,
      { v: PROTOCOL_VERSION, clientPub },
      { headers: { [DEVICE_ID]: deviceId } }
    )
    const reply = readHandshake(response.data)
    const transcript = handshakeTranscript(
      clientPub,
      reply.serverPub,
      reply.salt,
      reply.kid
    )
    if (!(await verifySignature(verifier, reply.sig, transcript))) {
      throw new E2eError('服务端签名校验失败')
    }
    return {
      kid: reply.kid,
      key: await deriveSessionKey(
        pair.privateKey,
        reply.serverPoint,
        reply.saltBytes
      ),
      deviceId,
      expiresAt: Date.now() + reply.expiresIn * 1000,
    }
  }

  return {
    acquire() {
      if (
        current &&
        current.expiresAt > Date.now() &&
        current.deviceId === options.deviceId()
      ) {
        return Promise.resolve(current)
      }
      flight ??= handshake()
        .then((established) => {
          current = established
          return established
        })
        .finally(() => {
          flight = undefined
        })
      return flight
    },
    invalidate(stale) {
      if (current === stale) current = undefined
    },
  }
}
