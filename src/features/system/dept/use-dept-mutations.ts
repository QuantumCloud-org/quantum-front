import { type UseFormReturn } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { queryKeys } from '@/lib/query-keys'
import { createDept, deleteDept, type fetchDeptDetail, updateDept } from './api'
import { type DeptForm, type DeptFormValues } from './form'
import {
  buildDeptFormDefaults,
  findDeptById,
  type DeptEditTarget,
  type DeptFormInput,
} from './model'
import { type DeptTreeState } from './use-dept-tree'

type DeptMutationsOptions = {
  tree: DeptTreeState
  form: UseFormReturn<DeptFormValues, undefined, DeptForm>
  /** Leaves create mode and clears the save error after a write. */
  onSettled: () => void
  onDeleted: () => void
}

/** Create, update and delete mutations of the department page. */
export function useDeptMutations({
  tree,
  form,
  onSettled,
  onDeleted,
}: DeptMutationsOptions) {
  const queryClient = useQueryClient()
  const { deptTree, resolvedSelectedDeptId, setSelectedDeptId } = tree
  const invalidateDept = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.dept() })

  const createMutation = useMutation({
    onError: () => {
      // The save handler maps server errors to form fields.
    },
    mutationFn: (values: DeptFormInput) => createDept(values),
    onSuccess: async (deptId) => {
      onSettled()
      toast.success('部门创建成功。')
      setSelectedDeptId(deptId)
      await invalidateDept()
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
      values: DeptFormInput
      target: DeptEditTarget
    }) => updateDept(values, target),
    onSuccess: async (_, { target }) => {
      onSettled()
      toast.success('部门信息已更新。')
      await invalidateDept()
      const fresh = queryClient.getQueryData<
        Awaited<ReturnType<typeof fetchDeptDetail>>
      >(queryKeys.deptDetail(target.id))
      if (
        fresh &&
        fresh.version !== target.version &&
        form.getValues('id') === target.id
      ) {
        form.reset(buildDeptFormDefaults(fresh))
      }
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteDept(resolvedSelectedDeptId!),
    onSuccess: async () => {
      const parentId =
        resolvedSelectedDeptId === null
          ? null
          : (findDeptById(deptTree, resolvedSelectedDeptId)?.parentId ?? null)

      toast.success('部门已删除。')
      onDeleted()
      setSelectedDeptId(parentId && parentId !== '0' ? parentId : null)
      await invalidateDept()
    },
  })

  return { createMutation, updateMutation, deleteMutation }
}
