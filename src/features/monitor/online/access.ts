import { hasPermission } from '@/app/auth/access'
import { useAuthStore } from '@/stores/auth-store'

/** Backend permission strings guarding online sessions. */
export const onlinePermissions = {
  forceLogout: 'monitor:online:forceLogout',
} as const

/** Online session access of the signed-in user. */
export function useOnlineAccess() {
  const user = useAuthStore((state) => state.user)

  return {
    canForceLogout: hasPermission(user, onlinePermissions.forceLogout),
  }
}
