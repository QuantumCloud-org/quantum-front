import { startTransition } from 'react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Panel } from '@/components/panel'
import { parseHitRate, type CacheStat } from '../model'

function getHitRateVariant(
  hitRate: number
): 'default' | 'secondary' | 'destructive' {
  if (hitRate >= 85) return 'default'
  if (hitRate >= 60) return 'secondary'
  return 'destructive'
}

type CacheTableProps = {
  stats: CacheStat[]
  isLoading: boolean
  currentCacheName: string
  setActiveCacheName: (name: string) => void
}

export function CacheTable({
  stats,
  isLoading,
  currentCacheName,
  setActiveCacheName,
}: CacheTableProps) {
  return (
    <Panel title='缓存列表' bodyClassName='p-0'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>缓存名称</TableHead>
            <TableHead className='w-28'>条目数</TableHead>
            <TableHead className='w-28'>命中</TableHead>
            <TableHead className='w-28'>未命中</TableHead>
            <TableHead className='w-28'>命中率</TableHead>
            <TableHead className='w-20 text-right'>操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className='text-center text-sm text-muted-foreground'
              >
                缓存统计加载中...
              </TableCell>
            </TableRow>
          ) : stats.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className='text-center text-sm text-muted-foreground'
              >
                暂无缓存统计
              </TableCell>
            </TableRow>
          ) : (
            stats.map((stat) => {
              const hitRate = parseHitRate(stat.hitRate)
              const isActive = stat.name === currentCacheName
              return (
                <TableRow
                  key={stat.name}
                  className={cn(isActive && 'bg-muted/40')}
                >
                  <TableCell>
                    <button
                      type='button'
                      className='text-left font-medium hover:text-primary'
                      onClick={() => {
                        startTransition(() => {
                          setActiveCacheName(stat.name)
                        })
                      }}
                    >
                      {stat.name}
                    </button>
                  </TableCell>
                  <TableCell>{stat.size}</TableCell>
                  <TableCell>{stat.hitCount}</TableCell>
                  <TableCell>{stat.missCount}</TableCell>
                  <TableCell>
                    <Badge variant={getHitRateVariant(hitRate)}>
                      {stat.hitRate || '0.00%'}
                    </Badge>
                  </TableCell>
                  <TableCell className='text-right'>
                    <Button
                      type='button'
                      size='sm'
                      variant='ghost'
                      onClick={() => {
                        startTransition(() => {
                          setActiveCacheName(stat.name)
                        })
                      }}
                    >
                      查看
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </Panel>
  )
}
