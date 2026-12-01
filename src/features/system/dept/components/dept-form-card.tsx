import { FolderPlus, Save, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormField, FormItem, FormMessage } from '@/components/ui/form'
import { Skeleton } from '@/components/ui/skeleton'
import { FormInputField } from '@/components/form-input-field'
import { RequiredFormLabel } from '@/components/required-form-label'
import { SelectDropdown } from '@/components/select-dropdown'
import { TreeParentPicker } from '@/components/tree-parent-picker'
import { buildDeptTreeViewItems } from '../model'
import { type DeptEditor } from '../use-dept-editor'
import { type DeptTreeState } from '../use-dept-tree'

type DeptFormCardProps = {
  tree: DeptTreeState
  editor: DeptEditor
}

function DeptFormFields({ tree, editor }: DeptFormCardProps) {
  const { form, isSaving, isCreating, detail } = editor
  const { control } = form

  return (
    <div className='grid gap-5 md:grid-cols-2'>
      <FormField
        control={control}
        name='parentId'
        render={({ field }) => (
          <FormItem>
            <RequiredFormLabel>上级部门</RequiredFormLabel>
            <TreeParentPicker
              value={field.value || editor.createParentId}
              onChange={field.onChange}
              items={buildDeptTreeViewItems(tree.deptTree)}
              entityName='部门'
              excludedIds={editor.excludedIds}
              disabled={isSaving}
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <FormInputField
        control={control}
        name='deptName'
        label='部门名称'
        required
        placeholder='例如：研发中心'
        disabled={isSaving}
      />
      <FormInputField
        control={control}
        name='orderNum'
        label='显示顺序'
        required
        inputMode='numeric'
        placeholder='0'
        disabled={isSaving}
      />
      <FormField
        control={control}
        name='status'
        render={({ field }) => (
          <FormItem>
            <RequiredFormLabel>部门状态</RequiredFormLabel>
            <SelectDropdown
              isControlled
              defaultValue={field.value}
              onValueChange={field.onChange}
              items={[
                { label: '正常', value: '1' },
                { label: '禁用', value: '0' },
              ]}
              disabled={isSaving}
              className='w-full'
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <FormInputField
        control={control}
        name='leader'
        label='部门负责人'
        required
        placeholder='请输入部门负责人'
        disabled={isSaving}
      />
      <FormInputField
        control={control}
        name='phone'
        label='联系电话'
        required={isCreating}
        placeholder={
          !isCreating
            ? (detail?.phone ?? '请输入 11 位手机号')
            : '请输入 11 位手机号'
        }
        disabled={isSaving}
      />
      <FormInputField
        control={control}
        name='email'
        label='邮箱'
        className='md:col-span-2'
        placeholder={
          !isCreating
            ? (detail?.email ?? 'name@example.com')
            : 'name@example.com'
        }
        disabled={isSaving}
      />
    </div>
  )
}

function DeptFormActions({ editor }: { editor: DeptEditor }) {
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
          {isCreating ? '创建部门' : '保存修改'}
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

export function DeptFormCard({ tree, editor }: DeptFormCardProps) {
  const { form, isCreating } = editor

  return (
    <Card className='h-full py-0'>
      <CardHeader className='border-b py-3'>
        <div className='flex min-h-10 flex-wrap items-center justify-between gap-3'>
          <div>
            <CardTitle>
              {isCreating
                ? '创建部门'
                : (tree.selectedDept?.deptName ?? '部门信息维护')}
            </CardTitle>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={editor.startCreate}
            >
              <FolderPlus />
              创建部门
            </Button>
            <Button
              type='button'
              variant='destructive'
              onClick={() => editor.setDeleteOpen(true)}
              disabled={tree.resolvedSelectedDeptId === null || isCreating}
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
              id='dept-form'
              onSubmit={(event) => {
                void form.handleSubmit(editor.handleSubmit)(event)
              }}
              className='flex flex-1 flex-col gap-4'
            >
              <DeptFormFields tree={tree} editor={editor} />
              <DeptFormActions editor={editor} />
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  )
}
