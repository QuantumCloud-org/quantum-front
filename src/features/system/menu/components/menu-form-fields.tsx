import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { FormInputField } from '@/components/form-input-field'
import { RequiredFormLabel } from '@/components/required-form-label'
import { SelectDropdown } from '@/components/select-dropdown'
import { TreeParentPicker } from '@/components/tree-parent-picker'
import { type MenuFormValues } from '../form'
import { buildMenuTreeViewItems, type MenuType } from '../model'
import { type MenuEditor } from '../use-menu-editor'
import { type MenuTreeState } from '../use-menu-tree'
import { MenuIconPicker } from './menu-icon-picker'

type MenuFormFieldsProps = {
  tree: MenuTreeState
  editor: MenuEditor
}

type MenuSelectFieldProps = {
  editor: MenuEditor
  name: 'isFrame' | 'isCache' | 'visible' | 'status'
  label: string
  items: { label: string; value: string }[]
}

function MenuSelectField({ editor, name, label, items }: MenuSelectFieldProps) {
  return (
    <FormField
      control={editor.form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <RequiredFormLabel>{label}</RequiredFormLabel>
          <SelectDropdown
            isControlled
            value={field.value}
            onValueChange={field.onChange}
            items={items}
            disabled={editor.isSaving}
            className='w-full'
          />
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function MenuBaseFields({ tree, editor }: MenuFormFieldsProps) {
  const { form, isSaving } = editor

  return (
    <>
      <FormField
        control={form.control}
        name='parentId'
        render={({ field }) => (
          <FormItem>
            <RequiredFormLabel>上级菜单</RequiredFormLabel>
            <TreeParentPicker
              value={field.value || editor.createParentId}
              onChange={field.onChange}
              items={buildMenuTreeViewItems(tree.menuTree)}
              entityName='菜单'
              excludedIds={editor.excludedIds}
              disabled={isSaving}
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name='menuType'
        render={({ field }) => (
          <FormItem>
            <RequiredFormLabel>菜单类型</RequiredFormLabel>
            <SelectDropdown
              isControlled
              value={field.value}
              onValueChange={(value) =>
                editor.changeMenuType(value as MenuType)
              }
              items={[
                { label: '目录', value: 'M' },
                { label: '菜单', value: 'C' },
                { label: '按钮', value: 'F' },
              ]}
              disabled={isSaving}
              className='w-full'
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <FormInputField<MenuFormValues>
        control={form.control}
        name='menuName'
        label='菜单名称'
        required
        placeholder='例如：菜单管理'
        disabled={isSaving}
      />
      <FormInputField<MenuFormValues>
        control={form.control}
        name='orderNum'
        label='显示顺序'
        required
        inputMode='numeric'
        placeholder='0'
        disabled={isSaving}
      />
    </>
  )
}

function MenuRouteFields({ editor }: { editor: MenuEditor }) {
  const { form, isSaving, menuTypeValue } = editor
  const showDirectoryFields = menuTypeValue === 'M'
  const showMenuFields = menuTypeValue === 'C'

  return (
    <>
      {(showDirectoryFields || showMenuFields) && (
        <FormField
          control={form.control}
          name='icon'
          render={({ field }) => (
            <FormItem>
              <FormLabel>图标</FormLabel>
              <MenuIconPicker
                value={field.value}
                onChange={field.onChange}
                disabled={isSaving}
              />
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      {(showDirectoryFields || showMenuFields) && (
        <FormInputField<MenuFormValues>
          control={form.control}
          name='path'
          label='路由地址'
          required
          placeholder='例如：menu'
          disabled={isSaving}
        />
      )}
      {showMenuFields && (
        <FormInputField<MenuFormValues>
          control={form.control}
          name='component'
          label='组件路径'
          required
          placeholder='例如：system/menu/index'
          disabled={isSaving}
        />
      )}
      {showMenuFields && (
        <FormInputField<MenuFormValues>
          control={form.control}
          name='queryParam'
          label='路由参数'
          placeholder='例如：id=1&mode=edit'
          disabled={isSaving}
        />
      )}
    </>
  )
}

function MenuOptionFields({ editor }: { editor: MenuEditor }) {
  const { form, isSaving, menuTypeValue } = editor
  const showDirectoryFields = menuTypeValue === 'M'
  const showMenuFields = menuTypeValue === 'C'
  const showButtonFields = menuTypeValue === 'F'

  return (
    <>
      {showMenuFields && (
        <MenuSelectField
          editor={editor}
          name='isFrame'
          label='是否外链'
          items={[
            { label: '否（站内）', value: '1' },
            { label: '是（外链）', value: '0' },
          ]}
        />
      )}
      {showMenuFields && (
        <MenuSelectField
          editor={editor}
          name='isCache'
          label='是否缓存'
          items={[
            { label: '否', value: '0' },
            { label: '是', value: '1' },
          ]}
        />
      )}
      {(showMenuFields || showButtonFields) && (
        <FormInputField<MenuFormValues>
          control={form.control}
          name='perms'
          label='权限标识'
          required
          placeholder='例如：system:menu:list'
          disabled={isSaving}
        />
      )}
      {(showDirectoryFields || showMenuFields) && (
        <MenuSelectField
          editor={editor}
          name='visible'
          label='显示状态'
          items={[
            { label: '显示', value: '1' },
            { label: '隐藏', value: '0' },
          ]}
        />
      )}
      <MenuSelectField
        editor={editor}
        name='status'
        label='菜单状态'
        items={[
          { label: '正常', value: '1' },
          { label: '禁用', value: '0' },
        ]}
      />
    </>
  )
}

export function MenuFormFields({ tree, editor }: MenuFormFieldsProps) {
  return (
    <div className='grid gap-5 md:grid-cols-2'>
      <MenuBaseFields tree={tree} editor={editor} />
      <MenuRouteFields editor={editor} />
      <MenuOptionFields editor={editor} />
    </div>
  )
}
