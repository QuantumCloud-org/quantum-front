import { RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { SelectionBulkActions } from '@/components/data-table'

type LogPageActionsProps = {
  isRefreshing: boolean
  onRefresh: () => void
  /** Omitted when the account may not clean logs. */
  onClean?: () => void
}

export function LogPageActions({
  isRefreshing,
  onRefresh,
  onClean,
}: LogPageActionsProps) {
  return (
    <>
      <Button
        variant='outline'
        size='sm'
        onClick={onRefresh}
        disabled={isRefreshing}
      >
        <RefreshCw
          className={`mr-1 size-4 ${isRefreshing ? 'animate-spin' : ''}`}
        />
        刷新
      </Button>
      {onClean ? (
        <Button variant='destructive' size='sm' onClick={onClean}>
          清空
        </Button>
      ) : null}
    </>
  )
}

type LogBulkActionsProps = {
  entityName: string
  selectedCount: number
  onClearSelection: () => void
  onDelete: () => void
}

export function LogBulkActions({
  entityName,
  selectedCount,
  onClearSelection,
  onDelete,
}: LogBulkActionsProps) {
  const label = `删除所选${entityName}`

  return (
    <SelectionBulkActions
      selectedCount={selectedCount}
      entityName={entityName}
      onClearSelection={onClearSelection}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant='destructive'
            size='icon'
            onClick={onDelete}
            className='size-8'
            aria-label={label}
            title={label}
          >
            <Trash2 />
            <span className='sr-only'>{label}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </SelectionBulkActions>
  )
}
