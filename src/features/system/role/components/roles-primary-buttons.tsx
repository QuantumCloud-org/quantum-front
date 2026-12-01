import { ShieldPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRoleAccess } from '../access'
import { useRoles } from './roles-dialog-context'

export function RolesPrimaryButtons() {
  const { setOpen } = useRoles()
  const { canCreateRoles } = useRoleAccess()

  if (!canCreateRoles) {
    return null
  }

  return (
    <Button className='space-x-1' onClick={() => setOpen('add')}>
      <span>新建角色</span> <ShieldPlus size={18} />
    </Button>
  )
}
