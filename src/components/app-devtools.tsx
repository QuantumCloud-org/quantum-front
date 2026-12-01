import { lazy, Suspense } from 'react'
import { DEVTOOLS_ENABLED } from '@/config/env'
import { NavigationProgress } from '@/components/navigation-progress'

// `import.meta.env.DEV` is inlined (not IS_DEV) so production builds drop the
// devtools imports and their chunks entirely.
const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((module) => ({
        default: module.ReactQueryDevtools,
      }))
    )
  : () => null
const TanStackRouterDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-router-devtools').then((module) => ({
        default: module.TanStackRouterDevtools,
      }))
    )
  : () => null

export function AppDevtools() {
  if (!DEVTOOLS_ENABLED) return null

  return (
    <>
      <NavigationProgress />
      <Suspense>
        <ReactQueryDevtools buttonPosition='bottom-left' />
        <TanStackRouterDevtools position='bottom-right' />
      </Suspense>
    </>
  )
}
