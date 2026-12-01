import { useId, useState } from 'react'
import {
  type QueryKey,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { type RowData, type Table } from '@tanstack/react-table'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DataTableBulkActions } from './bulk-actions'
import { type ServerTableFeatures } from './server-table-features'

type DeleteTarget = { id: string; name: string }

type DataTableBulkDeleteProps<TData extends RowData> = {
  table: Table<ServerTableFeatures, TData>
  /** Noun used in labels and toasts, e.g. 用户. */
  entityName: string
  getTargetName: (row: TData) => string
  deleteRows: (ids: string[]) => Promise<unknown>
  /** List query refreshed after a successful delete. */
  listQueryKey: QueryKey
  /** Consequence shown under the confirmation question. */
  warning: string
}

const CONFIRM_WORD = '删除'

/** Bulk-actions bar with a typed-confirmation delete of the selected rows. */
export function DataTableBulkDelete<TData extends RowData>({
  table,
  entityName,
  getTargetName,
  ...dialogProps
}: DataTableBulkDeleteProps<TData>) {
  const [deleteTargets, setDeleteTargets] = useState<DeleteTarget[] | null>(
    null
  )
  const label = `删除所选${entityName}`

  return (
    <>
      <DataTableBulkActions table={table} entityName={entityName}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='destructive'
              size='icon'
              onClick={() => {
                const targets = table
                  .getSelectedRowModel()
                  .rows.map(({ id, original }) => ({
                    id,
                    name: getTargetName(original),
                  }))
                if (targets.length > 0) setDeleteTargets(targets)
              }}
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
      </DataTableBulkActions>

      <BulkDeleteDialog
        {...dialogProps}
        table={table}
        entityName={entityName}
        targets={deleteTargets}
        onOpenChange={(open) => {
          if (!open) setDeleteTargets(null)
        }}
      />
    </>
  )
}

type BulkDeleteDialogProps<TData extends RowData> = Omit<
  DataTableBulkDeleteProps<TData>,
  'getTargetName'
> & {
  targets: DeleteTarget[] | null
  onOpenChange: (open: boolean) => void
}

function BulkDeleteDialog<TData extends RowData>({
  table,
  entityName,
  deleteRows,
  listQueryKey,
  warning,
  targets,
  onOpenChange,
}: BulkDeleteDialogProps<TData>) {
  const formId = useId()
  const [value, setValue] = useState('')
  const queryClient = useQueryClient()
  const selectedIds = new Set(
    table.getSelectedRowModel().rows.map((row) => row.id)
  )
  const validTargets = Boolean(
    targets?.length && targets.every(({ id }) => selectedIds.has(id))
  )

  const mutation = useMutation({
    mutationFn: deleteRows,
    onSuccess: async (_, ids) => {
      toast.success(`已删除 ${ids.length} 个${entityName}。`)
      onOpenChange(false)
      setValue('')
      table.resetRowSelection()
      await queryClient.invalidateQueries({ queryKey: listQueryKey })
    },
  })

  const handleDelete = () => {
    if (value.trim() !== CONFIRM_WORD) {
      toast.error(`请输入“${CONFIRM_WORD}”以确认操作。`)
      return
    }

    if (!targets || !validTargets || mutation.isPending) return
    mutation.mutate(targets.map(({ id }) => id))
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setValue('')
    }

    onOpenChange(nextOpen)
  }

  return (
    <ConfirmDialog
      open={targets !== null}
      onOpenChange={handleOpenChange}
      form={formId}
      disabled={
        !validTargets || value.trim() !== CONFIRM_WORD || mutation.isPending
      }
      isLoading={mutation.isPending}
      title={
        <span className='text-destructive'>
          <AlertTriangle
            className='me-1 inline-block stroke-destructive'
            size={18}
          />{' '}
          删除 {targets?.length ?? 0} 个{entityName}
        </span>
      }
      desc={
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault()
            handleDelete()
          }}
          className='space-y-4'
        >
          <p className='mb-2'>
            确认删除已选{entityName}吗？
            <br />
            {warning}
          </p>

          <p>{targets?.map(({ name, id }) => name || id).join('、')}</p>
          {!validTargets && <p>列表已更新，请关闭后重新选择。</p>}

          <Label className='my-4 flex flex-col items-start gap-1.5'>
            <span>请输入“{CONFIRM_WORD}”确认：</span>
            <Input
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={`请输入“${CONFIRM_WORD}”进行确认`}
              autoFocus
            />
          </Label>

          <Alert variant='destructive'>
            <AlertTitle>警告</AlertTitle>
            <AlertDescription>
              请谨慎操作，此步骤执行后无法回滚。
            </AlertDescription>
          </Alert>
        </form>
      }
      confirmText='删除'
      destructive
    />
  )
}
