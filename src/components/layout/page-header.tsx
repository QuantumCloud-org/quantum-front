type PageHeaderProps = {
  title: React.ReactNode
  actions?: React.ReactNode
}

/**
 * Page title row: title on the left, page-level actions on the right.
 * Deliberately has no description slot; the layout explains the page.
 */
export function PageHeader({ title, actions }: PageHeaderProps) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-4'>
      <h1 className='flex items-center gap-2 text-2xl font-bold tracking-tight'>
        {title}
      </h1>
      {actions != null ? (
        <div className='flex flex-wrap items-center gap-2'>{actions}</div>
      ) : null}
    </div>
  )
}
