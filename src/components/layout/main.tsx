import { cn } from '@/lib/utils'

type MainProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * Fill the viewport height left below the header. Children scroll inside
   * their own panels; the page itself never scrolls.
   */
  fixed?: boolean
  constrained?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Main({ fixed, className, constrained, ...props }: MainProps) {
  return (
    <main
      data-layout={fixed ? 'fixed' : 'auto'}
      className={cn(
        // Equal block padding keeps the bottom inset equal to the top one
        'flex flex-col gap-4 px-4 py-6',

        // If layout is fixed, make the main container flex and grow
        fixed && 'min-h-0 grow overflow-hidden',

        // Use a constrained content width only when explicitly requested
        constrained &&
          '@7xl/content:mx-auto @7xl/content:w-full @7xl/content:max-w-7xl',
        className
      )}
      {...props}
    />
  )
}
