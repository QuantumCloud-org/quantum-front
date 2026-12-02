import { queryOptions, useQuery } from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { Activity, Database, HardDrive, RefreshCw, Server } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/api-error'
import { queryKeys } from '@/lib/query-keys'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'
import { fetchServerInfo } from './api'
import { UsageBar } from './components/server-fields'
import {
  ServerDiskTab,
  ServerJvmTab,
  ServerOverviewTab,
} from './components/server-tabs'
import { buildServerOverview } from './model'

function OverviewCard({
  title,
  value,
  description,
  icon: Icon,
  usage,
}: {
  title: string
  value: string | number
  description?: string
  icon: typeof Server
  usage?: number
}) {
  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        <Icon className='size-4 text-muted-foreground' />
      </CardHeader>
      <CardContent className='space-y-3'>
        <div className='text-2xl font-semibold tracking-tight'>{value}</div>
        {description ? (
          <p className='text-xs text-muted-foreground'>{description}</p>
        ) : null}
        {typeof usage === 'number' ? <UsageBar usage={usage} /> : null}
      </CardContent>
    </Card>
  )
}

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
          <OverviewCard
            title='CPU 使用率'
            value={overview ? `${overview.cpuUsage}%` : '-'}
            icon={Activity}
            usage={overview?.cpuUsage}
          />
          <OverviewCard
            title='系统内存'
            value={overview ? `${overview.memoryUsage}%` : '-'}
            description={
              server
                ? `已用 ${server.mem.used} / 总计 ${server.mem.total}`
                : '等待数据'
            }
            icon={Database}
            usage={overview?.memoryUsage}
          />
          <OverviewCard
            title='JVM 内存'
            value={overview ? `${overview.jvmUsage}%` : '-'}
            description={
              server
                ? `已用 ${server.jvm.used} / 最大 ${server.jvm.max}`
                : '等待数据'
            }
            icon={Server}
            usage={overview?.jvmUsage}
          />
          <OverviewCard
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

        <Tabs defaultValue='overview' className='min-h-0 flex-1 gap-4'>
          <TabsList>
            <TabsTrigger value='overview'>资源概览</TabsTrigger>
            <TabsTrigger value='jvm'>JVM 详情</TabsTrigger>
            <TabsTrigger value='disk'>磁盘信息</TabsTrigger>
          </TabsList>

          <TabsContent value='overview' className='min-h-0'>
            <ServerOverviewTab server={server} />
          </TabsContent>
          <TabsContent value='jvm' className='min-h-0'>
            <ServerJvmTab server={server} />
          </TabsContent>
          <TabsContent value='disk' className='flex min-h-0'>
            <ServerDiskTab server={server} isLoading={serverQuery.isLoading} />
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
