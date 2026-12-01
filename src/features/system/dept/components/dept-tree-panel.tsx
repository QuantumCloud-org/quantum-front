import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { TreeView } from '@/components/ui/tree-view'
import { SelectDropdown } from '@/components/select-dropdown'
import {
  buildDeptTreeViewItems,
  filterDeptTree,
  findDeptById,
  type DeptFilterStatus,
  type DeptTreeNode,
} from '../model'
import { type DeptTreeState } from '../use-dept-tree'

type DeptTreePanelProps = {
  tree: DeptTreeState
  onSelectDept: (deptId: string) => void
  onDeleteDept: (deptId: string) => void
}

function DeptTreeFilters({ tree }: { tree: DeptTreeState }) {
  return (
    <CardHeader className='border-b px-4 py-3'>
      <div className='grid min-h-10 grid-cols-[minmax(0,1fr)_100px] items-center gap-3'>
        <Input
          value={tree.treeKeyword}
          onChange={(event) => tree.setTreeKeyword(event.target.value)}
          placeholder='搜索部门名称'
        />
        <SelectDropdown
          isControlled
          defaultValue={tree.statusFilter}
          onValueChange={(value) =>
            tree.setStatusFilter(value as DeptFilterStatus)
          }
          withFormControl={false}
          items={[
            { label: '全部状态', value: 'all' },
            { label: '仅正常', value: 'active' },
            { label: '仅禁用', value: 'inactive' },
          ]}
        />
      </div>
    </CardHeader>
  )
}

function DeptTreeTrailing({
  node,
  onDelete,
}: {
  node: DeptTreeNode | undefined
  onDelete: () => void
}) {
  const hasChildren = (node?.children?.length ?? 0) > 0

  if (hasChildren) {
    return (
      <span className='shrink-0 text-[11px] leading-5 text-muted-foreground'>
        {node?.children.length} 个下级
      </span>
    )
  }

  return (
    <Button
      type='button'
      size='icon'
      variant='ghost'
      className='size-6 text-muted-foreground hover:text-destructive'
      onClick={(event) => {
        event.stopPropagation()
        onDelete()
      }}
    >
      <Trash2 />
    </Button>
  )
}

export function DeptTreePanel({
  tree,
  onSelectDept,
  onDeleteDept,
}: DeptTreePanelProps) {
  const { deptTree } = tree
  const filteredTree = filterDeptTree(deptTree, tree.treeKeyword)

  return (
    <Card className='h-full overflow-hidden py-0'>
      <DeptTreeFilters tree={tree} />
      <CardContent className='space-y-2 px-3 pt-1 pb-2'>
        <div className='no-scrollbar h-[calc(100vh-21rem)] min-h-[24rem] overflow-auto p-1'>
          {tree.isPending ? (
            <div className='space-y-3'>
              <Skeleton className='h-16 w-full' />
              <Skeleton className='h-16 w-[92%]' />
              <Skeleton className='h-16 w-[84%]' />
            </div>
          ) : filteredTree.length > 0 ? (
            <TreeView
              data={buildDeptTreeViewItems(filteredTree)}
              selectedId={tree.resolvedSelectedDeptId}
              expandedIds={tree.effectiveExpandedDeptIds}
              indentation={20}
              toggleOnSelect
              onSelect={(item) => onSelectDept(item.id)}
              onToggleExpand={tree.toggleExpand}
              renderTrailing={(item) => (
                <DeptTreeTrailing
                  node={
                    findDeptById(filteredTree, item.id) ??
                    findDeptById(deptTree, item.id)
                  }
                  onDelete={() => onDeleteDept(item.id)}
                />
              )}
            />
          ) : (
            <div className='flex h-40 items-center justify-center text-sm text-muted-foreground'>
              未匹配到部门数据。
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
