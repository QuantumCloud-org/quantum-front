import axios, {
  AxiosHeaders,
  isAxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
  type RawAxiosHeaders,
} from 'axios'
import {
  IV_BYTES,
  NONCE_BYTES,
  PROTOCOL_VERSION,
  decodeBase64,
  encodeBase64,
  open,
  randomBytes,
  requestAad,
  responseAad,
  seal,
} from './e2e-primitives'
import { E2eError, type E2eSession, type E2eSessionKey } from './e2e-session'

const KEY_EXPIRED = 40011
const CRYPTO_ERROR_STATUS = 400
// Plaintext crypto-layer replies are unauthenticated, so their own message is
// never shown; the code alone picks the text.
const CRYPTO_ERROR_MESSAGES = new Map<unknown, string>([
  [40010, '加密校验失败'],
  [KEY_EXPIRED, '加密会话已过期'],
  [40012, '请求必须加密'],
  [40013, '重复请求'],
])
const NO_BODY_STATUSES = new Set([204, 304])
// Only parses relative URLs; never contacted.
const PARSE_BASE = 'http://e2e.invalid'
const encoder = new TextEncoder()
const decoder = new TextDecoder()

/** Backend paths exempt from E2E (mirrors the backend whitelist the client can reach). */
const PLAINTEXT_PATHS = new Set([
  '/auth/captcha',
  '/system/file/upload',
  '/system/file/upload/batch',
  '/system/user/import',
  '/system/user/export',
])
const PLAINTEXT_PREFIXES = [
  '/crypto/',
  '/system/file/download/',
  '/system/file/preview/',
]

function isPlaintextPath(path: string) {
  return (
    PLAINTEXT_PATHS.has(path) ||
    path === '/crypto' ||
    PLAINTEXT_PREFIXES.some((prefix) => path.startsWith(prefix))
  )
}

/**
 * Serializes url + params with axios' own serializer, then normalizes the
 * result with the WHATWG URL parser the browser applies before sending. The
 * output is idempotent under both, so the bytes on the wire after baseURL are
 * exactly this string, which is also the backend path (baseURL is the proxy
 * prefix / context path the backend strips).
 */
function wireTarget(config: InternalAxiosRequestConfig) {
  const uri = axios.getUri({
    url: config.url,
    params: config.params,
    paramsSerializer: config.paramsSerializer,
  })
  const { pathname, search } = new URL(uri, PARSE_BASE)
  return { pathname, target: pathname + search }
}

/** Builds the sealed copy actually sent; `config` keeps the plaintext for replays. */
async function sealRequest(
  config: InternalAxiosRequestConfig,
  target: string,
  session: E2eSessionKey,
  nonce: string
): Promise<InternalAxiosRequestConfig> {
  const iv = randomBytes(IV_BYTES)
  const ts = String(Date.now())
  const method = (config.method ?? 'get').toUpperCase()
  const aad = requestAad(method, target, ts, nonce, session.kid)
  const headers = new AxiosHeaders(config.headers)
  headers.set({
    'X-E2E-Kid': session.kid,
    'X-E2E-Ts': ts,
    'X-E2E-Nonce': nonce,
    'X-E2E-Iv': encodeBase64(iv),
    'X-Device-Id': session.deviceId,
  })
  // transformRequest has already turned JSON payloads into strings.
  const body: unknown = config.data
  if (body === undefined || body === null || body === '') {
    const ct = await seal(session.key, iv, new Uint8Array(), aad)
    headers.set('X-E2E-Ct', encodeBase64(ct))
    return { ...config, headers, data: undefined }
  }
  if (typeof body !== 'string') {
    throw new E2eError('加密请求仅支持 JSON 请求体')
  }
  const ct = await seal(session.key, iv, encoder.encode(body), aad)
  headers.setContentType('application/json')
  return { ...config, headers, data: JSON.stringify({ ct: encodeBase64(ct) }) }
}

