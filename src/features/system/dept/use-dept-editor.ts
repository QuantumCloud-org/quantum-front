import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { editFormValues } from '@/features/system/edit-form-values'
import {
  getApiResultMessage,
  setServerFieldErrors,
} from '@/features/system/server-form-errors'
import { fetchDeptDetail } from './api'
import {
  deptFormSchema,
  extractDeptServerErrors,
  type DeptForm,
  type DeptFormValues,
} from './form'
import {
  buildDeptFormDefaults,
  collectDeptBranchIds,
  type DeptFormInput,
} from './model'
import { useDeptMutations } from './use-dept-mutations'
import { type DeptTreeState } from './use-dept-tree'

/** Department form state: detail draft, create mode and save handling. */
export function useDeptEditor(tree: DeptTreeState) {
  const { deptTree, resolvedSelectedDeptId, selectedDept } = tree
  const [isCreating, setIsCreating] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [draftParentDeptId, setDraftParentDeptId] = useState('0')
  const [submitError, setSubmitError] = useState<string | null>(null)
  // Detail refetches flow in through RHF `values`; editFormValues holds a draft.
  const [formValues, setFormValues] = useState(buildDeptFormDefaults)
  const form = useForm<DeptFormValues, undefined, DeptForm>({
    resolver: zodResolver(deptFormSchema),
    values: formValues,
  })
  const draftId = useWatch({ control: form.control, name: 'id' })
  const draftVersion = useWatch({ control: form.control, name: 'version' })
  const { isDirty } = form.formState

  const parentIdValue = useWatch({
    control: form.control,
    name: 'parentId',
  })

  const deptDetailQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.deptDetail(resolvedSelectedDeptId),
      queryFn: () => fetchDeptDetail(resolvedSelectedDeptId!),
      enabled: resolvedSelectedDeptId !== null && !isCreating,
    })
  )

  const incomingFormValues = isCreating
    ? undefined
    : deptDetailQuery.data
      ? buildDeptFormDefaults(deptDetailQuery.data, selectedDept?.parentId)
      : deptTree.length === 0
        ? buildDeptFormDefaults()
        : undefined
  const nextFormValues = editFormValues(formValues, incomingFormValues, {
    isDirty,
    id: draftId,
  })
  if (nextFormValues !== formValues) setFormValues(nextFormValues)

  const mutations = useDeptMutations({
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

  const excludedIds =
    !isCreating && resolvedSelectedDeptId !== null
      ? collectDeptBranchIds(deptTree, resolvedSelectedDeptId)
      : new Set<string>()
  const createParentId =
    parentIdValue || draftParentDeptId || resolvedSelectedDeptId || '0'

  function handleSaveError(error: unknown) {
    const { fieldErrors, generalErrors } = extractDeptServerErrors(
      getApiResultMessage(error)
    )
    const hasFieldError = setServerFieldErrors(form, fieldErrors)

    if (generalErrors.length > 0) {
      setSubmitError(generalErrors[0])
      return
    }

    setSubmitError(hasFieldError ? null : '保存失败，请重试。')
  }

  async function handleSubmit(values: DeptForm) {
    form.clearErrors()
    setSubmitError(null)

    const payload: DeptFormInput = {
      parentId: values.parentId || draftParentDeptId || '0',
      deptName: values.deptName,
      orderNum: values.orderNum,
      leader: values.leader,
      phone: values.phone,
      email: values.email,
      status: values.status,
    }

    try {
      if (isCreating) {
        await createMutation.mutateAsync(payload)
        return
      }

      if (
        values.id !== resolvedSelectedDeptId ||
        !values.id ||
        !values.version
      ) {
        setSubmitError('部门信息缺失，请刷新后重试。')
        return
      }
      await updateMutation.mutateAsync({
        values: payload,
        target: { id: values.id, version: values.version },
      })
    } catch (error) {
      handleSaveError(error)
    }
  }

  function startCreate() {
    const parentDeptId = selectedDept?.deptId ?? resolvedSelectedDeptId ?? '0'

    setSubmitError(null)
    form.clearErrors()
    setDraftParentDeptId(parentDeptId)
    setFormValues(buildDeptFormDefaults(undefined, parentDeptId))
    setIsCreating(true)
  }

  function cancelCreate() {
    setSubmitError(null)
    form.clearErrors()
    setDraftParentDeptId(selectedDept?.parentId ?? '0')
    setIsCreating(false)

    if (deptDetailQuery.data) {
      form.reset(
        buildDeptFormDefaults(deptDetailQuery.data, selectedDept?.parentId)
      )
      return
    }

    form.reset(buildDeptFormDefaults())
  }

  function selectDept(deptId: string) {
    setSubmitError(null)
    form.clearErrors()
    setIsCreating(false)
    tree.setSelectedDeptId(deptId)
  }

  function deleteFromTree(deptId: string) {
    setSubmitError(null)
    setIsCreating(false)
    tree.setSelectedDeptId(deptId)
    setDeleteOpen(true)
  }

  return {
    form,
    detail: deptDetailQuery.data,
    isDetailPending: deptDetailQuery.isPending,
    isCreating,
    isSaving: createMutation.isPending || updateMutation.isPending,
    canSubmitEdit: draftId === resolvedSelectedDeptId && Boolean(draftVersion),
    submitError,
    excludedIds,
    createParentId,
    deleteOpen,
    setDeleteOpen,
    deleteMutation: mutations.deleteMutation,
    handleSubmit,
    startCreate,
    cancelCreate,
    selectDept,
    deleteFromTree,
  }
}

export type DeptEditor = ReturnType<typeof useDeptEditor>
