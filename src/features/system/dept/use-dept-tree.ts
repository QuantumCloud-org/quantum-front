import { useState } from 'react'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { useTreeExpansion } from '@/hooks/use-tree-expansion'
import { fetchDeptList } from './api'
import {
  createDefaultExpandedDeptIds,
  ensureDeptPathExpanded,
  findDeptById,
  findFirstDeptId,
  type DeptFilterStatus,
} from './model'

/** Department tree query, filters, selection and expansion. */
export function useDeptTree() {
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null)
  const [treeKeyword, setTreeKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<DeptFilterStatus>('all')

  const deptTreeQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.deptList(statusFilter),
      queryFn: () => fetchDeptList({ status: statusFilter }),
    })
  )
  const deptTreeData = deptTreeQuery.data
  const deptTree = deptTreeData ?? []
  const resolvedSelectedDeptId =
    selectedDeptId !== null && findDeptById(deptTree, selectedDeptId)
      ? selectedDeptId
      : findFirstDeptId(deptTree)
  const selectedDept =
    resolvedSelectedDeptId === null
      ? undefined
      : findDeptById(deptTree, resolvedSelectedDeptId)

  const expansion = useTreeExpansion(createDefaultExpandedDeptIds(deptTree))
  const effectiveExpandedDeptIds = ensureDeptPathExpanded(
    expansion.expandedIds,
    deptTree,
    resolvedSelectedDeptId
  )

  return {
    deptTree,
    isPending: deptTreeQuery.isPending,
    treeKeyword,
    setTreeKeyword,
    statusFilter,
    setStatusFilter,
    resolvedSelectedDeptId,
    selectedDept,
    setSelectedDeptId,
    effectiveExpandedDeptIds,
    toggleExpand: expansion.toggleExpand,
  }
}

export type DeptTreeState = ReturnType<typeof useDeptTree>
