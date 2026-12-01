import { isAxiosError, type AxiosError } from 'axios'
import type { ApiResult } from '@/types/api'

/** A failed HTTP request; features use this instead of importing axios. */
export type ApiError<T = ApiResult<unknown> | undefined> = AxiosError<T>

/** Narrows an unknown rejection to a failed HTTP request. */
export function isApiError<T = ApiResult<unknown> | undefined>(
  err: unknown
): err is ApiError<T> {
  return isAxiosError<T>(err)
}

/** Reads the backend `ApiResult.message` from a failed request, or returns the fallback. */
export function getApiErrorMessage(err: unknown, fallback: string) {
  if (!isAxiosError<ApiResult<unknown> | undefined>(err)) return fallback
  // Blob/HTML bodies or malformed payloads may carry a non-string message.
  const message: unknown = err.response?.data?.message
  return typeof message === 'string' && message !== '' ? message : fallback
}
