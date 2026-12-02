import { changeOwnPassword } from '@/app/auth/api'
import { endPasswordChangedSession } from '@/app/auth/session'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api-error'
import type { PasswordChangeValues } from '@/lib/password-schema'

/**
 * Changes the password, drops the revoked session, then leaves for sign-in.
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
  // Clear the revoked session before leaving: while the password-change flag
  // is still set, the authenticated layout redirects back to /change-password
  // and would cancel the navigation to sign-in.
  endPasswordChangedSession()
  await onSignedOut()
}
