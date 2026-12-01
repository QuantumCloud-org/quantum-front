import { isCancel } from 'axios'
import { toast } from 'sonner'
import { getApiErrorMessage } from './api-error'

export function handleServerError(error: unknown) {
  if (isCancel(error)) return

  toast.error(getApiErrorMessage(error, '操作失败，请稍后重试。'))
}
