import type { ApiResult } from '@/types/api'
import { apiClient, unwrap } from '@/lib/http'
import {
  normalizeCacheDetail,
  normalizeCacheStat,
  type CacheDetail,
  type CacheStat,
} from './model'

export async function fetchCacheStats(): Promise<CacheStat[]> {
  const records = await unwrap(
    apiClient.get<ApiResult<unknown[]>>('/monitor/cache/list')
  )
  return Array.isArray(records) ? records.map(normalizeCacheStat) : []
}

export async function fetchCacheDetail(
  cacheName: string
): Promise<CacheDetail> {
  const data = await unwrap(
    apiClient.get<ApiResult<unknown>>(
      `/monitor/cache/${encodeURIComponent(cacheName)}`
    )
  )
  return normalizeCacheDetail(data)
}
