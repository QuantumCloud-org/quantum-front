import { hasPermission } from '@/app/auth/access'
import type { AuthUser } from '@/types/auth'
import { useAuthStore } from '@/stores/auth-store'

/** Backend permission strings guarding user management. */
export const userPermissions = {
  add: 'system:user:add',
  edit: 'system:user:edit',
  query: 'system:user:query',
  resetPwd: 'system:user:resetPwd',
  remove: 'system:user:remove',
  import: 'system:user:import',
  export: 'system:user:export',
  roleQuery: 'system:role:query',
  deptTreeSelect: 'system:dept:treeselect',
} as const

type UserPermissionSubject =
  Pick<AuthUser, 'roles' | 'permissions'> | null | undefined

export type UserManagementAccess = {
  canImportUsers: boolean
  canExportUsers: boolean
  canCreateUsers: boolean
  canEditUsers: boolean
  canChangeUserStatus: boolean
  canResetPasswords: boolean
  canDeleteUsers: boolean
  canBulkDeleteUsers: boolean
  hasRowActions: boolean
}

export function getUserManagementAccess(
  user: UserPermissionSubject
): UserManagementAccess {
  const canCreateUsers =
    hasPermission(user, userPermissions.add) &&
    hasPermission(user, userPermissions.roleQuery) &&
    hasPermission(user, userPermissions.deptTreeSelect)
  const canEditUsers =
    hasPermission(user, userPermissions.edit) &&
    hasPermission(user, userPermissions.query) &&
    hasPermission(user, userPermissions.roleQuery) &&
    hasPermission(user, userPermissions.deptTreeSelect)
  const canChangeUserStatus =
    hasPermission(user, userPermissions.edit) &&
    hasPermission(user, userPermissions.query)
  const canResetPasswords =
    hasPermission(user, userPermissions.resetPwd) &&
    hasPermission(user, userPermissions.query)
  const canDeleteUsers = hasPermission(user, userPermissions.remove)

  return {
    canImportUsers: hasPermission(user, userPermissions.import),
    canExportUsers: hasPermission(user, userPermissions.export),
    canCreateUsers,
    canEditUsers,
    canChangeUserStatus,
    canResetPasswords,
    canDeleteUsers,
    canBulkDeleteUsers: canDeleteUsers,
    hasRowActions:
      canEditUsers ||
      canChangeUserStatus ||
      canResetPasswords ||
      canDeleteUsers,
  }
}

/** User management access of the signed-in user. */
export function useUserAccess() {
  return getUserManagementAccess(useAuthStore((state) => state.user))
}
