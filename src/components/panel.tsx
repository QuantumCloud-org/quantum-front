import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'

export type PanelProps = {
  title?: React.ReactNode
  actions?: React.ReactNode
  /** Filters pinned between the header and the scrolling body. */
  toolbar?: React.ReactNode
  /** Pinned to the panel bottom; extra height stays above it. */
  footer?: React.ReactNode
  className?: string
  bodyClassName?: string
  children?: React.ReactNode
}

/**
 * Card that fills its flex/grid track: header and footer stay put, only the
 * body scrolls. The single source of panel chrome for feature pages.
 */
export function Panel({
  title,
  actions,
  toolbar,
  footer,
  className,
  bodyClassName,
  children,
}: PanelProps) {
  const hasHeader = title != null || actions != null

  return (
    <Card
      className={cn('min-h-0 flex-1 gap-0 overflow-hidden py-0', className)}
    >
      {hasHeader ? (
        <div className='flex min-h-14 flex-wrap items-center justify-between gap-2 border-b px-4 py-2'>
          <h2 className='min-w-0 truncate font-semibold'>{title}</h2>
          {actions != null ? (
            <div className='flex flex-wrap items-center gap-2'>{actions}</div>
          ) : null}
        </div>
      ) : null}
      {toolbar != null ? (
        <div className='border-b px-4 py-3'>{toolbar}</div>
      ) : null}
      <div className={cn('min-h-0 flex-1 overflow-auto p-4', bodyClassName)}>
        {children}
      </div>
      {footer != null ? (
        <div className='border-t px-4 py-3'>{footer}</div>
      ) : null}
    </Card>
  )
}
