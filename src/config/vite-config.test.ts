import type { UserConfig, UserConfigFnObject } from 'vite'
import { expect, test } from 'bun:test'
import viteConfig from '../../vite.config'

const configFor = (command: 'build' | 'serve', mode: string) =>
  (viteConfig as UserConfigFnObject)({ command, mode }) as UserConfig

test.each(['production', 'staging', 'development'])(
  'mock flag is pinned off in a %s build',
  (mode) => {
    expect(configFor('build', mode).define).toEqual({
      'import.meta.env.VITE_FEATURE_MOCK': JSON.stringify('false'),
    })
  }
)

test('dev server reads the mock flag from the shell', () => {
  expect(configFor('serve', 'development').define).toBeUndefined()
})
