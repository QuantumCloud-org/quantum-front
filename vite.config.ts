import { defineConfig, loadEnv, type Plugin } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { fileURLToPath, URL } from 'node:url'
import { apiOrigin, contentSecurityPolicy } from './src/config/csp'

export default defineConfig(({ command, mode }) => {
  // Builds pin the mock flag to 'false' regardless of env, so a stray
  // VITE_FEATURE_MOCK=true can never bake the fixture session into a bundle;
  // the literal also lets the mock branches be dead-code-eliminated. Dev reads
  // the flag from the shell only; never commit it to an .env file.
  const define =
    command === 'build'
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
          // Vendor chunks keep stable hashes across app deploys. Higher
          // priority wins on overlap. `$initial` keeps lazy-only tanstack/radix
          // parts out of the first-screen preload.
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
                // Includes recharts' own deps; auto-chunking them formed an
                // analytics <-> recharts chunk cycle.
                test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|internmap|es-toolkit)[\\/]/,
                priority: 10,
                // Recursion would capture clsx (shared with the first screen)
                // and pull this chunk into the entry graph.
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
