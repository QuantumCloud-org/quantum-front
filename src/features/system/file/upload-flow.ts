import { isApiError } from '@/lib/api-error'
import type { InstantUploadParams, UploadFileParams } from './api'
import type { SysFile } from './model'

export type UploadFlowApi = {
  hash: (file: File, onProgress: (percent: number) => void) => Promise<string>
  check: (sha256: string, size: number) => Promise<boolean>
  instant: (params: InstantUploadParams) => Promise<SysFile>
  upload: (params: UploadFileParams) => Promise<SysFile>
}

export type UploadProgress = {
  phase: 'hashing' | 'uploading'
  percent: number
}

export type UploadWithDedupeParams = {
  file: File
  bizType?: string
  bizId?: string
  onProgress?: (progress: UploadProgress) => void
}

/**
 * Hashes the file, registers it by hash when the server already has the
 * content, and only sends the bytes on a miss.
 */
export async function uploadWithDedupe(
  api: UploadFlowApi,
  { file, bizType, bizId, onProgress }: UploadWithDedupeParams
): Promise<SysFile> {
  const sha256 = await api.hash(file, (percent) =>
    onProgress?.({ phase: 'hashing', percent })
  )

  if (await api.check(sha256, file.size)) {
    try {
      return await api.instant({
        sha256,
        size: file.size,
        originalName: file.name,
        bizType,
        bizId,
      })
    } catch (err) {
      // The file can be deleted between check and instant; upload it instead.
      if (!isApiError(err) || err.response?.status !== 404) throw err
    }
  }

  return api.upload({
    file,
    bizType,
    bizId,
    onProgress: (percent) => onProgress?.({ phase: 'uploading', percent }),
  })
}
