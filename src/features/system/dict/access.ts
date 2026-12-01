import { hasPermission } from '@/app/auth/access'
import { useAuthStore } from '@/stores/auth-store'

/** Backend permission strings guarding dictionaries. */
export const dictPermissions = {
  add: 'system:dict:add',
  detail: 'system:dict:detail',
  edit: 'system:dict:edit',
  remove: 'system:dict:remove',
  refreshCache: 'system:dict:refreshCache',
  listData: 'system:dict:listData',
} as const

/** Dictionary access of the signed-in user. */
export function useDictAccess() {
  const user = useAuthStore((state) => state.user)

  return {
    canAdd: hasPermission(user, dictPermissions.add),
    canReadDetail: hasPermission(user, dictPermissions.detail),
    canEdit: hasPermission(user, dictPermissions.edit),
    canRemove: hasPermission(user, dictPermissions.remove),
    canRefresh: hasPermission(user, dictPermissions.refreshCache),
    canListData: hasPermission(user, dictPermissions.listData),
  }
}
