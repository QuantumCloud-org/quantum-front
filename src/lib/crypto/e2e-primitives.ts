/**
 * WebCrypto building blocks of the end-to-end wire protocol v1 (see the
 * backend x-1 design): ECDH P-256, HKDF-SHA256, AES-256-GCM and ECDSA P-256
 * verification. Keys stay CryptoKey objects; session keys are never extractable.
 */

export const PROTOCOL_VERSION = 1
export const POINT_BYTES = 65
export const SALT_BYTES = 32
export const SIGNATURE_BYTES = 64
export const NONCE_BYTES = 16
export const IV_BYTES = 12

const PROTOCOL_LABEL = 'quantum-e2e-v1'
const CURVE = 'P-256'
const encoder = new TextEncoder()

/** Standard base64 with padding, as the backend's java.util.Base64 encoder. */
export function encodeBase64(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

/** Decodes standard base64; throws on malformed input. */
export function decodeBase64(text: string) {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
}

export function randomBytes(length: number) {
  return crypto.getRandomValues(new Uint8Array(length))
}

/** Ephemeral client key pair; the private key cannot leave WebCrypto. */
export function generateEcdhKeyPair() {
  return crypto.subtle.generateKey({ name: 'ECDH', namedCurve: CURVE }, false, [
    'deriveBits',
  ])
}

/** Uncompressed P-256 point (65 bytes). */
export async function exportPublicKey(key: CryptoKey) {
  return new Uint8Array(await crypto.subtle.exportKey('raw', key))
}

/**
 * key = HKDF-SHA256(ECDH(privateKey, serverPub), salt, "quantum-e2e-v1", 32),
 * returned as a non-extractable AES-256-GCM key.
 */
export async function deriveSessionKey(
  privateKey: CryptoKey,
  serverPub: Uint8Array<ArrayBuffer>,
  salt: Uint8Array<ArrayBuffer>
) {
  const peer = await crypto.subtle.importKey(
    'raw',
    serverPub,
    { name: 'ECDH', namedCurve: CURVE },
    false,
    []
  )
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: peer },
      privateKey,
      256
    )
  )
  try {
    const ikm = await crypto.subtle.importKey('raw', shared, 'HKDF', false, [
      'deriveKey',
    ])
    return await crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt,
        info: encoder.encode(PROTOCOL_LABEL),
      },
      ikm,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    )
  } finally {
    shared.fill(0)
  }
}

/** AES-256-GCM encryption; the result is ciphertext || 16-byte tag. */
export async function seal(
  key: CryptoKey,
  iv: Uint8Array<ArrayBuffer>,
  plaintext: Uint8Array<ArrayBuffer>,
  aad: string
) {
  const params = { name: 'AES-GCM', iv, additionalData: encoder.encode(aad) }
  return new Uint8Array(await crypto.subtle.encrypt(params, key, plaintext))
}

/** AES-256-GCM decryption; rejects when the tag, key or AAD does not match. */
export async function open(
  key: CryptoKey,
  iv: Uint8Array<ArrayBuffer>,
  ciphertext: Uint8Array<ArrayBuffer>,
  aad: string
) {
  const params = { name: 'AES-GCM', iv, additionalData: encoder.encode(aad) }
  return new Uint8Array(await crypto.subtle.decrypt(params, key, ciphertext))
}

/** Imports the server's long-term ECDSA P-256 public key (SPKI DER). */
export function importSigningKey(spki: Uint8Array<ArrayBuffer>) {
  return crypto.subtle.importKey(
    'spki',
    spki,
    { name: 'ECDSA', namedCurve: CURVE },
    false,
    ['verify']
  )
}

/** Verifies an ECDSA-SHA256 signature in P1363 (r||s, 64 bytes) format. */
export function verifySignature(
  key: CryptoKey,
  signature: Uint8Array<ArrayBuffer>,
  data: string
) {
  return crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    signature,
    encoder.encode(data)
  )
}

/** Signed handshake transcript; all values as the base64 strings on the wire. */
export function handshakeTranscript(
  clientPub: string,
  serverPub: string,
  salt: string,
  kid: string
) {
  return `${PROTOCOL_LABEL}|${clientPub}|${serverPub}|${salt}|${kid}`
}

/** Request AAD; pathWithQuery is the backend-visible raw path plus `?query` when non-empty. */
export function requestAad(
  method: string,
  pathWithQuery: string,
  ts: string,
  nonce: string,
  kid: string
) {
  return `${method}\n${pathWithQuery}\n${ts}\n${nonce}\n${kid}`
}

export function responseAad(nonce: string) {
  return `resp\n${nonce}`
}
