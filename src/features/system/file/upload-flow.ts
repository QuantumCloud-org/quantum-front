import { isApiError } from '@/lib/api-error'
import type { InstantUploadParams, UploadFileParams } from './api'
import type { SysFile } from './model'

export type UploadFlowApi = {
  hash: (
    file: File,
    onProgress: (percent: number) => void,
    signal?: AbortSignal
  ) => Promise<string>
  check: (
    sha256: string,
    size: number,
    signal?: AbortSignal
  ) => Promise<boolean>
  instant: (
    params: InstantUploadParams,
    signal?: AbortSignal
  ) => Promise<SysFile>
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
  /** Cancels hashing and requests; the returned promise rejects. */
  signal?: AbortSignal
}

/**
 * Hashes the file, registers it by hash when the server already has the
 * content, and only sends the bytes on a miss.
 */
export async function uploadWithDedupe(
  api: UploadFlowApi,
  { file, bizType, bizId, onProgress, signal }: UploadWithDedupeParams
): Promise<SysFile> {
  const sha256 = await api.hash(
    file,
    (percent) => onProgress?.({ phase: 'hashing', percent }),
    signal
  )

  const exists = await api.check(sha256, file.size, signal)
  signal?.throwIfAborted()
  if (exists) {
    try {
      return await api.instant(
        {
          sha256,
          size: file.size,
          originalName: file.name,
          bizType,
          bizId,
        },
        signal
      )
    } catch (err) {
      // The file can be deleted between check and instant; upload it instead.
      if (!isApiError(err) || err.response?.status !== 404) throw err
    }
  }

  signal?.throwIfAborted()
  return api.upload({
    file,
    bizType,
    bizId,
    signal,
    onProgress: (percent) => onProgress?.({ phase: 'uploading', percent }),
  })
}

type UploadHandlers = {
  onUploaded: (file: SysFile) => void
  onError: (err: unknown) => void
}

/**
 * Starts an upload that `abort()` cancels silently: once aborted neither
 * handler runs, whether the flow rejects or still settles.
 */
export function startUpload(
  api: UploadFlowApi,
  params: Omit<UploadWithDedupeParams, 'signal'>,
  { onUploaded, onError }: UploadHandlers
) {
  const controller = new AbortController()
  const { signal } = controller
  const done = uploadWithDedupe(api, { ...params, signal }).then(
    (file) => {
      if (!signal.aborted) onUploaded(file)
    },
    (err: unknown) => {
      if (!signal.aborted) onError(err)
    }
  )

  return { abort: () => controller.abort(), done }
}
