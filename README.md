# quantum-front

Admin console front end for the talent management system (React, Vite, TanStack Router).

## Quick start

```sh
bun install
bun run dev
```

## Commands

| Command                | Purpose                            |
| ---------------------- | ---------------------------------- |
| `bun run dev`          | Dev server with HMR                |
| `bun run build`        | Typecheck and production build     |
| `bun run preview`      | Serve the production build locally |
| `bun test`             | Run the test suite                 |
| `bun run lint`         | ESLint                             |
| `bun run format:check` | Prettier check                     |

## Deployment

A production build must be given `VITE_E2E_SERVER_PUBKEY` (the backend E2E signing public key, SPKI DER base64). Without it every encrypted request fails closed.

The build writes the Content-Security-Policy from `src/config/csp.ts` into `dist/index.html` as a meta tag. A meta policy cannot set `frame-ancestors`, so the server must also send the headers below; `netlify.toml` already does. Browsers enforce both policies, so when `VITE_API_BASE_URL` is an absolute URL, add its origin to `connect-src` in the header as well. Equivalent nginx configuration:

```nginx
location / {
    root /srv/quantum-front/dist;
    try_files $uri /index.html;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
}
```
