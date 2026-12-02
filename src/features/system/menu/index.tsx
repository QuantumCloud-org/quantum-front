import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'
import { MenuFormCard } from './components/menu-form-card'
import { MenuTreePanel } from './components/menu-tree-panel'
import { useMenuEditor } from './use-menu-editor'
import { useMenuTree } from './use-menu-tree'

export function MenuManagementPage() {
  const tree = useMenuTree()
  const editor = useMenuEditor(tree)
  const { selectedMenu } = tree
  const { descendantCount } = editor

  return (
    <>
      <Header fixed>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed>
        <PageHeader title='菜单管理' />

        <div className='grid flex-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)] fit:auto-rows-[minmax(min-content,1fr)]'>
          <MenuTreePanel
            tree={tree.menuTree}
            isPending={tree.isPending}
            selectedMenuId={tree.resolvedSelectedMenuId}
            expandedMenuIds={tree.effectiveExpandedMenuIds}
            keyword={tree.treeKeyword}
            typeFilter={tree.menuTypeFilter}
            onKeywordChange={tree.setTreeKeyword}
            onTypeFilterChange={tree.setMenuTypeFilter}
            onSelectMenu={editor.selectMenu}
            onDeleteMenu={editor.deleteFromTree}
            onToggleExpand={tree.toggleExpand}
          />
          <MenuFormCard tree={tree} editor={editor} />
        </div>
      </Main>

      <ConfirmDialog
        open={editor.deleteOpen}
        onOpenChange={editor.setDeleteOpen}
        handleConfirm={() => editor.deleteMutation.mutate()}
        isLoading={editor.deleteMutation.isPending}
        destructive
        title='删除菜单'
        confirmText='确认删除'
        desc={
          selectedMenu
            ? `删除“${selectedMenu.menuName}”后将${
                descendantCount > 0
                  ? `级联删除其下 ${descendantCount} 个子菜单/按钮，并`
                  : ''
              }同步清理相关角色授权；受影响用户的菜单与权限会在后续请求中自动刷新，此操作不可恢复。`
            : '确认执行菜单删除后，关联授权会一并清理且不可恢复。'
        }
      />
    </>
  )
}
