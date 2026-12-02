import { useState } from 'react'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent } from '@/components/ui/popover'
import { DatePickerTrigger } from './date-picker-trigger'
import { formatDay } from './date-range'

type Props = {
  value: Date | undefined
  onChange: (next: Date | undefined) => void
  placeholder?: string
  className?: string
}

/** Single-day picker sharing the range picker's trigger style. */
export function DatePicker({
  value,
  onChange,
  placeholder = '选择日期',
  className,
}: Props) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <DatePickerTrigger
        label={value ? formatDay(value) : ''}
        placeholder={placeholder}
        onClear={() => onChange(undefined)}
        className={className}
      />
      <PopoverContent className='w-auto p-0' align='start'>
        <Calendar
          mode='single'
          defaultMonth={value}
          selected={value}
          onSelect={(next) => {
            onChange(next)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
