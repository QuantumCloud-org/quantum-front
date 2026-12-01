import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const srcRoot = join(import.meta.dir, '../..')

function listSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listSources(path)
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : []
  })
}

function findSources(dir: string, pattern: RegExp) {
  return listSources(join(srcRoot, dir))
    .filter((path) => pattern.test(readFileSync(path, 'utf8')))
    .map((path) => relative(srcRoot, path))
}

describe('page conventions', () => {
  test('dialog context, bulk delete and parent picker have no feature copies', () => {
    const copies = [
      'features/system/user/components/users-provider.tsx',
      'features/system/user/components/users-dialog-state.ts',
      'features/system/user/components/data-table-bulk-actions.tsx',
      'features/system/user/components/users-multi-delete-dialog.tsx',
      'features/system/role/components/roles-provider.tsx',
      'features/system/role/components/roles-dialog-state.ts',
      'features/system/role/components/data-table-bulk-actions.tsx',
      'features/system/role/components/roles-multi-delete-dialog.tsx',
      'features/system/dept/components/dept-parent-picker.tsx',
      'features/system/menu/components/menu-parent-picker.tsx',
    ]

    expect(copies.filter((path) => existsSync(join(srcRoot, path)))).toEqual([])
  })

  test('nullable text normalization lives only in lib/api-normalize', () => {
    expect(
      findSources('.', /function (toNullableText|normalizeNullableText)\b/)
    ).toEqual([])
  })

  test('permission strings appear only in feature access.ts files', () => {
    expect(
      findSources('features', /'(system|monitor):/).filter(
        (path) => !path.endsWith('/access.ts')
      )
    ).toEqual([])
  })

  test('tree and dict pages only assemble their parts', () => {
    const oversized = ['menu', 'dept', 'dict']
      .map((name) => `features/system/${name}/index.tsx`)
      .filter(
        (path) =>
          readFileSync(join(srcRoot, path), 'utf8').split('\n').length > 150
      )

    expect(oversized).toEqual([])
  })
})
