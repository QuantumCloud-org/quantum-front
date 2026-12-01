import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { HeaderBreadcrumb } from './header-breadcrumb'
import { observeScrolledPast } from './scroll-sentinel'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    if (!fixed || !sentinelRef.current) return
    return observeScrolledPast(sentinelRef.current, 10, setScrolled)
  }, [fixed])

  return (
    <>
      {fixed && <div ref={sentinelRef} aria-hidden />}
      <header
        className={cn(
          'z-50 h-16',
          fixed && 'header-fixed peer/header sticky top-0 w-[inherit]',
          scrolled && fixed ? 'shadow' : 'shadow-none',
          className
        )}
        {...props}
      >
        <div
          className={cn(
            'relative flex h-full items-center gap-3 p-4 sm:gap-4',
            scrolled &&
              fixed &&
              'after:absolute after:inset-0 after:-z-10 after:bg-background/20 after:backdrop-blur-lg'
          )}
        >
          <SidebarTrigger
            variant='outline'
            className='max-md:size-9 max-md:[&_svg]:size-5!'
          />
          <Separator orientation='vertical' className='h-6' />
          <HeaderBreadcrumb />
          {children}
        </div>
      </header>
    </>
  )
}
