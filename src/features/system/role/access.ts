import { hasPermission } from '@/app/auth/access'
import type { AuthUser } from '@/types/auth'
import { useAuthStore } from '@/stores/auth-store'

/** Backend permission strings guarding role management. */
export const rolePermissions = {
  add: 'system:role:add',
  edit: 'system:role:edit',
  query: 'system:role:query',
  remove: 'system:role:remove',
  menuTreeSelect: 'system:menu:treeselect',
  deptTreeSelect: 'system:dept:treeselect',
} as const

type RolePermissionSubject =
  Pick<AuthUser, 'roles' | 'permissions'> | null | undefined

export type RoleManagementAccess = {
  canCreateRoles: boolean
  canEditRoles: boolean
  canChangeRoleStatus: boolean
  canChangeRoleDataScope: boolean
  canDeleteRoles: boolean
  canBulkDeleteRoles: boolean
  hasRowActions: boolean
}

const SUPER_ADMIN_ROLE_ID = '1'

export function getRoleManagementAccess(
  user: RolePermissionSubject
): RoleManagementAccess {
  const canCreateRoles =
    hasPermission(user, rolePermissions.add) &&
    hasPermission(user, rolePermissions.menuTreeSelect)
  const canEditRoles =
    hasPermission(user, rolePermissions.edit) &&
    hasPermission(user, rolePermissions.query) &&
    hasPermission(user, rolePermissions.menuTreeSelect)
  const canChangeRoleStatus =
    hasPermission(user, rolePermissions.edit) &&
    hasPermission(user, rolePermissions.query)
  const canChangeRoleDataScope =
    hasPermission(user, rolePermissions.edit) &&
    hasPermission(user, rolePermissions.deptTreeSelect)
  const canDeleteRoles = hasPermission(user, rolePermissions.remove)

  return {
    canCreateRoles,
    canEditRoles,
    canChangeRoleStatus,
    canChangeRoleDataScope,
    canDeleteRoles,
    canBulkDeleteRoles: canDeleteRoles,
    hasRowActions:
      canEditRoles ||
      canChangeRoleStatus ||
      canChangeRoleDataScope ||
      canDeleteRoles,
  }
}

/** Role management access of the signed-in user. */
export function useRoleAccess() {
  return getRoleManagementAccess(useAuthStore((state) => state.user))
}

export function isProtectedSystemRole(roleId: string) {
  return roleId === SUPER_ADMIN_ROLE_ID
}
