import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { apiClient } from '@/lib/http'
import { REQUEST_TIMEOUT } from './env'

const root = join(import.meta.dir, '../..')

function read(path: string) {
  return readFileSync(join(root, path), 'utf8')
}

function sourceFiles(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap(
    (entry) => {
      const path = `${dir}/${entry.name}`
      if (entry.isDirectory()) return sourceFiles(path)
      return /\.tsx?$/.test(entry.name) ? [path] : []
    }
  )
}

describe('env configuration', () => {
  test('vite.config.ts relies on built-in env loading', () => {
    expect(read('vite.config.ts')).not.toContain('loadCustomEnv')
  })

  test('env files use Vite mode names', () => {
    // Existence only: these files may hold deployment values.
    expect(existsSync(join(root, '.env.development'))).toBe(true)
    expect(existsSync(join(root, '.env.production'))).toBe(true)
    expect(existsSync(join(root, '.env.dev'))).toBe(false)
    expect(existsSync(join(root, '.env.produce'))).toBe(false)
  })

  // Inline reads that production builds must dead-code-eliminate (see env.ts).
  const inlineExceptions = new Set([
    'VITE_FEATURE_MOCK',
    'src/components/app-devtools.tsx:DEV',
  ])

  test('import.meta.env is read only in src/config/env.ts or inline exceptions', () => {
    const offenders = sourceFiles('src')
      .filter((path) => path !== 'src/config/env.ts')
      .flatMap((path) =>
        [...read(path).matchAll(/import\.meta\.env\.(\w+)/g)]
          .filter(
            (match) =>
              !inlineExceptions.has(match[1]) &&
              !inlineExceptions.has(`${path}:${match[1]}`)
          )
          .map((match) => `${path}: ${match[0]}`)
      )

    expect(offenders).toEqual([])
  })
})

test('global request timeout defaults to 15000 ms', () => {
  expect(process.env.VITE_REQUEST_TIMEOUT).toBeUndefined()
  expect(REQUEST_TIMEOUT).toBe(15000)
  expect(apiClient.defaults.timeout).toBe(REQUEST_TIMEOUT)
})

describe('project metadata', () => {
  test('package name is quantum-front', () => {
    expect(JSON.parse(read('package.json')).name).toBe('quantum-front')
  })

  test.each([
    'src/features/auth/sign-up/index.tsx',
    'src/features/auth/otp/index.tsx',
    'src/features/auth/forgot-password/index.tsx',
    'src/features/dashboard/index.tsx',
  ])('%s is marked as a demo', (path) => {
    expect(read(path)).toContain('<DemoBadge')
  })
})
