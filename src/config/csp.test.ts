import { createServer } from 'vite'
import { expect, setDefaultTimeout, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { apiOrigin, contentSecurityPolicy } from './csp'

setDefaultTimeout(60_000)

const root = join(import.meta.dir, '../..')

test('the policy allows only same-origin code plus wasm and same-origin workers', () => {
  expect(contentSecurityPolicy()).toBe(
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'"
  )
})

test('an absolute API origin is added to connect-src only', () => {
  const policy = contentSecurityPolicy('https://api.example.com')

  expect(policy).toContain("connect-src 'self' https://api.example.com;")
  expect(policy.match(/api\.example\.com/g)).toHaveLength(1)
})

test('only an absolute API base URL yields an origin', () => {
  expect(apiOrigin(undefined)).toBeUndefined()
  expect(apiOrigin('/api')).toBeUndefined()
  expect(apiOrigin(' https://api.example.com:8443/talent_manger ')).toBe(
    'https://api.example.com:8443'
  )
})

test('netlify.toml serves the same policy plus frame-ancestors and security headers', async () => {
  const config = Bun.TOML.parse(
    await readFile(join(root, 'netlify.toml'), 'utf8')
  ) as { headers?: { for: string; values: Record<string, string> }[] }
  const site = config.headers?.find((rule) => rule.for === '/*')

  expect(site?.values).toEqual({
    'Content-Security-Policy': `${contentSecurityPolicy()}; frame-ancestors 'none'`,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': expect.stringContaining('camera=()'),
  })
})

// HMR relies on inline scripts and a websocket, so dev must stay policy-free.
test('the dev server does not inject the CSP meta', async () => {
  const server = await createServer({
    root,
    mode: 'development',
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  try {
    const html = await server.transformIndexHtml(
      '/',
      await readFile(join(root, 'index.html'), 'utf8')
    )
    expect(html).not.toContain('Content-Security-Policy')
  } finally {
    await server.close()
  }
})
