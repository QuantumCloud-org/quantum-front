import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TableCard } from '@/components/data-table'
import { Panel } from '@/components/panel'
import { SelectDropdown } from '@/components/select-dropdown'
import { statusOptions } from '../dict-status'
import { type DictType } from '../model'
import { type DictDataState } from '../use-dict-data'
import { DictDataTable } from './dict-data-table'

type DictDataAccess = {
  canAdd: boolean
  canEdit: boolean
  canRemove: boolean
  canListData: boolean
}

type DictDataPanelProps = {
  selectedType: DictType | null
  data: DictDataState
  access: DictDataAccess
}

function DictDataFilters({ selectedType, data }: DictDataPanelProps) {
  return (
    <div className='grid gap-2 md:grid-cols-[280px_140px] md:justify-start'>
      <Input
        aria-label='字典名称'
        value={data.dataKeyword}
        onChange={(event) => {
          data.setDataKeyword(event.target.value)
          data.setDataPage(1)
        }}
        placeholder='按字典名称检索'
        disabled={!selectedType}
      />
      <SelectDropdown
        aria-label='字典状态'
        isControlled
        withFormControl={false}
        value={data.dataStatus}
        onValueChange={(value) => {
          data.setDataStatus(value)
          data.setDataPage(1)
        }}
        items={statusOptions.map((option) => ({ ...option }))}
        disabled={!selectedType}
      />
    </div>
  )
}

export function DictDataPanel(props: DictDataPanelProps) {
  const { selectedType, data, access } = props
  const chrome = {
    title: selectedType ? selectedType.dictName : '字典项',
    actions: access.canAdd ? (
      <Button
        type='button'
        size='sm'
        onClick={data.openCreateDataDialog}
        disabled={!selectedType}
      >
        <Plus />
        添加字典项
      </Button>
    ) : undefined,
    toolbar: <DictDataFilters {...props} />,
  }

  if (!selectedType || !access.canListData) {
    return (
      <Panel {...chrome}>
        <div className='flex h-full items-center justify-center text-sm text-muted-foreground'>
          {selectedType
            ? '当前账号没有查看字典项列表的权限。'
            : '请选择字典分组。'}
        </div>
      </Panel>
    )
  }

  return (
    <TableCard {...chrome} table={data.dataTable}>
      <DictDataTable
        records={data.dictData}
        isPending={data.dictDataQuery.isPending}
        isError={data.dictDataQuery.isError}
        onEdit={access.canEdit ? data.openDataEditor.mutate : undefined}
        isOpeningEditor={data.openDataEditor.isPending}
        onDelete={access.canRemove ? data.setDeleteDataTarget : undefined}
      />
    </TableCard>
  )
}
