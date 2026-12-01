import { isCancel } from 'axios'
import { toast } from 'sonner'
import { getApiErrorMessage } from './api-error'

export function handleServerError(error: unknown) {
  if (isCancel(error)) return

  let errMsg = '操作失败，请稍后重试。'

  if (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    Number(error.status) === 204
  ) {
    errMsg = '未找到内容。'
  }

  toast.error(getApiErrorMessage(error, errMsg))
}
