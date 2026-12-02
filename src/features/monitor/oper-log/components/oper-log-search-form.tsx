import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  parseDateRangeParams,
  toDateRangeParams,
} from '@/components/date-range'
import { DateRangePicker } from '@/components/date-range-picker'
import { BUSINESS_TYPE_OPTIONS } from '../data/business-type'

export type OperLogSearchFormState = {
  title: string
  operName: string
  businessType: string
  status: string
  beginTime: string
  endTime: string
}

type Props = {
  value: OperLogSearchFormState
  onChange: (next: OperLogSearchFormState) => void
  onSubmit: () => void
  onReset: () => void
}

export function OperLogSearchForm({
  value,
  onChange,
  onSubmit,
  onReset,
}: Props) {
  return (
    <div className='flex flex-wrap items-end gap-2'>
      <Input
        aria-label='模块'
        placeholder='模块'
        className='w-36'
        value={value.title}
        onChange={(e) => onChange({ ...value, title: e.target.value })}
      />
      <Input
        aria-label='操作人'
        placeholder='操作人'
        className='w-36'
        value={value.operName}
        onChange={(e) => onChange({ ...value, operName: e.target.value })}
      />
      <select
        aria-label='业务类型'
        className='h-9 rounded-md border bg-background px-3 text-sm'
        value={value.businessType}
        onChange={(e) => onChange({ ...value, businessType: e.target.value })}
      >
        <option value=''>全部业务类型</option>
        {BUSINESS_TYPE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <select
        aria-label='状态'
        className='h-9 rounded-md border bg-background px-3 text-sm'
        value={value.status}
        onChange={(e) => onChange({ ...value, status: e.target.value })}
      >
        <option value=''>全部状态</option>
        <option value='0'>正常</option>
        <option value='1'>异常</option>
      </select>
      <DateRangePicker
        className='w-64'
        value={parseDateRangeParams(value.beginTime, value.endTime)}
        onChange={(range) => {
          const { beginTime = '', endTime = '' } = toDateRangeParams(range)
          onChange({ ...value, beginTime, endTime })
        }}
      />
      <Button size='sm' onClick={onSubmit}>
        查询
      </Button>
      <Button size='sm' variant='outline' onClick={onReset}>
        重置
      </Button>
    </div>
  )
}
