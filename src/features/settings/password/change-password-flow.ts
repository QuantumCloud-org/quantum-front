import { changeOwnPassword } from '@/app/auth/api'
import { endPasswordChangedSession } from '@/app/auth/session'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api-error'
import type { PasswordChangeValues } from './password-schema'

/**
 * Changes the password, then leaves for sign-in and drops the revoked session.
 *
 * @returns The error message to show, or undefined on success.
 */
export async function submitPasswordChange(
  { oldPassword, newPassword }: PasswordChangeValues,
  onSignedOut: () => unknown
) {
  try {
    await changeOwnPassword({ oldPassword, newPassword })
  } catch (error) {
    return getApiErrorMessage(error, '修改密码失败，请重试')
  }
  toast.success('密码已修改，请重新登录')
  // Leave the protected page first so it never renders without a session.
  await onSignedOut()
  endPasswordChangedSession()
}
