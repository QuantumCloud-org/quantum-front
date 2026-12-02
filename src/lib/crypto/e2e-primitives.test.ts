import { describe, expect, test } from 'bun:test'
import {
  decodeBase64,
  deriveSessionKey,
  encodeBase64,
  exportPublicKey,
  generateEcdhKeyPair,
  handshakeTranscript,
  importSigningKey,
  open,
  requestAad,
  responseAad,
  seal,
  verifySignature,
} from './e2e-primitives'
import * as v from './e2e-test-vectors'

const unhex = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16))
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
const base64Url = (bytes: Uint8Array) =>
  encodeBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const utf8 = (text: string) => new TextEncoder().encode(text)
const NONCE = encodeBase64(unhex(v.NONCE_HEX))

/** Imports the fixed client scalar as a non-extractable ECDH key (JWK needs x/y from the public point). */
function importClientPrivate() {
  const point = unhex(v.CLIENT_PUB)
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      d: base64Url(unhex(v.CLIENT_PRIV)),
      x: base64Url(point.slice(1, 33)),
      y: base64Url(point.slice(33)),
    },
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveBits']
  )
}

const vectorKey = async () =>
  deriveSessionKey(
    await importClientPrivate(),
    unhex(v.SERVER_PUB),
    unhex(v.SALT)
  )

describe('E2E primitives match the backend vectors', () => {
  test('AAD strings follow the wire format', () => {
    expect(requestAad(v.REQ_METHOD, v.REQ_PATH, v.TS, NONCE, v.KID)).toBe(
      `POST\n/system/user?deptId=1\n${v.TS}\n${NONCE}\n${v.KID}`
    )
    expect(responseAad(NONCE)).toBe(`resp\n${NONCE}`)
  })

  test('derived key equals the vector key (same ciphertext as the raw vector key)', async () => {
    const raw = await crypto.subtle.importKey(
      'raw',
      unhex(v.KEY),
      'AES-GCM',
      false,
      ['encrypt']
    )
    const aad = requestAad(v.REQ_METHOD, v.REQ_PATH, v.TS, NONCE, v.KID)
    const plaintext = utf8(v.REQ_PLAINTEXT)

    expect(hex(await seal(raw, unhex(v.REQ_IV), plaintext, aad))).toBe(v.REQ_CT)
    expect(
      hex(await seal(await vectorKey(), unhex(v.REQ_IV), plaintext, aad))
    ).toBe(v.REQ_CT)
  })

  test('derived key is not extractable', async () => {
    const key = await vectorKey()
    expect(key.extractable).toBe(false)
    expect(key.algorithm).toMatchObject({ name: 'AES-GCM', length: 256 })
  })

  test('empty plaintext GET ciphertext matches', async () => {
    const aad = requestAad(v.GET_METHOD, v.GET_PATH, v.TS, NONCE, v.KID)
    const ct = await seal(
      await vectorKey(),
      unhex(v.REQ_IV),
      new Uint8Array(),
      aad
    )
    expect(hex(ct)).toBe(v.GET_CT)
  })

  test('request and response ciphertexts decrypt to the vector plaintexts', async () => {
    const key = await vectorKey()
    const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes)
    const reqAad = requestAad(v.REQ_METHOD, v.REQ_PATH, v.TS, NONCE, v.KID)

    expect(
      decode(
        await open(key, unhex(v.RESP_IV), unhex(v.RESP_CT), responseAad(NONCE))
      )
    ).toBe(v.RESP_PLAINTEXT)
    expect(
      decode(await open(key, unhex(v.REQ_IV), unhex(v.REQ_CT), reqAad))
    ).toBe(v.REQ_PLAINTEXT)
    expect(
      hex(
        await seal(
          key,
          unhex(v.RESP_IV),
          utf8(v.RESP_PLAINTEXT),
          responseAad(NONCE)
        )
      )
    ).toBe(v.RESP_CT)
  })

  test('open rejects a ciphertext under a different AAD', async () => {
    const key = await vectorKey()
    const otherAad = requestAad(
      'POST',
      '/system/user?deptId=2',
      v.TS,
      NONCE,
      v.KID
    )
    await expect(
      open(key, unhex(v.REQ_IV), unhex(v.REQ_CT), otherAad)
    ).rejects.toThrow()
  })

  test('handshake signature verifies in P1363 format; a tampered one does not', async () => {
    const transcript = handshakeTranscript(
      encodeBase64(unhex(v.CLIENT_PUB)),
      encodeBase64(unhex(v.SERVER_PUB)),
      encodeBase64(unhex(v.SALT)),
      v.KID
    )
    const signingKey = await importSigningKey(decodeBase64(v.SIGNING_SPKI))
    const signature = decodeBase64(v.SIG)
    const tampered = signature.slice()
    tampered[10] ^= 1

    expect(await verifySignature(signingKey, signature, transcript)).toBe(true)
    expect(await verifySignature(signingKey, tampered, transcript)).toBe(false)
    expect(await verifySignature(signingKey, signature, `${transcript}x`)).toBe(
      false
    )
  })

  test('generated ECDH key pair has a non-extractable private key and a 65-byte public point', async () => {
    const pair = await generateEcdhKeyPair()
    const pub = await exportPublicKey(pair.publicKey)

    expect(pair.privateKey.extractable).toBe(false)
    expect(pub.length).toBe(65)
    expect(pub[0]).toBe(4)
  })

  test('base64 is standard with padding and round-trips', () => {
    const bytes = unhex('fbff00')
    expect(encodeBase64(bytes)).toBe('+/8A')
    expect(encodeBase64(unhex('ff'))).toBe('/w==')
    expect(hex(decodeBase64('+/8A'))).toBe('fbff00')
  })
})
