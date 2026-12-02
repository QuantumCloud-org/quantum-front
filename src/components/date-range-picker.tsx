import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent } from '@/components/ui/popover'
import { DatePickerTrigger } from './date-picker-trigger'
import {
  DATE_RANGE_PRESETS,
  formatDateRangeLabel,
  getPresetRange,
  type DayRange,
} from './date-range'

type Props = {
  value: DayRange | undefined
  onChange: (next: DayRange | undefined) => void
  placeholder?: string
  className?: string
}

/** Day-level range picker: presets on the left, two months on the right. */
export function DateRangePicker({
  value,
  onChange,
  placeholder = '选择时间范围',
  className,
}: Props) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <DatePickerTrigger
        label={value ? formatDateRangeLabel(value) : ''}
        placeholder={placeholder}
        onClear={() => onChange(undefined)}
        className={className}
      />
      <PopoverContent className='flex w-auto p-0' align='start'>
        <div className='flex flex-col gap-1 border-e p-2'>
          {DATE_RANGE_PRESETS.map(({ key, label }) => (
            <Button
              key={key}
              type='button'
              variant='ghost'
              size='sm'
              className='justify-start font-normal'
              onClick={() => {
                onChange(getPresetRange(key, new Date()))
                setOpen(false)
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        <Calendar
          mode='range'
          numberOfMonths={2}
          defaultMonth={value?.from}
          selected={value}
          onSelect={onChange}
        />
      </PopoverContent>
    </Popover>
  )
}
