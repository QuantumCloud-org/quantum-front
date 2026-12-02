import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

// No DOM in bun test: check that every close path shares the resetting handler.
test('取消 closes through the same handler that resets the dialog', () => {
  const source = readFileSync(
    new URL('./components/file-upload-dialog.tsx', import.meta.url),
    'utf8'
  )
  const handler = source.match(
    /function handleOpenChange\(next: boolean\) \{([\s\S]*?)\n {2}\}/
  )?.[1]
  expect(handler).toContain('resetState()')
  expect(source).toContain('onOpenChange={handleOpenChange}')
  expect(source).toMatch(
    /onClick=\{\(\) => handleOpenChange\(false\)\}\s*>\s*取消/
  )
  expect(source).not.toContain('onOpenChange(false)')
})
