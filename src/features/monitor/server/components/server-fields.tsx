export function UsageBar({ usage }: { usage: number }) {
  const safeUsage = Math.max(0, Math.min(usage, 100))

  return (
    <div className='space-y-2'>
      <div className='flex items-center justify-between text-xs text-muted-foreground'>
        <span>使用率</span>
        <span>{safeUsage}%</span>
      </div>
      <div className='h-2 rounded-full bg-muted'>
        <div
          className='h-2 rounded-full bg-primary transition-all'
          style={{ width: `${safeUsage}%` }}
        />
      </div>
    </div>
  )
}

export function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-lg border bg-muted/20 p-4'>
      <div className='text-sm text-muted-foreground'>{label}</div>
      <div className='mt-1 font-medium break-all'>{value || '-'}</div>
    </div>
  )
}
