import { useState } from 'react'

/**
 * Expanded node ids of a tree whose top branches start open: user toggles
 * are layered over `defaultExpandedIds`, so collapsing a default branch sticks.
 */
export function useTreeExpansion(defaultExpandedIds: Set<string>) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set())

  function toggleExpand(id: string, isOpen: boolean) {
    setExpandedIds((prev) => {
      const next = new Set(prev)

      if (isOpen) {
        next.add(id)
      } else {
        next.delete(id)
      }

      return next
    })

    setCollapsedIds((prev) => {
      const next = new Set(prev)

      if (isOpen) {
        next.delete(id)
      } else if (defaultExpandedIds.has(id)) {
        next.add(id)
      } else {
        next.delete(id)
      }

      return next
    })
  }

  return {
    expandedIds: new Set([
      ...[...defaultExpandedIds].filter((id) => !collapsedIds.has(id)),
      ...expandedIds,
    ]),
    toggleExpand,
  }
}
