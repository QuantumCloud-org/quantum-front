import { isAxiosError } from 'axios'
import type { ApiResult } from '@/types/api'

/** Reads the backend `ApiResult.message` from a failed request, or returns the fallback. */
export function getApiErrorMessage(err: unknown, fallback: string) {
  if (!isAxiosError<ApiResult<unknown> | undefined>(err)) return fallback
  return err.response?.data?.message || fallback
}
