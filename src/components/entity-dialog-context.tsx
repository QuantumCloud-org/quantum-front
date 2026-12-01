import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

/** Keeps the row mounted until the dialog close animation has finished. */
const ROW_RESET_DELAY_MS = 300

type EntityDialogContextValue<TRow, TKind extends string> = {
  open: TKind | null
  setOpen: Dispatch<SetStateAction<TKind | null>>
  currentRow: TRow | null
  setCurrentRow: Dispatch<SetStateAction<TRow | null>>
  /** Syncs a dialog's open state; closing a row dialog clears the row later. */
  handleOpenChange: (dialog: TKind, nextOpen: boolean) => void
}

/**
 * Creates the provider and hook that share which entity dialog is open and
 * the row it acts on. The `add` dialog never owns a row.
 */
export function createEntityDialogContext<TRow, TKind extends string>(
  name: string
) {
  const Context = createContext<EntityDialogContextValue<TRow, TKind> | null>(
    null
  )

  function EntityDialogProvider({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState<TKind | null>(null)
    const [currentRow, setCurrentRow] = useState<TRow | null>(null)
    const rowResetTimeoutRef = useRef<number | null>(null)

    useEffect(() => {
      return () => {
        if (rowResetTimeoutRef.current !== null) {
          window.clearTimeout(rowResetTimeoutRef.current)
        }
      }
    }, [])

    const handleOpenChange = (dialog: TKind, nextOpen: boolean) => {
      if (rowResetTimeoutRef.current !== null) {
        window.clearTimeout(rowResetTimeoutRef.current)
        rowResetTimeoutRef.current = null
      }

      setOpen(nextOpen ? dialog : null)

      if (nextOpen || dialog === 'add') {
        return
      }

      rowResetTimeoutRef.current = window.setTimeout(() => {
        setCurrentRow(null)
        rowResetTimeoutRef.current = null
      }, ROW_RESET_DELAY_MS)
    }

    return (
      <Context
        value={{ open, setOpen, currentRow, setCurrentRow, handleOpenChange }}
      >
        {children}
      </Context>
    )
  }

  function useEntityDialog() {
    const context = useContext(Context)

    if (!context) {
      throw new Error(`use${name} has to be used within <${name}Provider>`)
    }

    return context
  }

  return { EntityDialogProvider, useEntityDialog }
}
