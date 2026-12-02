import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Panel } from '@/components/panel'
import { parseHitRate, type CacheStat } from '../model'

function buildChartData(stats: CacheStat[]) {
  return stats
    .toSorted((left, right) => right.hitCount - left.hitCount)
    .slice(0, 6)
    .map((stat) => ({
      name: stat.name.length > 12 ? `${stat.name.slice(0, 12)}...` : stat.name,
      hitRate: parseHitRate(stat.hitRate),
    }))
}

export function CacheHitChart({ stats }: { stats: CacheStat[] }) {
  const chartData = buildChartData(stats)

  return (
    <Panel title='命中率分布'>
      {chartData.length === 0 ? (
        <div className='flex h-full min-h-48 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground'>
          暂无缓存图表数据
        </div>
      ) : (
        <div className='h-full min-h-48 text-primary'>
          <ResponsiveContainer width='100%' height='100%'>
            <BarChart data={chartData}>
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
                dataKey='hitRate'
                fill='currentColor'
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  )
}
