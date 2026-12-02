import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

// Opening tags of filter controls; placeholders are not accessible names.
const controlTags = (source: string) =>
  [...source.matchAll(/<(Input|select|SelectDropdown)\b[^>]*?\/?>/gs)].map(
    (match) => match[0]
  )

test.each([
  'src/features/monitor/online/components/online-filters.tsx',
  'src/features/monitor/oper-log/components/oper-log-search-form.tsx',
  'src/features/monitor/login-log/components/login-log-search-form.tsx',
  'src/features/system/file/components/file-search-form.tsx',
  'src/features/system/dict/components/dict-type-panel.tsx',
  'src/features/system/dict/components/dict-data-panel.tsx',
  'src/features/system/dept/components/dept-tree-panel.tsx',
  'src/features/system/menu/components/menu-tree-panel.tsx',
])('%s labels every filter control', (path) => {
  const tags = controlTags(read(path))
  expect(tags.length).toBeGreaterThan(0)
  expect(tags.filter((tag) => !tag.includes('aria-label='))).toEqual([])
})

test.each([
  'src/features/system/dept/components/dept-tree-panel.tsx',
  'src/features/system/menu/components/menu-tree-panel.tsx',
])('%s labels its icon-only delete button', (path) => {
  expect(read(path)).toMatch(/aria-label=\{`删除/)
})

test('menu delete button shows on keyboard focus', () => {
  expect(
    read('src/features/system/menu/components/menu-tree-panel.tsx')
  ).toContain('focus-visible:opacity-100')
})
