import { ConfirmDialog } from '@/components/confirm-dialog'
import { type DictDataState } from '../use-dict-data'
import { type DictTypesState } from '../use-dict-types'
import { DictDataDialog } from './dict-data-dialog'
import { DictTypeDialog } from './dict-type-dialog'

type DictDialogsProps = {
  types: DictTypesState
  data: DictDataState
}

function DictEditDialogs({ types, data }: DictDialogsProps) {
  const { editingType } = types
  const { editingData } = data

  return (
    <>
      <DictTypeDialog
        open={types.dictTypeDialogOpen}
        onOpenChange={types.setDictTypeDialogOpen}
        initialData={editingType}
        isSaving={
          types.createTypeMutation.isPending ||
          types.updateTypeMutation.isPending
        }
        onSubmit={async (values) => {
          if (editingType) {
            await types.updateTypeMutation.mutateAsync({
              values,
              original: editingType,
            })
            return
          }

          await types.createTypeMutation.mutateAsync(values)
        }}
      />

      <DictDataDialog
        open={data.dictDataDialogOpen}
        onOpenChange={data.setDictDataDialogOpen}
        dictType={types.selectedType?.dictType ?? ''}
        initialData={editingData}
        isSaving={
          data.createDataMutation.isPending || data.updateDataMutation.isPending
        }
        onSubmit={async (values) => {
          if (editingData) {
            await data.updateDataMutation.mutateAsync({
              values,
              original: editingData,
            })
            return
          }

          await data.createDataMutation.mutateAsync(values)
        }}
      />
    </>
  )
}

export function DictDialogs({ types, data }: DictDialogsProps) {
  const { deleteTypeTarget } = types
  const { deleteDataTarget } = data

  return (
    <>
      <DictEditDialogs types={types} data={data} />

      <ConfirmDialog
        open={Boolean(deleteTypeTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            types.setDeleteTypeTarget(null)
          }
        }}
        handleConfirm={() => {
          if (deleteTypeTarget) {
            types.deleteTypeMutation.mutate(deleteTypeTarget.id)
          }
        }}
        isLoading={types.deleteTypeMutation.isPending}
        destructive
        title='删除字典分组'
        confirmText='确认删除'
        desc={`删除“${deleteTypeTarget?.dictName ?? ''}”后不可恢复；该分组下的字典项会同步删除。`}
      />

      <ConfirmDialog
        open={Boolean(deleteDataTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            data.setDeleteDataTarget(null)
          }
        }}
        handleConfirm={() => {
          if (deleteDataTarget) {
            data.deleteDataMutation.mutate(deleteDataTarget.id)
          }
        }}
        isLoading={data.deleteDataMutation.isPending}
        destructive
        title='删除字典项'
        confirmText='确认删除'
        desc={`删除“${deleteDataTarget?.dictLabel ?? ''}”后不可恢复，请确认当前字典项未被业务引用。`}
      />
    </>
  )
}
