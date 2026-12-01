import { createEntityDialogContext } from '@/components/entity-dialog-context'
import { type Role } from '../model'

export const {
  EntityDialogProvider: RolesProvider,
  useEntityDialog: useRoles,
} = createEntityDialogContext<Role, 'add' | 'edit' | 'delete'>('Roles')
