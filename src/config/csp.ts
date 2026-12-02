/**
 * Single source of the SPA Content-Security-Policy. vite.config.ts injects it
 * as a meta tag into production builds; netlify.toml repeats it as a header
 * (plus frame-ancestors, which a meta policy ignores) and csp.test.ts keeps the
 * two in sync.
 *
 * - 'wasm-unsafe-eval': hash-wasm compiles its SHA-256 WebAssembly module.
 * - worker-src 'self': the same-origin hashing worker (src/lib/hash).
 * - style-src 'unsafe-inline': motion and Radix set style attributes.
 * - img-src data: the captcha image; blob: the file preview.
 * - frame-src blob: the PDF preview iframe.
 */
export function contentSecurityPolicy(apiOrigin?: string): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "worker-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    apiOrigin ? `connect-src 'self' ${apiOrigin}` : "connect-src 'self'",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

const allowedApiProtocols = new Set(['http:', 'https:', 'wss:'])

/**
 * Origin of an absolute VITE_API_BASE_URL; a relative base is same-origin.
 *
 * The origin is spliced into the policy text, so anything that is not a plain
 * http/https/wss origin throws and fails the build: a bare `host:port` parses
 * as an opaque scheme with origin "null", and `;`, `,` or whitespace would add
 * sources or directives.
 */
export function apiOrigin(apiBaseUrl: string | undefined): string | undefined {
  const base = apiBaseUrl?.trim()
  if (!base) return undefined
  // The URL parser silently drops tabs and newlines, so check the raw value.
  if (/\s/.test(base)) {
    throw new Error(`VITE_API_BASE_URL contains whitespace: ${base}`)
  }
  if (!/^[a-z][a-z\d+.-]*:/i.test(base)) return undefined
  if (!URL.canParse(base)) {
    throw new Error(`VITE_API_BASE_URL is not a valid URL: ${base}`)
  }
  const url = new URL(base)
  if (!allowedApiProtocols.has(url.protocol)) {
    throw new Error(
      `VITE_API_BASE_URL must use http, https or wss, got ${url.protocol}`
    )
  }
  if (/[;,\s]/.test(url.origin)) {
    throw new Error(`VITE_API_BASE_URL origin is not CSP-safe: ${url.origin}`)
  }
  return url.origin
}
