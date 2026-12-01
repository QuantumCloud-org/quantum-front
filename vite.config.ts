import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  // In a production build the mock flag is force-pinned to 'false' regardless of
  // the shell env. Without this, a stray VITE_FEATURE_MOCK=true (a demo run and a
  // `bun run build` sharing one shell, or a CI runner reusing env) would bake
  // the auth/menu session short-circuit into the prod bundle — an unauthenticated
  // visitor would render as the fixture user. Pinning to a literal also lets vite
  // dead-code-eliminate the mock branches + fixtures out of the production output.
  // Outside production Vite reads the flag from the shell (VITE_FEATURE_MOCK=true
  // bun run dev); the G4 gate forbids committing it to .env files.
  const define =
    mode === 'production'
      ? { 'import.meta.env.VITE_FEATURE_MOCK': JSON.stringify('false') }
      : undefined
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const apiProxyTarget = env.VITE_API_PROXY_TARGET?.trim()

  return {
    define,
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: apiProxyTarget
      ? {
          proxy: {
            '/api': {
              target: apiProxyTarget,
              changeOrigin: true,
              rewrite: (path) => path.replace(/^\/api/, '/talent_manger'),
            },
          },
        }
      : undefined,
  }
})
