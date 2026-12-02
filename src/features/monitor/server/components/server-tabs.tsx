import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Panel } from '@/components/panel'
import { getUsageVariant, type ServerInfo, toUsageChartData } from '../model'
import { InfoField, UsageBar } from './server-fields'

type ServerTabProps = { server: ServerInfo | undefined }

export function ServerOverviewTab({ server }: ServerTabProps) {
  const usageChartData = server ? toUsageChartData(server) : []

  return (
    <div className='grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] fit:min-h-full fit:auto-rows-[minmax(min-content,1fr)]'>
      <Panel title='资源占用对比'>
        {usageChartData.length === 0 ? (
          <div className='flex h-full min-h-48 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground'>
            服务资源数据加载中...
          </div>
        ) : (
          <div className='h-full min-h-48 text-primary'>
            <ResponsiveContainer width='100%' height='100%'>
              <BarChart data={usageChartData}>
                <CartesianGrid strokeDasharray='3 3' vertical={false} />
                <XAxis
                  dataKey='name'
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  domain={[0, 100]}
                />
                <ChartTooltip formatter={(value) => `${value}%`} />
                <Bar
                  dataKey='usage'
                  fill='currentColor'
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Panel>

      <Panel title='系统信息' sizing='content'>
        <div className='grid gap-4 sm:grid-cols-2'>
          <InfoField label='主机名' value={server?.sys.computerName ?? '-'} />
          <InfoField label='主机 IP' value={server?.sys.computerIp ?? '-'} />
          <InfoField label='操作系统' value={server?.sys.osName ?? '-'} />
          <InfoField label='系统架构' value={server?.sys.osArch ?? '-'} />
          <div className='sm:col-span-2'>
            <InfoField label='项目路径' value={server?.sys.userDir ?? '-'} />
          </div>
        </div>
      </Panel>
    </div>
  )
}

export function ServerJvmTab({ server }: ServerTabProps) {
  return (
    <div className='grid gap-4 xl:grid-cols-2 fit:min-h-full fit:auto-rows-[minmax(min-content,1fr)]'>
      <Panel title='JVM 基础信息' sizing='content'>
        <div className='grid gap-4 sm:grid-cols-2'>
          <InfoField label='JVM 名称' value={server?.jvm.name ?? '-'} />
          <InfoField label='Java 版本' value={server?.jvm.version ?? '-'} />
          <InfoField label='启动时间' value={server?.jvm.startTime ?? '-'} />
          <InfoField label='运行时长' value={server?.jvm.runTime ?? '-'} />
          <div className='sm:col-span-2'>
            <InfoField label='JAVA_HOME' value={server?.jvm.home ?? '-'} />
          </div>
        </div>
      </Panel>

      <Panel title='JVM 内存详情' sizing='content'>
        <div className='space-y-4'>
          <div className='flex items-center gap-2'>
            <Badge variant={getUsageVariant(server?.jvm.usage ?? 0)}>
              {server ? `${server.jvm.usage}%` : '-'}
            </Badge>
            <span className='text-sm text-muted-foreground'>
              当前 JVM 使用率
            </span>
          </div>
          <UsageBar usage={server?.jvm.usage ?? 0} />
          <div className='grid gap-4 sm:grid-cols-2'>
            <InfoField label='已分配堆内存' value={server?.jvm.total ?? '-'} />
            <InfoField label='最大可用内存' value={server?.jvm.max ?? '-'} />
            <InfoField label='已使用内存' value={server?.jvm.used ?? '-'} />
            <InfoField label='空闲内存' value={server?.jvm.free ?? '-'} />
          </div>
        </div>
      </Panel>
    </div>
  )
}

export function ServerDiskTab({
  server,
  isLoading,
}: ServerTabProps & { isLoading: boolean }) {
  const diskRows = server
    ? server.sysFiles.toSorted((left, right) => right.usage - left.usage)
    : []

  return (
    <Panel title='磁盘使用情况' bodyClassName='p-0'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>盘符</TableHead>
            <TableHead className='w-36'>类型</TableHead>
            <TableHead className='w-32'>总量</TableHead>
            <TableHead className='w-32'>已用</TableHead>
            <TableHead className='w-32'>可用</TableHead>
            <TableHead className='w-40'>使用率</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className='text-center text-sm text-muted-foreground'
              >
                磁盘信息加载中...
              </TableCell>
            </TableRow>
          ) : diskRows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className='text-center text-sm text-muted-foreground'
              >
                暂无磁盘信息
              </TableCell>
            </TableRow>
          ) : (
            diskRows.map((disk) => (
              <TableRow key={`${disk.dirName}-${disk.sysTypeName}`}>
                <TableCell>
                  <div className='space-y-1'>
                    <div className='font-medium'>{disk.dirName || '-'}</div>
                    <div className='text-xs text-muted-foreground'>
                      {disk.sysTypeName || '-'}
                    </div>
                  </div>
                </TableCell>
                <TableCell>{disk.typeName || '-'}</TableCell>
                <TableCell>{disk.total || '-'}</TableCell>
                <TableCell>{disk.used || '-'}</TableCell>
                <TableCell>{disk.free || '-'}</TableCell>
                <TableCell>
                  <div className='space-y-2'>
                    <Badge variant={getUsageVariant(disk.usage)}>
                      {disk.usage}%
                    </Badge>
                    <UsageBar usage={disk.usage} />
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Panel>
  )
}
