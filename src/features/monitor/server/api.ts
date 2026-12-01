import type { ApiResult } from '@/types/api'
import { apiClient, unwrap } from '@/lib/http'
import { normalizeServerInfo, type ServerInfo } from './model'

export async function fetchServerInfo(): Promise<ServerInfo> {
  const data = await unwrap(
    apiClient.get<ApiResult<unknown>>('/monitor/server')
  )
  return normalizeServerInfo(data)
}
