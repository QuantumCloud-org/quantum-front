import { useState } from 'react'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { Database, RefreshCw, Server, ShieldCheck } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/api-error'
import { queryKeys } from '@/lib/query-keys'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'
import { StatCard } from '@/components/stat-card'
import { fetchCacheDetail, fetchCacheStats } from './api'
import { CacheDetailPanel } from './components/cache-detail-panel'
import { CacheHitChart } from './components/cache-hit-chart'
import { CacheTable } from './components/cache-table'
import { buildCacheOverview } from './model'

export function CacheMonitorPage() {
  const [activeCacheName, setActiveCacheName] = useState('')

  const cacheListQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.cacheList(),
      queryFn: fetchCacheStats,
    })
  )

  const stats = cacheListQuery.data ?? []
  const currentCacheName =
    activeCacheName && stats.some((item) => item.name === activeCacheName)
      ? activeCacheName
      : (stats[0]?.name ?? '')

  const cacheDetailQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.cacheDetail(currentCacheName),
      queryFn: () => fetchCacheDetail(currentCacheName),
      enabled: currentCacheName.length > 0,
    })
  )

  const overview = buildCacheOverview(stats)
  const activeDetail = cacheDetailQuery.data

  return (
    <>
      <Header fixed>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed>
        <PageHeader
          title='缓存监控'
          actions={
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                void cacheListQuery.refetch()
                if (currentCacheName) {
                  void cacheDetailQuery.refetch()
                }
              }}
              disabled={
                cacheListQuery.isFetching || cacheDetailQuery.isFetching
              }
            >
              <RefreshCw
                className={
                  cacheListQuery.isFetching || cacheDetailQuery.isFetching
                    ? 'animate-spin'
                    : undefined
                }
              />
              刷新数据
            </Button>
          }
        />

        {cacheListQuery.error ? (
          <Alert variant='destructive'>
            <AlertTitle>缓存统计加载失败</AlertTitle>
            <AlertDescription>
              {getApiErrorMessage(cacheListQuery.error, '请稍后重试')}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-4'>
          <StatCard
            title='缓存区域'
            value={overview.cacheCount}
            icon={Database}
          />
          <StatCard
            title='缓存条目'
            value={overview.totalEntries}
            icon={ShieldCheck}
          />
          <StatCard
            title='命中次数'
            value={overview.totalHits}
            icon={Database}
          />
          <StatCard
            title='平均命中率'
            value={`${overview.averageHitRate}%`}
            icon={Server}
          />
        </div>

        <div className='grid flex-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] fit:auto-rows-[minmax(min-content,1fr)]'>
          <div className='flex xl:row-span-2'>
            <CacheTable
              stats={stats}
              isLoading={cacheListQuery.isLoading}
              currentCacheName={currentCacheName}
              setActiveCacheName={setActiveCacheName}
            />
          </div>
          <CacheHitChart stats={stats} />
          <CacheDetailPanel
            detail={activeDetail}
            cacheName={currentCacheName}
            error={cacheDetailQuery.error}
          />
        </div>
      </Main>
    </>
  )
}
