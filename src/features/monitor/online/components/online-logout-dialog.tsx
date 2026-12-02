import { ConfirmDialog } from '@/components/confirm-dialog'
import { type OnlineUser } from '../model'

type OnlineLogoutDialogProps = {
  target: OnlineUser | null
  isLoading: boolean
  onClose: () => void
  onConfirm: (tokenId: string) => void
}

export function OnlineLogoutDialog({
  target,
  isLoading,
  onClose,
  onConfirm,
}: OnlineLogoutDialogProps) {
  return (
    <ConfirmDialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title='确认强制下线'
      desc={
        target ? (
          <div className='space-y-2 text-sm'>
            <p>
              将立即终止 <span className='font-medium'>{target.username}</span>{' '}
              当前选中的登录会话。
            </p>
            <p className='text-muted-foreground'>
              会话 Token：{target.tokenId}
            </p>
          </div>
        ) : (
          ''
        )
      }
      destructive
      confirmText='确认强退'
      isLoading={isLoading}
      handleConfirm={() => {
        if (!target) return
        onConfirm(target.tokenId)
      }}
    />
  )
}
