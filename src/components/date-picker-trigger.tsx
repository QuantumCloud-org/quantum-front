import { CalendarIcon, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { PopoverTrigger } from '@/components/ui/popover'

type Props = {
  label: string
  placeholder: string
  onClear: () => void
  className?: string
}

/** Input-styled popover trigger with an inline clear button, shared by the date pickers. */
export function DatePickerTrigger({
  label,
  placeholder,
  onClear,
  className,
}: Props) {
  return (
    <div className={cn('relative', className)}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          className={cn(
            'w-full justify-start border-input bg-transparent px-3 font-normal dark:bg-input/30',
            label ? 'pe-9' : 'text-muted-foreground'
          )}
        >
          <CalendarIcon className='text-muted-foreground' />
          <span className='truncate'>{label || placeholder}</span>
        </Button>
      </PopoverTrigger>
      {label ? (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          aria-label='清除'
          className='absolute end-1 top-1/2 size-7 -translate-y-1/2 text-muted-foreground'
          onClick={onClear}
        >
          <X />
        </Button>
      ) : null}
    </div>
  )
}
