import { getApiErrorMessage } from '@/lib/api-error'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Panel } from '@/components/panel'
import { type CacheDetail } from '../model'

type CacheDetailPanelProps = {
  detail: CacheDetail | undefined
  cacheName: string
  error: unknown
}

function DetailTile({
  label,
  value,
  className,
}: {
  label: string
  value: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('rounded-lg border bg-muted/20 p-4', className)}>
      <div className='text-sm text-muted-foreground'>{label}</div>
      <div className='mt-1 text-xl font-semibold'>{value}</div>
    </div>
  )
}

export function CacheDetailPanel({
  detail,
  cacheName,
  error,
}: CacheDetailPanelProps) {
  return (
    <Panel title='当前选中缓存' sizing='content'>
      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='rounded-lg border bg-muted/20 p-4'>
          <div className='text-sm text-muted-foreground'>缓存名称</div>
          <div className='mt-1 font-medium break-all'>
            {detail?.name || cacheName || '-'}
          </div>
        </div>
        <DetailTile label='命中率' value={detail?.hitRate || '-'} />
        <DetailTile label='命中次数' value={detail?.hitCount ?? 0} />
        <DetailTile label='未命中次数' value={detail?.missCount ?? 0} />
        <DetailTile label='淘汰次数' value={detail?.evictionCount ?? 0} />
        <DetailTile label='加载次数' value={detail?.loadCount ?? 0} />
        <DetailTile
          label='估算条目数'
          value={detail?.size ?? 0}
          className='sm:col-span-2'
        />
        {error ? (
          <Alert variant='destructive' className='sm:col-span-2'>
            <AlertTitle>缓存详情加载失败</AlertTitle>
            <AlertDescription>
              {getApiErrorMessage(error, '请稍后重试')}
            </AlertDescription>
          </Alert>
        ) : null}
      </div>
    </Panel>
  )
}
