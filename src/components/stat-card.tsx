import type { LucideIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type StatCardProps = {
  title: string
  value: string | number
  description?: string
  icon: LucideIcon
  /** Extra content below the value, e.g. a usage bar. */
  children?: React.ReactNode
}

/** Small statistics card for monitor page overviews. */
export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  children,
}: StatCardProps) {
  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        <Icon className='size-4 text-muted-foreground' />
      </CardHeader>
      <CardContent className='space-y-2'>
        <div className='text-2xl font-semibold tracking-tight'>{value}</div>
        {description ? (
          <p className='text-xs text-muted-foreground'>{description}</p>
        ) : null}
        {children}
      </CardContent>
    </Card>
  )
}
