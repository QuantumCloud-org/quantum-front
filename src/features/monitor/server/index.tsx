import { queryOptions, useQuery } from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { Activity, Database, HardDrive, RefreshCw, Server } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/api-error'
import { queryKeys } from '@/lib/query-keys'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'
import { StatCard } from '@/components/stat-card'
import { fetchServerInfo } from './api'
import { UsageBar } from './components/server-fields'
import {
  ServerDiskTab,
  ServerJvmTab,
  ServerOverviewTab,
} from './components/server-tabs'
import { buildServerOverview } from './model'

export function ServerMonitorPage() {
  const serverQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.serverInfo(),
      queryFn: fetchServerInfo,
    })
  )

  const server = serverQuery.data
  const overview = server ? buildServerOverview(server) : null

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
          title='服务监控'
          actions={
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                void serverQuery.refetch()
              }}
              disabled={serverQuery.isFetching}
            >
              <RefreshCw
                className={serverQuery.isFetching ? 'animate-spin' : undefined}
              />
              刷新数据
            </Button>
          }
        />

        {serverQuery.error ? (
          <Alert variant='destructive'>
            <AlertTitle>服务监控加载失败</AlertTitle>
            <AlertDescription>
              {getApiErrorMessage(serverQuery.error, '请稍后重试')}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-4'>
          <StatCard
            title='CPU 使用率'
            value={overview ? `${overview.cpuUsage}%` : '-'}
            icon={Activity}
          >
            {overview ? <UsageBar usage={overview.cpuUsage} /> : null}
          </StatCard>
          <StatCard
            title='系统内存'
            value={overview ? `${overview.memoryUsage}%` : '-'}
            description={
              server
                ? `已用 ${server.mem.used} / 总计 ${server.mem.total}`
                : '等待数据'
            }
            icon={Database}
          >
            {overview ? <UsageBar usage={overview.memoryUsage} /> : null}
          </StatCard>
          <StatCard
            title='JVM 内存'
            value={overview ? `${overview.jvmUsage}%` : '-'}
            description={
              server
                ? `已用 ${server.jvm.used} / 最大 ${server.jvm.max}`
                : '等待数据'
            }
            icon={Server}
          >
            {overview ? <UsageBar usage={overview.jvmUsage} /> : null}
          </StatCard>
          <StatCard
            title='磁盘分区'
            value={overview?.diskCount ?? '-'}
            description={
              overview
                ? `${overview.osName || '未知系统'} · 运行 ${overview.runtime || '-'}`
                : '等待数据'
            }
            icon={HardDrive}
          />
        </div>

        <Tabs defaultValue='overview' className='flex-1 gap-4'>
          <TabsList>
            <TabsTrigger value='overview'>资源概览</TabsTrigger>
            <TabsTrigger value='jvm'>JVM 详情</TabsTrigger>
            <TabsTrigger value='disk'>磁盘信息</TabsTrigger>
          </TabsList>

          <TabsContent value='overview'>
            <ServerOverviewTab server={server} />
          </TabsContent>
          <TabsContent value='jvm'>
            <ServerJvmTab server={server} />
          </TabsContent>
          <TabsContent value='disk' className='flex'>
            <ServerDiskTab server={server} isLoading={serverQuery.isLoading} />
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
