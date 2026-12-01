import { useAuthStore } from '@/stores/auth-store'

export const CHANGE_PASSWORD_PATH = '/change-password'

/** Whether the session must leave `pathname` for the forced password change page. */
export function mustRedirectToPasswordChange(pathname: string) {
  return (
    useAuthStore.getState().passwordChangeRequired &&
    pathname !== CHANGE_PASSWORD_PATH
  )
}
