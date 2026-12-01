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
