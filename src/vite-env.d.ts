/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENABLE_DEVTOOLS?: string
  readonly VITE_APP_TITLE?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_API_PROXY_TARGET?: string
  // Global request timeout in ms (default 15000).
  readonly VITE_REQUEST_TIMEOUT?: string
  // Path prefix the dev proxy target expects; empty when proxying straight to the backend.
  readonly VITE_API_PROXY_PREFIX?: string
  // Backend E2E signing public key (SPKI DER, base64). Required in production
  // builds; dev falls back to GET /crypto/server-key (trust on first use).
  readonly VITE_E2E_SERVER_PUBKEY?: string
  // Local demo flag. When 'true', network egress for auth/session and menu
  // routers is short-circuited to fixtures (src/app/mock). Passed via shell env
  // (VITE_FEATURE_MOCK=true bun run dev), never committed to .env files.
  readonly VITE_FEATURE_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
