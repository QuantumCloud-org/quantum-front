import { BookOpenText, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SelectDropdown } from '@/components/select-dropdown'
import { getStatusBadge, statusOptions } from '../dict-status'
import { type DictType } from '../model'
import { type DictTypesState } from '../use-dict-types'

type DictTypeAccess = { canAdd: boolean; canEdit: boolean; canRemove: boolean }

type DictTypePanelProps = {
  types: DictTypesState
  access: DictTypeAccess
  /** Called when the type filters or selection change the data scope. */
  onScopeChange: () => void
}

type DictTypeItemProps = {
  item: DictType
  isActive: boolean
  types: DictTypesState
  access: DictTypeAccess
  onSelect: () => void
}

function DictTypeItem({
  item,
  isActive,
  types,
  access,
  onSelect,
}: DictTypeItemProps) {
  const statusMeta = getStatusBadge(item.status)

  return (
    <div
      role='button'
      tabIndex={0}
      className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors ${
        isActive ? 'bg-primary/8' : 'hover:bg-muted/40'
      }`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect()
        }
      }}
    >
      <div className='min-w-0 space-y-1'>
        <div className='flex items-center gap-2'>
          <BookOpenText className='size-4 text-muted-foreground' />
          <span className='truncate font-medium'>{item.dictName}</span>
        </div>
        <div className='flex min-w-0 items-center gap-2 text-xs text-muted-foreground'>
          <span
            className='max-w-[230px] truncate rounded-md bg-muted px-1.5 py-0.5 font-mono'
            title={item.dictType}
          >
            {item.dictType}
          </span>
          <Badge
            variant='outline'
            className={`shrink-0 px-1.5 py-0 text-[10px] ${statusMeta.className}`}
          >
            {statusMeta.label}
          </Badge>
        </div>
      </div>

      {(access.canEdit || access.canRemove) && (
        <div
          className='flex shrink-0 items-center gap-1 self-center'
          onClick={(event) => event.stopPropagation()}
        >
          {access.canEdit ? (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              disabled={types.openTypeEditor.isPending}
              onClick={() => types.openTypeEditor.mutate(item)}
            >
              编辑
            </Button>
          ) : null}
          {access.canRemove ? (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              className='text-destructive hover:text-destructive'
              onClick={() => types.setDeleteTypeTarget(item)}
            >
              删除
            </Button>
          ) : null}
        </div>
      )}
    </div>
  )
}

function DictTypeFilters({ types, access, onScopeChange }: DictTypePanelProps) {
  return (
    <CardHeader className='border-b px-4 py-3'>
      <div className='space-y-3'>
        <div className='flex items-center justify-between gap-2'>
          <CardTitle className='text-base'>字典分组</CardTitle>
          {access.canAdd ? (
            <Button
              type='button'
              size='sm'
              onClick={types.openCreateTypeDialog}
            >
              <Plus />
              添加分组
            </Button>
          ) : null}
        </div>
        <div className='grid grid-cols-[minmax(0,1fr)_112px] gap-2'>
          <Input
            value={types.typeKeyword}
            onChange={(event) => {
              types.setTypeKeyword(event.target.value)
              onScopeChange()
            }}
            placeholder='搜索分组名称'
          />
          <SelectDropdown
            isControlled
            withFormControl={false}
            value={types.typeStatus}
            onValueChange={(value) => {
              types.setTypeStatus(value)
              onScopeChange()
            }}
            items={statusOptions.map((option) => ({ ...option }))}
          />
        </div>
      </div>
    </CardHeader>
  )
}

export function DictTypePanel(props: DictTypePanelProps) {
  const { types, access, onScopeChange } = props
  const { dictTypes } = types

  return (
    <Card className='h-full overflow-hidden py-0'>
      <DictTypeFilters {...props} />
      <CardContent className='p-0'>
        <div className='max-h-[calc(100vh-18rem)] overflow-auto'>
          {types.isPending ? (
            <div className='px-4 py-6 text-sm text-muted-foreground'>
              字典分组加载中...
            </div>
          ) : dictTypes.length === 0 ? (
            <div className='px-4 py-8 text-center text-sm text-muted-foreground'>
              当前没有可展示的字典分组。
            </div>
          ) : (
            <div className='divide-y'>
              {dictTypes.map((item) => (
                <DictTypeItem
                  key={item.id}
                  item={item}
                  isActive={item.id === types.resolvedSelectedTypeId}
                  types={types}
                  access={access}
                  onSelect={() => {
                    types.setSelectedTypeId(item.id)
                    onScopeChange()
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
