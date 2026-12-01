import { hasPermission } from '@/app/auth/access'
import { useAuthStore } from '@/stores/auth-store'

/** Backend permission strings guarding operation logs. */
export const operLogPermissions = {
  query: 'monitor:operlog:query',
  remove: 'monitor:operlog:remove',
} as const

/** Operation log access of the signed-in user. */
export function useOperLogAccess() {
  const user = useAuthStore((state) => state.user)

  return {
    canQueryDetail: hasPermission(user, operLogPermissions.query),
    canRemoveLogs: hasPermission(user, operLogPermissions.remove),
  }
}
