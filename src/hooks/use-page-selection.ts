import { useState } from 'react'

type PageSelection = { scope: string; ids: Set<string> }
type SelectionUpdate = Set<string> | ((prev: Set<string>) => Set<string>)

const NONE = new Set<string>()

/** Ids picked under `scope`; a selection from any other page or filter reads as empty. */
export function selectedIn(selection: PageSelection, scope: string) {
  return selection.scope === scope ? selection.ids : NONE
}

export function updateSelection(
  selection: PageSelection,
  scope: string,
  update: SelectionUpdate
): PageSelection {
  const ids =
    typeof update === 'function' ? update(selectedIn(selection, scope)) : update
  return { scope, ids }
}

/** Row selection that clears whenever `scope` (page plus filters) changes. */
export function usePageSelection(scope: string) {
  const [selection, setSelection] = useState<PageSelection>({
    scope,
    ids: NONE,
  })
  const setSelectedIds = (update: SelectionUpdate) =>
    setSelection((prev) => updateSelection(prev, scope, update))
  return [selectedIn(selection, scope), setSelectedIds] as const
}
