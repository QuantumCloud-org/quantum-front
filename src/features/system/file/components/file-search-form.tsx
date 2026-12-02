import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export type FileSearchState = {
  originalName: string
  extension: string
}

type Props = {
  value: FileSearchState
  onChange: (next: FileSearchState) => void
  onSubmit: () => void
  onReset: () => void
}

export function FileSearchForm({ value, onChange, onSubmit, onReset }: Props) {
  return (
    <div className='flex flex-wrap items-end gap-2'>
      <Input
        aria-label='文件名'
        placeholder='文件名'
        className='w-40'
        value={value.originalName}
        onChange={(e) => onChange({ ...value, originalName: e.target.value })}
      />
      <Input
        aria-label='扩展名'
        placeholder='扩展名 (如 pdf)'
        className='w-36'
        value={value.extension}
        onChange={(e) =>
          onChange({ ...value, extension: e.target.value.toLowerCase() })
        }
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
