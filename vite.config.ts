import { defineConfig, loadEnv, type Plugin } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { fileURLToPath, URL } from 'node:url'
import { apiOrigin, contentSecurityPolicy } from './src/config/csp'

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
  // Path prefix the dev proxy target expects (the reverse-proxy path, same as
  // the production VITE_API_BASE_URL); empty when the target is the backend.
  const apiProxyPrefix = env.VITE_API_PROXY_PREFIX?.trim() ?? ''
  // Build-only: the dev server's HMR client needs inline scripts and a websocket.
  const cspMeta: Plugin = {
    name: 'csp-meta',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: contentSecurityPolicy(apiOrigin(env.VITE_API_BASE_URL)),
        },
        injectTo: 'head-prepend',
      },
    ],
  }

  return {
    define,
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
      }),
      react(),
      // React Compiler auto-memoizes components and hooks; see
      // @vitejs/plugin-react README "Babel React Compiler".
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      cspMeta,
    ],
    build: {
      // Vite 8's default baseline stops at firefox114; Array.prototype.toSorted
      // (monitor cache/server pages) needs Firefox 115, so declare it.
      target: ['chrome111', 'edge111', 'firefox115', 'safari16.4', 'ios16.4'],
      rolldownOptions: {
        output: {
          // Long-term-cacheable vendor chunks: these libraries change far less
          // often than app code, so splitting them out keeps their hashes
          // stable across app deploys. Higher priority wins when a module
          // matches several groups (e.g. recharts depends on react).
          // `$initial` limits tanstack/radix to the first-screen graph; their
          // lazy-route-only parts (react-table, dialogs, ...) would otherwise
          // be preloaded with it.
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 40,
              },
              {
                name: 'vendor-tanstack',
                test: /node_modules[\\/]@tanstack[\\/]/,
                priority: 30,
                tags: ['$initial'],
              },
              {
                name: 'vendor-radix',
                test: /node_modules[\\/]@radix-ui[\\/]/,
                priority: 20,
                tags: ['$initial'],
              },
              {
                name: 'vendor-recharts',
                // recharts plus its own chart deps (d3-*, victory-vendor,
                // internmap, es-toolkit). Leaving those to auto-chunking split
                // d3-shape and es-toolkit's `once` into the analytics chunk and
                // formed an analytics <-> recharts cycle.
                test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|internmap|es-toolkit)[\\/]/,
                priority: 10,
                // Pulling recharts' dependencies in recursively would also capture
                // clsx, which `cn` shares with the first screen, and drag this
                // chunk into the entry's static graph.
                includeDependenciesRecursively: false,
              },
            ],
          },
        },
      },
    },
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
              rewrite: (path) => path.replace(/^\/api/, apiProxyPrefix),
            },
          },
        }
      : undefined,
  }
})
