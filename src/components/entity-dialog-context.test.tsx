import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { createEntityDialogContext } from './entity-dialog-context'

type Row = { id: string; name: string }

const { EntityDialogProvider, useEntityDialog } = createEntityDialogContext<
  Row,
  'add' | 'edit'
>('Things')

function Probe() {
  const { open, currentRow } = useEntityDialog()
  return (
    <span>
      {String(open)}:{currentRow?.name ?? 'none'}
    </span>
  )
}

test('entity dialog provider starts closed without a current row', () => {
  const html = renderToStaticMarkup(
    <EntityDialogProvider>
      <Probe />
    </EntityDialogProvider>
  )

  expect(html).toBe('<span>null:none</span>')
})

test('entity dialog hook refuses to run outside its provider', () => {
  expect(() => renderToStaticMarkup(<Probe />)).toThrow(
    'useThings has to be used within <ThingsProvider>'
  )
})

test('picking a row cancels the pending reset from a closed dialog', () => {
  const pendingTimers = new Set<number>()
  let nextTimerId = 0
  const globals = globalThis as { window?: unknown }
  const previousWindow = globals.window
  globals.window = {
    setTimeout: () => {
      pendingTimers.add(++nextTimerId)
      return nextTimerId
    },
    clearTimeout: (id: number) => pendingTimers.delete(id),
  }
  type Dialog = ReturnType<typeof useEntityDialog>
  let dialog!: Dialog
  function Capture({ onRender }: { onRender: (value: Dialog) => void }) {
    onRender(useEntityDialog())
    return null
  }

  try {
    renderToStaticMarkup(
      <EntityDialogProvider>
        <Capture onRender={(value) => (dialog = value)} />
      </EntityDialogProvider>
    )
    dialog.handleOpenChange('edit', false)
    expect(pendingTimers.size).toBe(1)

    dialog.setCurrentRow({ id: '2', name: 'next' })
    expect(pendingTimers.size).toBe(0)
  } finally {
    globals.window = previousWindow
  }
})
