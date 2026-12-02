import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const srcRoot = new URL('../', import.meta.url).pathname
const nativeDateInput = /type=\{?['"](date|time|datetime-local|month|week)['"]/

test('src uses the shared date pickers instead of native date/time inputs', () => {
  const offenders = readdirSync(srcRoot, { recursive: true })
    .map(String)
    .filter(
      (path) =>
        /\.tsx?$/.test(path) &&
        !/\.test\.tsx?$/.test(path) &&
        !path.startsWith(join('components', 'ui'))
    )
    .filter((path) =>
      nativeDateInput.test(readFileSync(join(srcRoot, path), 'utf8'))
    )

  expect(offenders).toEqual([])
})
