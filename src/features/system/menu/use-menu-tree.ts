import { useState } from 'react'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { useTreeExpansion } from '@/hooks/use-tree-expansion'
import { fetchMenuTree } from './api'
import {
  createDefaultExpandedMenuIds,
  ensureMenuPathExpanded,
  findFirstMenuId,
  findMenuById,
  type MenuTypeFilter,
} from './model'

/** Menu tree query, filters, selection and expansion. */
export function useMenuTree() {
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null)
  const [treeKeyword, setTreeKeyword] = useState('')
  const [menuTypeFilter, setMenuTypeFilter] = useState<MenuTypeFilter>('all')

  const menuTreeQuery = useQuery(
    queryOptions({
      queryKey: queryKeys.menuList(),
      queryFn: () => fetchMenuTree(),
    })
  )

  const menuTree = menuTreeQuery.data ?? []
  const resolvedSelectedMenuId =
    selectedMenuId !== null && findMenuById(menuTree, selectedMenuId)
      ? selectedMenuId
      : findFirstMenuId(menuTree)
  const selectedMenu =
    resolvedSelectedMenuId === null
      ? undefined
      : findMenuById(menuTree, resolvedSelectedMenuId)

  const expansion = useTreeExpansion(createDefaultExpandedMenuIds(menuTree))
  const effectiveExpandedMenuIds = ensureMenuPathExpanded(
    expansion.expandedIds,
    menuTree,
    resolvedSelectedMenuId
  )

  return {
    menuTree,
    isPending: menuTreeQuery.isPending,
    treeKeyword,
    setTreeKeyword,
    menuTypeFilter,
    setMenuTypeFilter,
    resolvedSelectedMenuId,
    selectedMenu,
    setSelectedMenuId,
    effectiveExpandedMenuIds,
    toggleExpand: expansion.toggleExpand,
  }
}

export type MenuTreeState = ReturnType<typeof useMenuTree>
