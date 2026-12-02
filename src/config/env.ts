/**
 * Single read point for `import.meta.env`; other modules import these typed
 * constants instead.
 *
 * Exception: `VITE_FEATURE_MOCK` is compared directly at its call sites
 * (`import.meta.env.VITE_FEATURE_MOCK === 'true'`). vite.config.ts pins it to a
 * literal in every build, and only an inline comparison lets the bundler
 * dead-code-eliminate the mock branches and fixtures; routing it through a
 * constant here would keep that code in the production output.
 * `import.meta.env.DEV` gates the lazy devtools imports in app-devtools.tsx the
 * same way: the bundler does not inline IS_DEV across modules, so only the
 * inline literal lets it drop the devtools chunks.
 */

export const IS_DEV = import.meta.env.DEV

export const IS_PROD = import.meta.env.PROD

export const APP_TITLE =
  import.meta.env.VITE_APP_TITLE?.trim() || '人才管理系统'

/** Global axios timeout in ms; file transfers (upload, download, preview, import, export) opt out with 0. */
export const REQUEST_TIMEOUT =
  Number(import.meta.env.VITE_REQUEST_TIMEOUT?.trim()) || 15000

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim() || '/api'

/**
 * Server E2E signing public key (SPKI DER base64), pinned at build time.
 * Unset outside production means trust on first use via /crypto/server-key;
 * unset in production makes every encrypted request fail closed.
 */
export const E2E_SERVER_PUBKEY: string =
  import.meta.env.VITE_E2E_SERVER_PUBKEY?.trim() ?? ''

export const DEVTOOLS_ENABLED =
  IS_DEV && /^(1|true)$/i.test(import.meta.env.VITE_ENABLE_DEVTOOLS ?? '')
