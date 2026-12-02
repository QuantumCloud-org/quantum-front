import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  parseDateRangeParams,
  toDateRangeParams,
} from '@/components/date-range'
import { DateRangePicker } from '@/components/date-range-picker'

export type LoginLogSearchFormState = {
  username: string
  ipaddr: string
  status: string
  beginTime: string
  endTime: string
}

type Props = {
  value: LoginLogSearchFormState
  onChange: (next: LoginLogSearchFormState) => void
  onSubmit: () => void
  onReset: () => void
}

export function LoginLogSearchForm({
  value,
  onChange,
  onSubmit,
  onReset,
}: Props) {
  return (
    <div className='flex flex-wrap items-end gap-2'>
      <Input
        aria-label='账号'
        placeholder='账号'
        className='w-40'
        value={value.username}
        onChange={(e) => onChange({ ...value, username: e.target.value })}
      />
      <Input
        aria-label='IP'
        placeholder='IP'
        className='w-40'
        value={value.ipaddr}
        onChange={(e) => onChange({ ...value, ipaddr: e.target.value })}
      />
      <select
        aria-label='状态'
        className='h-9 rounded-md border bg-background px-3 text-sm'
        value={value.status}
        onChange={(e) => onChange({ ...value, status: e.target.value })}
      >
        <option value=''>全部状态</option>
        <option value='0'>成功</option>
        <option value='1'>失败</option>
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
