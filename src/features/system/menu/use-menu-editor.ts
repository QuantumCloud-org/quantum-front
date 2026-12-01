import { useState } from 'react'
import { type UseFormReturn, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { queryKeys } from '@/lib/query-keys'
import { editFormValues } from '@/features/system/edit-form-values'
import {
  getApiResultMessage,
  setServerFieldErrors,
} from '@/features/system/server-form-errors'
import { fetchMenuDetail } from './api'
import {
  extractMenuServerErrors,
  menuFormSchema,
  type MenuForm,
  type MenuFormValues,
} from './form'
import {
  buildMenuFormDefaults,
  collectMenuBranchIds,
  findNextMenuOrderNum,
  type MenuFormInput,
  type MenuType,
} from './model'
import { useMenuMutations } from './use-menu-mutations'
import { type MenuTreeState } from './use-menu-tree'

type MenuFormApi = UseFormReturn<MenuFormValues, undefined, MenuForm>

/** Switches the menu type and resets fields the new type does not use. */
function applyMenuTypeChange(form: MenuFormApi, nextMenuType: MenuType) {
  form.clearErrors([
    'path',
    'component',
    'queryParam',
    'isFrame',
    'isCache',
    'visible',
    'perms',
    'icon',
  ])

  form.setValue('menuType', nextMenuType, {
    shouldDirty: true,
    shouldTouch: true,
    shouldValidate: true,
  })

  if (nextMenuType === 'M') {
    form.resetField('component', { defaultValue: '' })
    form.resetField('queryParam', { defaultValue: '' })
    form.resetField('isFrame', { defaultValue: '1' })
    form.resetField('isCache', { defaultValue: '0' })
    form.resetField('perms', { defaultValue: '' })
    return
  }

  if (nextMenuType === 'F') {
    form.resetField('path', { defaultValue: '' })
    form.resetField('component', { defaultValue: '' })
    form.resetField('queryParam', { defaultValue: '' })
    form.resetField('isFrame', { defaultValue: '1' })
    form.resetField('isCache', { defaultValue: '0' })
    form.resetField('visible', { defaultValue: '1' })
    form.resetField('icon', { defaultValue: '' })
  }
}

function toMenuPayload(values: MenuForm, parentId: string): MenuFormInput {
  return {
    parentId,
    menuName: values.menuName,
    orderNum: values.orderNum,
    path: values.path,
    component: values.component,
    queryParam: values.queryParam,
    isFrame: values.isFrame,
    isCache: values.isCache,
    menuType: values.menuType,
    visible: values.visible,
    perms: values.perms,
    icon: values.icon,
    status: values.status,
    remark: values.remark,
  }
}

/** Menu form state: detail draft, create mode and save handling. */
export function useMenuEditor(tree: MenuTreeState) {
  const queryClient = useQueryClient()
  const { menuTree, resolvedSelectedMenuId, selectedMenu } = tree
  const [isCreating, setIsCreating] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [draftParentMenuId, setDraftParentMenuId] = useState('0')
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Detail refetches flow in through RHF `values`; editFormValues holds a draft.
  const [formValues, setFormValues] = useState(buildMenuFormDefaults)
  const form = useForm<MenuFormValues, undefined, MenuForm>({
    resolver: zodResolver(menuFormSchema),
    values: formValues,
  })

  const draftId = useWatch({ control: form.control, name: 'id' })
  const draftVersion = useWatch({ control: form.control, name: 'version' })
  const { isDirty } = form.formState

  const parentIdValue = useWatch({
    control: form.control,
    name: 'parentId',
  })

  const menuTypeValue = useWatch({
    control: form.control,
    name: 'menuType',
  })

  const menuDetailQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.menuDetail(resolvedSelectedMenuId),
      queryFn: () => fetchMenuDetail(resolvedSelectedMenuId!),
      enabled: resolvedSelectedMenuId !== null && !isCreating,
    })
  )

  const incomingFormValues = isCreating
    ? undefined
    : menuDetailQuery.data
      ? buildMenuFormDefaults(menuDetailQuery.data, selectedMenu?.parentId)
      : menuTree.length === 0
        ? buildMenuFormDefaults()
        : undefined
  const nextFormValues = editFormValues(formValues, incomingFormValues, {
    isDirty,
    id: draftId,
  })
  if (nextFormValues !== formValues) setFormValues(nextFormValues)

  const mutations = useMenuMutations({
    tree,
    form,
    onSettled: () => {
      setSubmitError(null)
      setIsCreating(false)
    },
    onDeleted: () => {
      setDeleteOpen(false)
      setIsCreating(false)
      setSubmitError(null)
    },
  })
  const { createMutation, updateMutation } = mutations

  const selectedBranchIds =
    resolvedSelectedMenuId !== null
      ? collectMenuBranchIds(menuTree, resolvedSelectedMenuId)
      : new Set<string>()

  async function handleSaveError(error: unknown) {
    const { fieldErrors, generalErrors } = extractMenuServerErrors(
      getApiResultMessage(error)
    )
    const hasFieldError = setServerFieldErrors(form, fieldErrors)

    if (generalErrors.some((message) => message.includes('菜单信息已变更'))) {
      toast.error('菜单信息已变更，请刷新后重试。')
      await queryClient.invalidateQueries({
        queryKey: queryKeys.menu(),
      })
      setSubmitError('菜单信息已变更，请刷新后重试。')
      return
    }

    if (generalErrors.length > 0) {
      setSubmitError(generalErrors[0])
      return
    }

    setSubmitError(hasFieldError ? null : '保存失败，请重试。')
  }

  async function handleSubmit(values: MenuForm) {
    form.clearErrors()
    setSubmitError(null)

    const payload = toMenuPayload(
      values,
      values.parentId || draftParentMenuId || '0'
    )

    try {
      if (isCreating) {
        await createMutation.mutateAsync(payload)
        return
      }

      if (
        values.id !== resolvedSelectedMenuId ||
        !values.id ||
        !values.version
      ) {
        setSubmitError('菜单信息缺失，请刷新后重试。')
        return
      }
      await updateMutation.mutateAsync({
        values: payload,
        target: { id: values.id, version: values.version },
      })
    } catch (error) {
      await handleSaveError(error)
    }
  }

  function startCreate() {
    const parentMenuId = selectedMenu?.menuId ?? resolvedSelectedMenuId ?? '0'

    setSubmitError(null)
    form.clearErrors()
    setDraftParentMenuId(parentMenuId)
    setFormValues({
      ...buildMenuFormDefaults(undefined, parentMenuId),
      orderNum: String(findNextMenuOrderNum(menuTree, parentMenuId)),
    })
    setIsCreating(true)
  }

  function cancelCreate() {
    setSubmitError(null)
    form.clearErrors()
    setDraftParentMenuId(selectedMenu?.parentId ?? '0')
    setIsCreating(false)

    if (menuDetailQuery.data) {
      form.reset(
        buildMenuFormDefaults(menuDetailQuery.data, selectedMenu?.parentId)
      )
      return
    }

    form.reset(buildMenuFormDefaults())
  }

  function selectMenu(menuId: string) {
    setSubmitError(null)
    form.clearErrors()
    setIsCreating(false)
    tree.setSelectedMenuId(menuId)
  }

  function deleteFromTree(menuId: string) {
    setSubmitError(null)
    setIsCreating(false)
    tree.setSelectedMenuId(menuId)
    setDeleteOpen(true)
  }

  return {
    form,
    isDetailPending: menuDetailQuery.isPending,
    isCreating,
    isSaving: createMutation.isPending || updateMutation.isPending,
    canSubmitEdit: draftId === resolvedSelectedMenuId && Boolean(draftVersion),
    submitError,
    menuTypeValue,
    changeMenuType: (nextMenuType: MenuType) =>
      applyMenuTypeChange(form, nextMenuType),
    excludedIds: isCreating ? new Set<string>() : selectedBranchIds,
    descendantCount: Math.max(selectedBranchIds.size - 1, 0),
    createParentId:
      parentIdValue || draftParentMenuId || resolvedSelectedMenuId || '0',
    deleteOpen,
    setDeleteOpen,
    deleteMutation: mutations.deleteMutation,
    handleSubmit,
    startCreate,
    cancelCreate,
    selectMenu,
    deleteFromTree,
  }
}

export type MenuEditor = ReturnType<typeof useMenuEditor>
