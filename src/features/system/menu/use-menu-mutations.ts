import { type UseFormReturn } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { queryKeys } from '@/lib/query-keys'
import { getApiResultMessage } from '@/features/system/server-form-errors'
import { createMenu, deleteMenu, type fetchMenuDetail, updateMenu } from './api'
import { type MenuForm, type MenuFormValues } from './form'
import {
  buildMenuFormDefaults,
  findMenuById,
  type MenuEditTarget,
  type MenuFormInput,
} from './model'
import { type MenuTreeState } from './use-menu-tree'

type MenuMutationsOptions = {
  tree: MenuTreeState
  form: UseFormReturn<MenuFormValues, undefined, MenuForm>
  /** Leaves create mode and clears the save error after a write. */
  onSettled: () => void
  onDeleted: () => void
}

/** Create, update and delete mutations of the menu page. */
export function useMenuMutations({
  tree,
  form,
  onSettled,
  onDeleted,
}: MenuMutationsOptions) {
  const queryClient = useQueryClient()
  const { menuTree, resolvedSelectedMenuId, setSelectedMenuId } = tree
  const invalidateMenus = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.menu() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.navigation() }),
    ])

  const createMutation = useMutation({
    onError: () => {
      // The save handler maps server errors to form fields.
    },
    mutationFn: (values: MenuFormInput) => createMenu(values),
    onSuccess: async (menuId) => {
      onSettled()
      toast.success('菜单创建成功。')
      setSelectedMenuId(menuId || null)
      await invalidateMenus()
    },
  })

  const updateMutation = useMutation({
    onError: () => {
      // The save handler maps server errors to form fields.
    },
    mutationFn: ({
      values,
      target,
    }: {
      values: MenuFormInput
      target: MenuEditTarget
    }) => updateMenu(values, target),
    onSuccess: async (_, { target }) => {
      onSettled()
      toast.success('菜单信息已更新。')
      await invalidateMenus()
      const fresh = queryClient.getQueryData<
        Awaited<ReturnType<typeof fetchMenuDetail>>
      >(queryKeys.menuDetail(target.id))
      if (
        fresh &&
        fresh.version !== target.version &&
        form.getValues('id') === target.id
      ) {
        form.reset(buildMenuFormDefaults(fresh))
      }
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteMenu(resolvedSelectedMenuId!),
    onSuccess: async () => {
      const parentId =
        resolvedSelectedMenuId === null
          ? null
          : (findMenuById(menuTree, resolvedSelectedMenuId)?.parentId ?? null)

      onDeleted()
      setSelectedMenuId(parentId && parentId !== '0' ? parentId : null)
      toast.success('菜单已删除。')
      await invalidateMenus()
    },
    onError: (error) => {
      toast.error(getApiResultMessage(error) || '菜单删除失败，请重试。')
    },
  })

  return { createMutation, updateMutation, deleteMutation }
}
