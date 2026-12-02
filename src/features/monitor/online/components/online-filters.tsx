import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { type OnlineUserFilters } from '../model'

type OnlineFiltersProps = {
  filters: OnlineUserFilters
  hasFilters: boolean
  updateFilter: <K extends keyof OnlineUserFilters>(
    key: K,
    value: OnlineUserFilters[K]
  ) => void
  resetFilters: () => void
}

export function OnlineFilters({
  filters,
  hasFilters,
  updateFilter,
  resetFilters,
}: OnlineFiltersProps) {
  return (
    <div className='flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between'>
      <div className='flex flex-1 flex-wrap items-center gap-2'>
        <Input
          aria-label='账号'
          value={filters.username}
          onChange={(event) => updateFilter('username', event.target.value)}
          placeholder='按账号检索...'
          className='h-8 w-[150px] lg:w-[180px]'
        />
        <Input
          aria-label='昵称'
          value={filters.nickname}
          onChange={(event) => updateFilter('nickname', event.target.value)}
          placeholder='按昵称检索...'
          className='h-8 w-[150px] lg:w-[180px]'
        />
        <Input
          aria-label='部门'
          value={filters.deptName}
          onChange={(event) => updateFilter('deptName', event.target.value)}
          placeholder='按部门检索...'
          className='h-8 w-[150px] lg:w-[180px]'
        />
        <Input
          aria-label='IP'
          value={filters.loginIp}
          onChange={(event) => updateFilter('loginIp', event.target.value)}
          placeholder='按 IP 检索...'
          className='h-8 w-[150px] lg:w-[180px]'
        />
        <Input
          aria-label='地点'
          value={filters.loginLocation}
          onChange={(event) =>
            updateFilter('loginLocation', event.target.value)
          }
          placeholder='按地点检索...'
          className='h-8 w-[150px] lg:w-[180px]'
        />
        <Input
          aria-label='设备'
          value={filters.device}
          onChange={(event) => updateFilter('device', event.target.value)}
          placeholder='按设备检索...'
          className='h-8 w-[150px] lg:w-[180px]'
        />
        {hasFilters ? (
          <Button
            type='button'
            variant='ghost'
            onClick={resetFilters}
            className='h-8 px-2 lg:px-3'
          >
            重置
          </Button>
        ) : null}
      </div>
    </div>
  )
}
