import { DEVTOOLS_ENABLED } from '@/config/env'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { NavigationProgress } from '@/components/navigation-progress'

export function AppDevtools() {
  if (!DEVTOOLS_ENABLED) return null

  return (
    <>
      <NavigationProgress />
      <ReactQueryDevtools buttonPosition='bottom-left' />
      <TanStackRouterDevtools position='bottom-right' />
    </>
  )
}
