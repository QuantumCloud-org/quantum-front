import { useMemo, useState } from 'react'
import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api-error'
import { queryKeys } from '@/lib/query-keys'
import {
  createDictType,
  deleteDictTypes,
  fetchDictTypeDetail,
  fetchDictTypePage,
  updateDictType,
} from './api'
import { normalizeStatusFilter } from './dict-status'
import { type DictType } from './model'

/** Dict type list, selection, editor dialog and delete target. */
export function useDictTypes(canReadDetail: boolean) {
  const queryClient = useQueryClient()
  const [typeKeyword, setTypeKeyword] = useState('')
  const [typeStatus, setTypeStatus] = useState('all')
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null)
  const [dictTypeDialogOpen, setDictTypeDialogOpen] = useState(false)
  const [editingType, setEditingType] = useState<DictType | undefined>()
  const [deleteTypeTarget, setDeleteTypeTarget] = useState<DictType | null>(
    null
  )

  const typeQueryParams = useMemo(
    () => ({
      dictName: typeKeyword || undefined,
      status: normalizeStatusFilter(typeStatus),
    }),
    [typeKeyword, typeStatus]
  )

  const typePageQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.dictTypes(typeQueryParams),
      queryFn: () => fetchDictTypePage(typeQueryParams),
      placeholderData: keepPreviousData,
    })
  )

  const dictTypes = typePageQuery.data?.records ?? []
  const resolvedSelectedTypeId =
    selectedTypeId && dictTypes.some((item) => item.id === selectedTypeId)
      ? selectedTypeId
      : (dictTypes[0]?.id ?? null)
  const selectedType =
    dictTypes.find((item) => item.id === resolvedSelectedTypeId) ?? null

  const invalidateTypesAndData = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.dictTypes(),
    })
    await queryClient.invalidateQueries({
      queryKey: queryKeys.dictData(),
    })
  }

  const createTypeMutation = useMutation({
    mutationFn: createDictType,
    onSuccess: async (nextId) => {
      toast.success('字典分组已创建。')
      setSelectedTypeId(nextId || null)
      await queryClient.invalidateQueries({
        queryKey: queryKeys.dictTypes(),
      })
    },
  })

  const updateTypeMutation = useMutation({
    mutationFn: updateDictType,
    onSuccess: async () => {
      toast.success('字典分组已更新。')
      await invalidateTypesAndData()
    },
  })

  const deleteTypeMutation = useMutation({
    mutationFn: (typeId: string) => deleteDictTypes([typeId]),
    onSuccess: async () => {
      toast.success('字典分组已删除。')
      setDeleteTypeTarget(null)
      await invalidateTypesAndData()
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, '删除字典分组失败，请重试。'))
    },
  })

  const openTypeEditor = useMutation({
    mutationFn: (type: DictType) =>
      canReadDetail ? fetchDictTypeDetail(type.id) : Promise.resolve(type),
    onSuccess: (type) => {
      if (!type) {
        toast.info('字典分组不存在或已不可见。')
        void queryClient.invalidateQueries({ queryKey: queryKeys.dictTypes() })
        return
      }
      setEditingType(type)
      setDictTypeDialogOpen(true)
    },
  })

  function openCreateTypeDialog() {
    setEditingType(undefined)
    setDictTypeDialogOpen(true)
  }

  return {
    typeKeyword,
    setTypeKeyword,
    typeStatus,
    setTypeStatus,
    dictTypes,
    isPending: typePageQuery.isPending,
    resolvedSelectedTypeId,
    selectedType,
    setSelectedTypeId,
    dictTypeDialogOpen,
    setDictTypeDialogOpen,
    editingType,
    deleteTypeTarget,
    setDeleteTypeTarget,
    createTypeMutation,
    updateTypeMutation,
    deleteTypeMutation,
    openTypeEditor,
    openCreateTypeDialog,
  }
}

export type DictTypesState = ReturnType<typeof useDictTypes>
