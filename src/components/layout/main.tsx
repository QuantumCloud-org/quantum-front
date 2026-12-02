import { cn } from '@/lib/utils'

type MainProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * On fit viewports (lg and >=640px tall) fill the height left below the
   * header so children scroll inside their own panels. Smaller viewports
   * behave like auto and the page scrolls.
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

        // If layout is fixed on a fit viewport, grow into the remaining
        // height; scroll only as a fallback when panels hit their min height
        fixed && 'fit:min-h-0 fit:grow fit:overflow-y-auto',

        // Use a constrained content width only when explicitly requested
        constrained &&
          '@7xl/content:mx-auto @7xl/content:w-full @7xl/content:max-w-7xl',
        className
      )}
      {...props}
    />
  )
}
