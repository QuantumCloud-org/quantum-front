import { FolderPlus, Save, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Form } from '@/components/ui/form'
import { Skeleton } from '@/components/ui/skeleton'
import { type MenuEditor } from '../use-menu-editor'
import { type MenuTreeState } from '../use-menu-tree'
import { MenuFormFields } from './menu-form-fields'

type MenuFormCardProps = {
  tree: MenuTreeState
  editor: MenuEditor
}

function MenuFormActions({ editor }: { editor: MenuEditor }) {
  const { isCreating, isSaving, submitError } = editor

  return (
    <div className='mt-auto space-y-2 pt-4'>
      <div className='flex flex-wrap justify-end gap-2'>
        {isCreating ? (
          <Button
            type='button'
            variant='outline'
            onClick={editor.cancelCreate}
            disabled={isSaving}
          >
            取消创建
          </Button>
        ) : null}
        <Button
          type='submit'
          disabled={isSaving || (!isCreating && !editor.canSubmitEdit)}
        >
          <Save />
          {isCreating ? '创建菜单' : '保存修改'}
        </Button>
      </div>
      <p
        className={cn(
          'min-h-4 text-right text-xs text-destructive',
          !submitError && 'text-transparent select-none'
        )}
      >
        {submitError || '\u00A0'}
      </p>
    </div>
  )
}

export function MenuFormCard({ tree, editor }: MenuFormCardProps) {
  const { form, isCreating } = editor

  return (
    <Card className='h-full py-0'>
      <CardHeader className='border-b py-3'>
        <div className='flex min-h-10 flex-wrap items-center justify-between gap-3'>
          <div>
            <CardTitle>
              {isCreating
                ? '创建菜单'
                : (tree.selectedMenu?.menuName ?? '菜单信息维护')}
            </CardTitle>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={editor.startCreate}
            >
              <FolderPlus />
              创建菜单
            </Button>
            <Button
              type='button'
              variant='destructive'
              onClick={() => editor.setDeleteOpen(true)}
              disabled={tree.resolvedSelectedMenuId === null || isCreating}
            >
              <Trash2 />
              删除
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className='flex flex-1 flex-col px-6 pt-2 pb-3'>
        {!isCreating && editor.isDetailPending ? (
          <div className='space-y-4'>
            <Skeleton className='h-24 w-full' />
            <Skeleton className='h-56 w-full' />
          </div>
        ) : (
          <Form {...form}>
            <form
              id='menu-form'
              onSubmit={(event) => {
                void form.handleSubmit(editor.handleSubmit)(event)
              }}
              className='flex flex-1 flex-col gap-4'
            >
              <MenuFormFields tree={tree} editor={editor} />
              <MenuFormActions editor={editor} />
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  )
}
