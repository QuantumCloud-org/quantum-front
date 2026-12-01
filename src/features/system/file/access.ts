import { hasPermission } from '@/app/auth/access'
import { useAuthStore } from '@/stores/auth-store'

/** Backend permission strings guarding files. */
export const filePermissions = {
  upload: 'system:file:upload',
  remove: 'system:file:remove',
  download: 'system:file:download',
} as const

/** File access of the signed-in user. */
export function useFileAccess() {
  const user = useAuthStore((state) => state.user)

  return {
    canUploadFiles: hasPermission(user, filePermissions.upload),
    canDeleteFiles: hasPermission(user, filePermissions.remove),
    canDownloadFiles: hasPermission(user, filePermissions.download),
  }
}
