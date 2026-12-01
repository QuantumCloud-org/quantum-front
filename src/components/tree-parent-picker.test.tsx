import { useForm } from 'react-hook-form'
import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Form, FormField, FormItem } from '@/components/ui/form'
import { type TreeViewItem } from '@/components/ui/tree-view'
import { TreeParentPicker } from './tree-parent-picker'

const tree: TreeViewItem[] = [
  {
    id: '1',
    name: '总部',
    type: 'folder',
    children: [{ id: '2', name: '研发部', type: 'file' }],
  },
]

function renderPicker(value: string, items: TreeViewItem[]) {
  function Probe() {
    const form = useForm({ defaultValues: { parentId: value } })
    return (
      <Form {...form}>
        <FormField
          control={form.control}
          name='parentId'
          render={({ field }) => (
            <FormItem>
              <TreeParentPicker
                value={field.value}
                onChange={field.onChange}
                items={items}
                excludedIds={new Set()}
                entityName='部门'
              />
            </FormItem>
          )}
        />
      </Form>
    )
  }
  return renderToStaticMarkup(<Probe />)
}

test('parent picker labels the selected node by name', () => {
  expect(renderPicker('2', tree)).toContain('研发部')
})

test('parent picker labels the virtual root and unknown values', () => {
  expect(renderPicker('0', tree)).toContain('顶级部门')
  expect(renderPicker('9', tree)).toContain('请选择上级部门')
})

test('parent picker uses a real root node name when the tree has one', () => {
  const rooted = [{ id: '0', name: '主类目', type: 'folder', children: tree }]
  expect(renderPicker('0', rooted)).toContain('主类目')
})
