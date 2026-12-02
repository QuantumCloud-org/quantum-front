import { RefreshCw, Trash2, Upload as UploadIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { SelectionBulkActions } from '@/components/data-table'

type FileBulkActionsProps = {
  selectedCount: number
  onClearSelection: () => void
  onDelete: () => void
}

export function FileBulkActions({
  selectedCount,
  onClearSelection,
  onDelete,
}: FileBulkActionsProps) {
  return (
    <SelectionBulkActions
      selectedCount={selectedCount}
      entityName='文件'
      onClearSelection={onClearSelection}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant='destructive'
            size='icon'
            onClick={onDelete}
            className='size-8'
            aria-label='删除所选文件'
            title='删除所选文件'
          >
            <Trash2 />
            <span className='sr-only'>删除所选文件</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>删除所选文件</p>
        </TooltipContent>
      </Tooltip>
    </SelectionBulkActions>
  )
}

type FilePageActionsProps = {
  isRefreshing: boolean
  onRefresh: () => void
  /** Omitted when the account may not upload. */
  onUpload?: () => void
}

export function FilePageActions({
  isRefreshing,
  onRefresh,
  onUpload,
}: FilePageActionsProps) {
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
      {onUpload ? (
        <Button size='sm' onClick={onUpload}>
          <UploadIcon className='mr-1 size-4' />
          上传文件
        </Button>
      ) : null}
    </>
  )
}
