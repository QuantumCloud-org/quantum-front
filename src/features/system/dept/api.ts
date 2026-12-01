import type { ApiResult } from '@/types/api'
import { getRecord } from '@/lib/api-normalize'
import { apiClient, unwrap } from '@/lib/http'
import { toId } from '@/lib/ids'
import {
  buildDeptCreatePayload,
  buildDeptListQuery,
  buildDeptUpdatePayload,
  dedupeDeptTreeRoots,
  type DeptDetail,
  type DeptEditTarget,
  type DeptFormInput,
  type DeptListSearch,
  type DeptTreeNode,
} from './model'

function normalizeDeptTreeNode(input: unknown): DeptTreeNode {
  const record = getRecord(input)
  const children = Array.isArray(record.children)
    ? record.children.map(normalizeDeptTreeNode)
    : []
  const deptId = toId(record.deptId ?? record.id) || '0'
  const parentId = toId(record.parentId) || '0'

  return {
    deptId,
    version: toId(record.version),
    parentId,
    deptName: String(record.deptName ?? record.label ?? ''),
    orderNum:
      record.orderNum === null || record.orderNum === undefined
        ? null
        : Number(record.orderNum),
    leader: typeof record.leader === 'string' ? record.leader : null,
    phone: typeof record.phone === 'string' ? record.phone : null,
    email: typeof record.email === 'string' ? record.email : null,
    status: Number(record.status ?? 1) === 0 ? 0 : 1,
    createTime:
      typeof record.createTime === 'string' ? record.createTime : null,
    children,
  }
}

export async function fetchDeptList(search?: Partial<DeptListSearch>) {
  const data = await unwrap(
    apiClient.get<ApiResult<DeptTreeNode[]>>('/system/dept/list', {
      params: buildDeptListQuery(search),
    })
  )

  return dedupeDeptTreeRoots(data.map(normalizeDeptTreeNode))
}

export async function fetchDeptDetail(deptId: string) {
  const data = await unwrap(
    apiClient.get<ApiResult<DeptDetail>>(`/system/dept/${deptId}`)
  )

  return normalizeDeptTreeNode(data)
}

export async function createDept(input: DeptFormInput) {
  const data = await unwrap(
    apiClient.post<ApiResult<string | number>>(
      '/system/dept',
      buildDeptCreatePayload(input)
    )
  )

  return toId(data)
}

export async function updateDept(input: DeptFormInput, target: DeptEditTarget) {
  return unwrap(
    apiClient.put<ApiResult<null>>(
      '/system/dept',
      buildDeptUpdatePayload(input, target)
    )
  )
}

export async function deleteDept(id: string) {
  return unwrap(apiClient.delete<ApiResult<null>>(`/system/dept/${id}`))
}
