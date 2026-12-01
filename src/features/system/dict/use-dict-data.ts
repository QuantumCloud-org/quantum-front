import { useState } from 'react'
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
import { useServerTable } from '@/components/data-table/use-server-table'
import {
  createDictData,
  deleteDictData,
  fetchDictDataDetail,
  fetchDictDataPage,
  updateDictData,
} from './api'
import { normalizeStatusFilter } from './dict-status'
import { type DictData, type DictDataListQuery, type DictType } from './model'
import { useDictDataPaging } from './use-dict-data-paging'

type DictDataAccess = { canReadDetail: boolean; canListData: boolean }

/** Dict data page query; keeps the previous page shown while the next page of the same type loads. */
export function dictDataPageQuery(
  params: DictDataListQuery | null,
  canListData: boolean
) {
  return queryOptions({
    queryKey: queryKeys.dictData(params ?? undefined),
    queryFn: ({ signal }) => fetchDictDataPage(params!, signal),
    enabled: Boolean(params && canListData),
    // Only page/filter changes within one dict type reuse the previous rows;
    // switching type must not show (and allow acting on) another type's items.
    placeholderData: (previous, previousQuery) =>
      (previousQuery?.queryKey[3] as DictDataListQuery | undefined)
        ?.dictType === params?.dictType
        ? keepPreviousData(previous)
        : undefined,
  })
}

/** Paged dict data of the selected type with its editor and delete target. */
export function useDictData(
  selectedType: DictType | null,
  { canReadDetail, canListData }: DictDataAccess
) {
  const queryClient = useQueryClient()
  const [dataKeyword, setDataKeyword] = useState('')
  const [dataStatus, setDataStatus] = useState('all')
  const [dictDataDialogOpen, setDictDataDialogOpen] = useState(false)
  const [editingData, setEditingData] = useState<DictData | undefined>()
  const [deleteDataTarget, setDeleteDataTarget] = useState<DictData | null>(
    null
  )

  const dataPaging = useDictDataPaging(selectedType?.dictType)
  const { pageNum, pageSize, setPage: setDataPage } = dataPaging
  const dataQueryParams = selectedType
    ? {
        pageNum,
        pageSize,
        dictType: selectedType.dictType,
        dictLabel: dataKeyword || undefined,
        status: normalizeStatusFilter(dataStatus),
      }
    : null

  const dictDataQuery = useQuery(
    dictDataPageQuery(dataQueryParams, canListData)
  )

  const dictData = dictDataQuery.data?.records ?? []
  const dataTotal = dictDataQuery.data?.total ?? 0
  const dataTable = useServerTable({
    search: dataPaging.search,
    navigate: dataPaging.navigate,
    data: dictData,
    pageCount: Math.ceil(dataTotal / pageSize),
    total: dataTotal,
    isPageResolved: dictDataQuery.isSuccess,
  })

  const invalidateData = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.dictData(),
    })

  const createDataMutation = useMutation({
    mutationFn: createDictData,
    onSuccess: async () => {
      toast.success('字典项已创建。')
      await invalidateData()
    },
  })

  const updateDataMutation = useMutation({
    mutationFn: updateDictData,
    onSuccess: async () => {
      toast.success('字典项已更新。')
      await invalidateData()
    },
  })

  const deleteDataMutation = useMutation({
    mutationFn: (dataId: string) => deleteDictData([dataId]),
    onSuccess: async () => {
      toast.success('字典项已删除。')
      setDeleteDataTarget(null)
      if (dictData.length === 1 && pageNum > 1) setDataPage(pageNum - 1)
      await invalidateData()
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, '删除字典项失败，请重试。'))
    },
  })

  const openDataEditor = useMutation({
    mutationFn: (data: DictData) =>
      canReadDetail ? fetchDictDataDetail(data.id) : Promise.resolve(data),
    onSuccess: (data) => {
      if (!data) {
        toast.info('字典项不存在或已不可见。')
        void queryClient.invalidateQueries({ queryKey: queryKeys.dictData() })
        return
      }
      setEditingData(data)
      setDictDataDialogOpen(true)
    },
  })

  function openCreateDataDialog() {
    if (!selectedType) {
      return
    }
    setEditingData(undefined)
    setDictDataDialogOpen(true)
  }

  return {
    dataKeyword,
    setDataKeyword,
    dataStatus,
    setDataStatus,
    setDataPage,
    dictData,
    dictDataQuery,
    dataTable,
    dictDataDialogOpen,
    setDictDataDialogOpen,
    editingData,
    deleteDataTarget,
    setDeleteDataTarget,
    createDataMutation,
    updateDataMutation,
    deleteDataMutation,
    openDataEditor,
    openCreateDataDialog,
  }
}

export type DictDataState = ReturnType<typeof useDictData>
