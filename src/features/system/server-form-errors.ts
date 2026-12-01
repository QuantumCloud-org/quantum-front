import {
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form'
import type { ApiResult } from '@/types/api'
import { isApiError } from '@/lib/api-error'

/** Message the backend attached to a failed API call, if any. */
export function getApiResultMessage(error: unknown) {
  if (!isApiError(error)) return undefined
  return (error.response?.data as ApiResult<unknown> | undefined)?.message
}

/** Puts server field errors on the form; reports whether any were set. */
export function setServerFieldErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  fieldErrors: Partial<Record<Path<T>, string>>
) {
  let hasFieldError = false

  for (const [field, message] of Object.entries(fieldErrors)) {
    if (!message) {
      continue
    }

    form.setError(field as Path<T>, {
      type: 'server',
      message: message as string,
    })
    hasFieldError = true
  }

  return hasFieldError
}
