import { useState } from 'react'
import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FormControl } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { TreeView, type TreeViewItem } from '@/components/ui/tree-view'

/** Parent id the backend uses for top-level nodes. */
const ROOT_ID = '0'

type TreeParentPickerProps = {
  value: string
  onChange: (value: string) => void
  items: TreeViewItem[]
  excludedIds: Set<string>
  /** Noun used in labels, e.g. 部门. */
  entityName: string
  disabled?: boolean
}

// Recomputes the folder/file type once filtering has pruned children.
function withChildren(item: TreeViewItem, children: TreeViewItem[]) {
  return {
    ...item,
    type: children.length > 0 ? 'folder' : 'file',
    children: children.length > 0 ? children : undefined,
  }
}

function filterExcludedItems(
  items: TreeViewItem[],
  excludedIds: Set<string>
): TreeViewItem[] {
  return items.flatMap((item) => {
    if (excludedIds.has(item.id)) {
      return []
    }

    return [
      withChildren(item, filterExcludedItems(item.children ?? [], excludedIds)),
    ]
  })
}

function filterItemsByName(
  items: TreeViewItem[],
  keyword: string
): TreeViewItem[] {
  return items.flatMap((item) => {
    const children = filterItemsByName(item.children ?? [], keyword)
    const isMatch = item.name.toLowerCase().includes(keyword)

    if (!isMatch && children.length === 0) {
      return []
    }

    return [withChildren(item, children)]
  })
}

function findItem(items: TreeViewItem[], id: string): TreeViewItem | undefined {
  for (const item of items) {
    if (item.id === id) {
      return item
    }

    const childMatch = findItem(item.children ?? [], id)
    if (childMatch) {
      return childMatch
    }
  }

  return undefined
}

function collectExpandableIds(items: TreeViewItem[]) {
  const ids = new Set<string>()

  function visit(branch: TreeViewItem[]) {
    branch.forEach((item) => {
      if ((item.children?.length ?? 0) > 0) {
        ids.add(item.id)
        visit(item.children ?? [])
      }
    })
  }

  visit(items)
  return ids
}

function collectAncestorIds(items: TreeViewItem[], targetId: string) {
  function visit(branch: TreeViewItem[], ancestors: string[]): string[] | null {
    for (const item of branch) {
      if (item.id === targetId) {
        return ancestors
      }

      const matched = visit(item.children ?? [], [...ancestors, item.id])
      if (matched) {
        return matched
      }
    }

    return null
  }

  return visit(items, []) ?? []
}

function resolveExpandedIds(
  items: TreeViewItem[],
  keyword: string,
  toggledIds: Set<string>,
  value: string
) {
  const defaultIds = keyword
    ? collectExpandableIds(items)
    : new Set(
        items
          .filter((item) => (item.children?.length ?? 0) > 0)
          .map((item) => item.id)
      )
  const expandedIds = new Set([...defaultIds, ...toggledIds])
  if (value) {
    collectAncestorIds(items, value).forEach((id) => expandedIds.add(id))
  }
  return expandedIds
}

/** Searchable tree popover for choosing a node's parent inside a form field. */
export function TreeParentPicker({
  value,
  onChange,
  items,
  excludedIds,
  entityName,
  disabled,
}: TreeParentPickerProps) {
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const normalizedKeyword = keyword.trim().toLowerCase()
  const availableItems = filterExcludedItems(items, excludedIds)
  const filteredItems = normalizedKeyword
    ? filterItemsByName(availableItems, normalizedKeyword)
    : availableItems
  const effectiveExpandedIds = resolveExpandedIds(
    filteredItems,
    normalizedKeyword,
    expandedIds,
    value
  )
  const realRoot = findItem(availableItems, ROOT_ID)
  const selectedLabel =
    value === ROOT_ID
      ? (realRoot?.name ?? `顶级${entityName}`)
      : (findItem(availableItems, value)?.name ?? `请选择上级${entityName}`)

  function select(id: string) {
    onChange(id)
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)

        if (!nextOpen) {
          setKeyword('')
        }
      }}
    >
      <PopoverTrigger asChild>
        <FormControl>
          <Button
            type='button'
            variant='outline'
            role='combobox'
            disabled={disabled}
            className={cn(
              'w-full justify-between font-normal',
              !value && 'text-muted-foreground'
            )}
          >
            <span className='truncate'>{selectedLabel}</span>
            <ChevronsUpDown className='ml-2 size-4 shrink-0 opacity-50' />
          </Button>
        </FormControl>
      </PopoverTrigger>

      <PopoverContent className='w-[360px] p-0' align='start'>
        <div className='border-b p-3'>
          <div className='relative'>
            <Search className='absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={`搜索上级${entityName}`}
              aria-label={`搜索上级${entityName}`}
              className='pl-9'
            />
          </div>
        </div>

        <div className='no-scrollbar max-h-[320px] overflow-auto p-2'>
          {!realRoot ? (
            <button
              type='button'
              className={cn(
                'mb-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent/70',
                value === ROOT_ID && 'bg-primary/10 text-primary'
              )}
              onClick={() => select(ROOT_ID)}
            >
              <Check
                className={cn(
                  'size-4 shrink-0',
                  value === ROOT_ID ? 'opacity-100' : 'opacity-0'
                )}
              />
              <span>顶级{entityName}</span>
            </button>
          ) : null}

          {filteredItems.length > 0 ? (
            <TreeView
              data={filteredItems}
              selectedId={value}
              expandedIds={effectiveExpandedIds}
              indentation={18}
              onSelect={(item) => select(item.id)}
              onToggleExpand={(id, isOpen) => {
                setExpandedIds((prev) => {
                  const next = new Set(prev)

                  if (isOpen) {
                    next.add(id)
                  } else {
                    next.delete(id)
                  }

                  return next
                })
              }}
            />
          ) : (
            <div className='px-3 py-6 text-center text-sm text-muted-foreground'>
              未找到匹配的{entityName}。
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
