import { queryOptions } from '@tanstack/react-query'
import type { ApiResult } from '@/types/api'
import { apiClient, unwrap } from '@/lib/http'
import { queryKeys } from '@/lib/query-keys'
import {
  type SysFile,
  type SysFileQuery,
  type SysFilePage,
  type UploadPolicy,
  normalizeSysFile,
  normalizeUploadPolicy,
} from './model'

export async function fetchFilePage(query: SysFileQuery): Promise<SysFilePage> {
  const page = await unwrap(
    apiClient.get<ApiResult<Record<string, unknown>>>('/system/file/list', {
      params: {
        pageNum: query.pageNum,
        pageSize: query.pageSize,
        originalName: query.originalName?.trim() || undefined,
        extension: query.extension?.trim() || undefined,
        bizType: query.bizType?.trim() || undefined,
        uploadBy: query.uploadBy?.trim() || undefined,
        beginTime: query.beginTime || undefined,
        endTime: query.endTime || undefined,
      },
    })
  )
  const records = Array.isArray(page.records) ? page.records : []

  return {
    pageNum: Number(page.pageNum ?? 1),
    pageSize: Number(page.pageSize ?? 10),
    total: Number(page.total ?? 0),
    pages: Number(page.pages ?? 0),
    records: records.map(normalizeSysFile),
  }
}

/** Reads the backend upload limits; the front end hard-codes none. */
export async function fetchUploadPolicy(): Promise<UploadPolicy> {
  const data = await unwrap(
    apiClient.get<ApiResult<unknown>>('/system/file/policy')
  )
  return normalizeUploadPolicy(data)
}

export const uploadPolicyQueryOptions = queryOptions({
  queryKey: queryKeys.fileUploadPolicy(),
  queryFn: fetchUploadPolicy,
  staleTime: 5 * 60_000,
})

export type UploadFileParams = {
  file: File
  bizType?: string
  bizId?: string
  path?: string
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

export async function uploadFile(params: UploadFileParams): Promise<SysFile> {
  const form = new FormData()
  form.append('file', params.file)
  if (params.bizType) form.append('bizType', params.bizType)
  if (params.bizId) form.append('bizId', params.bizId)
  if (params.path) form.append('path', params.path)

  const data = await unwrap(
    apiClient.post<ApiResult<unknown>>('/system/file/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      signal: params.signal,
      onUploadProgress: (event) => {
        if (!params.onProgress || !event.total) return
        params.onProgress(Math.round((event.loaded * 100) / event.total))
      },
    })
  )

  return normalizeSysFile(data)
}

/** Asks whether a file with this content already exists in the user's data scope. */
export async function checkFileExists(
  sha256: string,
  size: number,
  signal?: AbortSignal
): Promise<boolean> {
  const data = await unwrap(
    apiClient.get<ApiResult<boolean>>('/system/file/check', {
      params: { sha256, size },
      signal,
    })
  )
  return data === true
}

export type InstantUploadParams = {
  sha256: string
  size: number
  originalName: string
  bizType?: string
  bizId?: string
}

/** Registers an existing file by content hash; rejects with HTTP 404 on a miss. */
export async function instantUpload(
  params: InstantUploadParams,
  signal?: AbortSignal
): Promise<SysFile> {
  const data = await unwrap(
    apiClient.post<ApiResult<unknown>>('/system/file/instant', params, {
      signal,
    })
  )
  return normalizeSysFile(data)
}

export async function deleteFiles(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0
  const data = await unwrap(
    apiClient.delete<ApiResult<number>>(`/system/file/${ids.join(',')}`)
  )
  return Number(data ?? 0)
}

export async function fetchBlob(
  id: string,
  endpoint: 'download' | 'preview' = 'download'
): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/system/file/${endpoint}/${id}`, {
    responseType: 'blob',
  })
  return response.data
}
