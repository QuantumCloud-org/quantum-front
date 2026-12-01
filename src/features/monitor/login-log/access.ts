import { hasPermission } from '@/app/auth/access'
import { useAuthStore } from '@/stores/auth-store'

/** Backend permission strings guarding login logs. */
export const loginLogPermissions = {
  remove: 'monitor:loginlog:remove',
} as const

/** Login log access of the signed-in user. */
export function useLoginLogAccess() {
  const user = useAuthStore((state) => state.user)

  return {
    canRemoveLogs: hasPermission(user, loginLogPermissions.remove),
  }
}
