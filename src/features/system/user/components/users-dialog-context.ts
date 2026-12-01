import { createEntityDialogContext } from '@/components/entity-dialog-context'
import { type User } from '../data/schema'

export const {
  EntityDialogProvider: UsersProvider,
  useEntityDialog: useUsers,
} = createEntityDialogContext<User, 'add' | 'edit' | 'delete'>('Users')
