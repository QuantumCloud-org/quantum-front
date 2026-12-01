import { SignOutDialog } from '@/app/layout/sign-out-dialog'
import { LogOut } from 'lucide-react'
import useDialogState from '@/hooks/use-dialog-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChangePasswordForm } from './change-password-form'

export function ForcedPasswordChange() {
  const [open, setOpen] = useDialogState()

  return (
    <div className='flex min-h-svh items-center justify-center p-4'>
      <Card className='w-full max-w-md'>
        <CardHeader className='flex items-center justify-between'>
          <CardTitle className='text-lg tracking-tight'>修改密码</CardTitle>
          <Button variant='ghost' size='sm' onClick={() => setOpen(true)}>
            <LogOut />
            退出登录
          </Button>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </div>
  )
}
