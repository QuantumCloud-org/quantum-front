import { Plus } from 'lucide-react'
import { formatDateTime } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { DataTablePagination } from '@/components/data-table'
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

function DictDataList({ selectedType, data, access }: DictDataPanelProps) {
  if (!selectedType) {
    return (
      <div className='rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground'>
        左侧选择一个字典分组后，这里会显示对应的字典项列表。
      </div>
    )
  }

  if (!access.canListData) {
    return (
      <div className='rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground'>
        当前账号没有查看字典项列表的权限。
      </div>
    )
  }

  return (
    <>
      <DictDataTable
        records={data.dictData}
        isPending={data.dictDataQuery.isPending}
        isError={data.dictDataQuery.isError}
        onEdit={access.canEdit ? data.openDataEditor.mutate : undefined}
        isOpeningEditor={data.openDataEditor.isPending}
        onDelete={access.canRemove ? data.setDeleteDataTarget : undefined}
      />
      <DataTablePagination table={data.dataTable} />
    </>
  )
}

export function DictDataPanel(props: DictDataPanelProps) {
  const { selectedType, data, access } = props

  return (
    <Card className='h-full overflow-hidden py-0'>
      <CardHeader className='flex min-h-[112px] items-center border-b px-6 py-3'>
        <div className='flex w-full flex-wrap items-center justify-between gap-3'>
          <div className='space-y-1'>
            <CardTitle>
              {selectedType ? `字典项：${selectedType.dictName}` : '字典项'}
            </CardTitle>
            <p className='text-sm text-muted-foreground'>
              {selectedType
                ? `分组编码：${selectedType.dictType}，创建时间：${formatDateTime(selectedType.createTime)}`
                : '请选择左侧分组后维护字典项。'}
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            {access.canAdd ? (
              <Button
                type='button'
                onClick={data.openCreateDataDialog}
                disabled={!selectedType}
              >
                <Plus />
                添加字典项
              </Button>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent className='space-y-3 px-6 pt-2 pb-5'>
        <div className='grid gap-2 md:grid-cols-[280px_140px] md:justify-start'>
          <Input
            value={data.dataKeyword}
            onChange={(event) => {
              data.setDataKeyword(event.target.value)
              data.setDataPage(1)
            }}
            placeholder='按字典名称检索'
            disabled={!selectedType}
          />
          <SelectDropdown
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

        <DictDataList {...props} />
      </CardContent>
    </Card>
  )
}
