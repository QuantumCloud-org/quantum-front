import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { DeptFormCard } from './components/dept-form-card'
import { DeptTreePanel } from './components/dept-tree-panel'
import { useDeptEditor } from './use-dept-editor'
import { useDeptTree } from './use-dept-tree'

export function DepartmentManagementPage() {
  const tree = useDeptTree()
  const editor = useDeptEditor(tree)

  return (
    <>
      <Header fixed>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-3 sm:gap-4'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>部门管理</h2>
        </div>

        <div className='grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)]'>
          <DeptTreePanel
            tree={tree}
            onSelectDept={editor.selectDept}
            onDeleteDept={editor.deleteFromTree}
          />
          <DeptFormCard tree={tree} editor={editor} />
        </div>
      </Main>

      <ConfirmDialog
        open={editor.deleteOpen}
        onOpenChange={editor.setDeleteOpen}
        handleConfirm={() => editor.deleteMutation.mutate()}
        isLoading={editor.deleteMutation.isPending}
        destructive
        title='删除部门'
        confirmText='确认删除'
        desc={`删除“${tree.selectedDept?.deptName ?? ''}”后不可恢复，请确认该部门下不存在被业务依赖的数据。`}
      />
    </>
  )
}
