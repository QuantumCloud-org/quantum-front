import { queryOptions } from '@tanstack/react-query'
import type { ApiResult } from '@/types/api'
import { getRecord } from '@/lib/api-normalize'
import { apiClient, unwrap } from '@/lib/http'
import { toId } from '@/lib/ids'
import { queryKeys } from '@/lib/query-keys'

type DeptSelectNode = { id: string; label: string; children: DeptSelectNode[] }

function normalizeDeptSelectNode(
  input: unknown,
  seen: Set<string>
): DeptSelectNode[] {
  const record = getRecord(input)
  const deptId = toId(record.id ?? record.deptId)
  const childrenSource = Array.isArray(record.children) ? record.children : []

  if (!deptId || deptId === '0') {
    return childrenSource.flatMap((child) =>
      normalizeDeptSelectNode(child, seen)
    )
  }

  if (seen.has(deptId)) {
    return []
  }

  seen.add(deptId)

  return [
    {
      id: deptId,
      label: String(record.label ?? record.deptName ?? ''),
      children: childrenSource.flatMap((child) =>
        normalizeDeptSelectNode(child, seen)
      ),
    },
  ]
}

async function fetchDeptTreeSelect(signal: AbortSignal) {
  const data = await unwrap(
    apiClient.get<ApiResult<unknown[]>>('/system/dept/treeselect', { signal })
  )

  const seen = new Set<string>()
  return data.flatMap((node) => normalizeDeptSelectNode(node, seen))
}

/** Defines the department picker query shared by user and role forms. */
export function deptTreeSelectQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.deptTreeSelect(),
    queryFn: ({ signal }) => fetchDeptTreeSelect(signal),
    staleTime: 60_000,
  })
}
