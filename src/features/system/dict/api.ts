import type { ApiResult } from '@/types/api'
import { isApiError } from '@/lib/api-error'
import { getRecord, toNullableString } from '@/lib/api-normalize'
import { apiClient, unwrap } from '@/lib/http'
import { toId } from '@/lib/ids'
import {
  buildDictDataPayload,
  buildDictTypePayload,
  type DictData,
  type DictDataFormInput,
  type DictDataListQuery,
  type DictDefaultFlag,
  type DictStatus,
  type DictType,
  type DictTypeFormInput,
  type DictTypeListQuery,
  type PagedResult,
} from './model'

function normalizeStatus(value: unknown): DictStatus {
  return Number(value) === 0 ? 0 : 1
}

function normalizeDefaultFlag(value: unknown): DictDefaultFlag {
  return value === 'Y' ? 'Y' : 'N'
}

function normalizeDictType(input: unknown): DictType {
  const record = getRecord(input)
  return {
    id: toId(record.id),
    version: toId(record.version),
    dictName: String(record.dictName ?? ''),
    business: toNullableString(record.business),
    dictType: String(record.dictType ?? ''),
    status: normalizeStatus(record.status),
    remark: toNullableString(record.remark),
    createTime: toNullableString(record.createTime),
  }
}

function normalizeDictData(input: unknown): DictData {
  const record = getRecord(input)
  return {
    id: toId(record.id),
    version: toId(record.version),
    dictType: String(record.dictType ?? ''),
    dictLabel: String(record.dictLabel ?? ''),
    dictValue: String(record.dictValue ?? ''),
    dictSort: Number(record.dictSort ?? 0),
    cssClass: toNullableString(record.cssClass),
    listClass: toNullableString(record.listClass),
    isDefault: normalizeDefaultFlag(record.isDefault),
    status: normalizeStatus(record.status),
    remark: toNullableString(record.remark),
    createTime: toNullableString(record.createTime),
  }
}

const DICT_TYPE_PAGE_SIZE = 100

async function fetchDictTypePage(
  pageNum: number,
  query?: Partial<DictTypeListQuery>
) {
  return unwrap(
    apiClient.get<ApiResult<PagedResult<unknown>>>('/system/dict/type/list', {
      params: {
        pageNum,
        pageSize: DICT_TYPE_PAGE_SIZE,
        dictName: query?.dictName?.trim() || undefined,
        dictType: query?.dictType?.trim() || undefined,
        status: query?.status,
      },
    })
  )
}

/** Every matching dict type, read page by page so none are cut off. */
export async function fetchDictTypes(query?: Partial<DictTypeListQuery>) {
  const first = await fetchDictTypePage(1, query)
  const rest = await Promise.all(
    Array.from({ length: Number(first.pages ?? 1) - 1 }, (_, i) =>
      fetchDictTypePage(i + 2, query)
    )
  )
  return [first, ...rest]
    .flatMap((page) => page.records ?? [])
    .map(normalizeDictType)
}

export async function createDictType(input: DictTypeFormInput) {
  const data = await unwrap(
    apiClient.post<ApiResult<number | string>>(
      '/system/dict/type',
      buildDictTypePayload(input)
    )
  )

  return toId(data)
}

/** Updates a dictionary type using its original code and optimistic-lock version. */
export async function updateDictType({
  values,
  original,
}: {
  values: DictTypeFormInput
  original: Pick<DictType, 'id' | 'version' | 'dictType' | 'business'>
}) {
  return unwrap(
    apiClient.put<ApiResult<null>>('/system/dict/type', {
      ...buildDictTypePayload(
        { ...values, dictType: original.dictType },
        original.business
      ),
      ...dictUpdateIdentity(original),
    })
  )
}

export async function deleteDictTypes(ids: string[]) {
  return unwrap(
    apiClient.delete<ApiResult<null>>(`/system/dict/type/${ids.join(',')}`)
  )
}

export async function refreshDictCache() {
  return unwrap(
    apiClient.delete<ApiResult<null>>('/system/dict/type/refreshCache')
  )
}

/** Loads one server page of dictionary items. */
export async function fetchDictDataPage(
  query: DictDataListQuery,
  signal?: AbortSignal
) {
  const page = await unwrap(
    apiClient.get<ApiResult<PagedResult<unknown>>>('/system/dict/data/list', {
      params: {
        pageNum: query.pageNum,
        pageSize: query.pageSize,
        dictType: query.dictType,
        dictLabel: query.dictLabel?.trim() || undefined,
        status: query.status,
      },
      signal,
    })
  )
  return {
    total: Number(page.total),
    records: page.records.map(normalizeDictData),
  }
}

export async function createDictData(input: DictDataFormInput) {
  const data = await unwrap(
    apiClient.post<ApiResult<number | string>>(
      '/system/dict/data',
      buildDictDataPayload(input)
    )
  )

  return toId(data)
}

/** Updates a dictionary item using its optimistic-lock version. */
export async function updateDictData({
  values,
  original,
}: {
  values: DictDataFormInput
  original: Pick<DictData, 'id' | 'version'>
}) {
  return unwrap(
    apiClient.put<ApiResult<null>>('/system/dict/data', {
      ...buildDictDataPayload(values),
      ...dictUpdateIdentity(original),
    })
  )
}

export async function deleteDictData(ids: string[]) {
  return unwrap(
    apiClient.delete<ApiResult<null>>(`/system/dict/data/${ids.join(',')}`)
  )
}

function dictUpdateIdentity(record: { id: string; version: string }) {
  const id = toId(record.id)
  const version = toId(record.version)
  if (!id || !version) throw new Error('字典记录缺少 ID 或版本，请刷新后重试。')
  return { id, version }
}

async function fetchDictDetail<T>(
  path: string,
  normalize: (data: unknown) => T
): Promise<T | null> {
  try {
    const data = await unwrap(apiClient.get<ApiResult<unknown>>(path))
    return data == null ? null : normalize(data)
  } catch (error) {
    if (isApiError(error) && error.response?.status === 404) return null
    throw error
  }
}

/** Returns the visible dictionary type, or null if it cannot be found. */
export function fetchDictTypeDetail(id: string) {
  return fetchDictDetail(`/system/dict/type/${id}`, normalizeDictType)
}

/** Returns the visible dictionary item, or null if it cannot be found. */
export function fetchDictDataDetail(id: string) {
  return fetchDictDetail(`/system/dict/data/${id}`, normalizeDictData)
}
