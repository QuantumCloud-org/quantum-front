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

/** Origin of an absolute VITE_API_BASE_URL; a relative base is same-origin. */
export function apiOrigin(apiBaseUrl: string | undefined): string | undefined {
  const base = apiBaseUrl?.trim()
  return base && URL.canParse(base) ? new URL(base).origin : undefined
}
