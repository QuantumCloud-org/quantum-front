import { queryOptions } from '@tanstack/react-query'
import {
  MOCK_MENU_ROUTERS,
  warnOnUnpairedMockRoutes,
} from '@/app/mock/session-fixtures'
import type { ApiResult } from '@/types/api'
import { apiClient, unwrap } from '@/lib/http'
import { queryKeys } from '@/lib/query-keys'
import type { BackendMenuRouter } from './types'

async function fetchMenuRouters(signal?: AbortSignal) {
  // Bare comparison, not a helper call: production pins the flag to 'false',
  // so this folds to `if (false)` and the fixtures are tree-shaken out.
  if (import.meta.env.VITE_FEATURE_MOCK === 'true') {
    warnOnUnpairedMockRoutes()
    return MOCK_MENU_ROUTERS
  }

  return unwrap(
    apiClient.get<ApiResult<BackendMenuRouter[]>>('/system/menu/getRouters', {
      signal,
    })
  )
}

export function navigationQueryOptions(generation: number) {
  return queryOptions({
    queryKey: queryKeys.navigationRouters(generation),
    queryFn: ({ signal }) => fetchMenuRouters(signal),
    staleTime: 5 * 60 * 1000,
  })
}
