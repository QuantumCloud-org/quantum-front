type FormValues = { id: string | null } & Record<string, unknown>

/**
 * Picks the `values` an edit form should mirror. Returns `current` itself when
 * nothing should change, so callers can store the result in state during
 * render without looping. A refetched record must not overwrite unsaved edits
 * of that same record — not even its version, so a stale save still surfaces
 * as a conflict instead of silently overwriting someone else's change.
 */
export function editFormValues<T extends FormValues>(
  current: T,
  incoming: T | undefined,
  draft: { isDirty: boolean; id: string | null | undefined }
) {
  if (
    !incoming ||
    (draft.isDirty && draft.id === incoming.id) ||
    sameValues(current, incoming)
  ) {
    return current
  }
  return incoming
}

function sameValues(left: FormValues, right: FormValues) {
  const keys = Object.keys(left)
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => left[key] === right[key])
  )
}