function isEncrypted(response: AxiosResponse) {
  // The response type also admits raw header objects (values may be
  // undefined); the AxiosHeaders constructor normalizes both shapes.
  const headers = new AxiosHeaders(response.headers as RawAxiosHeaders)
  return headers.get('X-E2E') === '1'
}

function parseJson(data: unknown): unknown {
  if (typeof data !== 'string') return data
  try {
    return JSON.parse(data)
  } catch {
    return undefined
  }
}

function resultCode(data: unknown) {
  const body = parseJson(data)
  return body && typeof body === 'object' && 'code' in body
    ? body.code
    : undefined
}

/** Replaces the encrypted envelope with its plaintext; transformResponse parses it afterwards. */
async function openResponse(
  response: AxiosResponse,
  config: InternalAxiosRequestConfig,
  key: CryptoKey,
  nonce: string
) {
  response.config = config
  if (config.method === 'head' || NO_BODY_STATUSES.has(response.status)) {
    return
  }
  const envelope = parseJson(response.data)
  if (
    !envelope ||
    typeof envelope !== 'object' ||
    !('v' in envelope && envelope.v === PROTOCOL_VERSION) ||
    !('iv' in envelope && typeof envelope.iv === 'string') ||
    !('ct' in envelope && typeof envelope.ct === 'string')
  ) {
    throw new E2eError('加密响应格式无效')
  }
  let plaintext: Uint8Array
  try {
    plaintext = await open(
      key,
      decodeBase64(envelope.iv),
      decodeBase64(envelope.ct),
      responseAad(nonce)
    )
  } catch {
    throw new E2eError('加密响应校验失败')
  }
  response.data = decoder.decode(plaintext)
}

async function send(
  inner: AxiosAdapter,
  session: E2eSession,
  config: InternalAxiosRequestConfig,
  target: string,
  retried: boolean
): Promise<AxiosResponse> {
  const current = await session.acquire()
  // A fresh nonce/IV per physical send, including every replay and retry.
  const nonce = encodeBase64(randomBytes(NONCE_BYTES))
  const sealed = await sealRequest(config, target, current, nonce)
  let response: AxiosResponse
  try {
    response = await inner(sealed)
  } catch (error) {
    if (!isAxiosError(error) || !error.response) throw error
    error.config = config
    if (isEncrypted(error.response)) {
      await openResponse(error.response, config, current.key, nonce)
      throw error
    }
    // Only crypto-layer rejections (HTTP 400, 40010-40013) are plaintext by
    // protocol; anything else is unauthenticated and its body is dropped.
    const code = resultCode(error.response.data)
    if (
      error.response.status !== CRYPTO_ERROR_STATUS ||
      !CRYPTO_ERROR_MESSAGES.has(code)
    ) {
      throw new E2eError('未经认证的响应', error.response.status)
    }
    error.response.config = config
    error.response.data = JSON.stringify({
      code,
      message: CRYPTO_ERROR_MESSAGES.get(code),
    })
    if (!retried && code === KEY_EXPIRED) {
      session.invalidate(current)
      return send(inner, session, config, target, true)
    }
    throw error
  }
  if (!isEncrypted(response)) {
    throw new E2eError('响应未加密')
  }
  await openResponse(response, config, current.key, nonce)
  return response
}

/**
 * Wraps a transport adapter with wire protocol v1: every non-whitelisted
 * request is sealed per send and its response opened before interceptors see
 * it; 40011 re-handshakes and retries once. Running as the adapter makes 401
 * replays and 409 retries re-encrypt with a fresh nonce/IV automatically.
 */
export function withE2e(
  inner: AxiosAdapter,
  session: E2eSession
): AxiosAdapter {
  return (config) => {
    const { pathname, target } = wireTarget(config)
    if (isPlaintextPath(pathname)) return inner(config)
    // Pin the serialized URL so axios cannot serialize params differently later.
    config.url = target
    config.params = undefined
    return send(inner, session, config, target, false)
  }
}
