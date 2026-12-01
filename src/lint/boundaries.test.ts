import { describe, expect, setDefaultTimeout, test } from 'bun:test'
import { ESLint } from 'eslint'

setDefaultTimeout(60_000)

const eslint = new ESLint({ cwd: process.cwd() })

async function restrictedImportMessages(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages.filter(
    (message) =>
      message.fatal ||
      message.ruleId === 'no-restricted-imports' ||
      message.ruleId === 'boundaries/no-relative-cross-feature'
  )
}

describe('layer boundaries', () => {
  test.each([
    ['src/lib/utils.ts', "export { routerPaths } from '@/app/navigation'\n"],
    [
      'src/components/search.tsx',
      "export { getMenuRouters } from '@/features/system/menu/api'\n",
    ],
    ['src/hooks/use-mobile.tsx', "export * from '@/app/router'\n"],
  ])('%s cannot import app or features', async (filePath, code) => {
    expect(await restrictedImportMessages(filePath, code)).toHaveLength(1)
  })

  test('a feature cannot import another feature', async () => {
    const messages = await restrictedImportMessages(
      'src/features/system/role/api.ts',
      "export { deptTreeSelectQueryOptions } from '@/features/system/dept/api'\n"
    )

    expect(messages).toHaveLength(1)
  })

  test('a group root file cannot import another feature', async () => {
    const messages = await restrictedImportMessages(
      'src/features/monitor/log-clean.ts',
      "export { deptTreeSelectQueryOptions } from '@/features/system/dept/api'\n"
    )

    expect(messages).toHaveLength(1)
  })

  test('a sub-feature cannot import a sibling sub-feature', async () => {
    const messages = await restrictedImportMessages(
      'src/features/monitor/oper-log/index.tsx',
      "export * from '@/features/monitor/online/api'\n"
    )

    expect(messages).toHaveLength(1)
  })

  test.each([
    ['src/features/system/role/api.ts', '../dept/api'],
    ['src/features/system/user/components/users-columns.tsx', '../../role/api'],
    ['src/features/monitor/log-clean.ts', './online/api'],
    ['src/features/monitor/log-clean.ts', './online'],
    ['src/features/dashboard/index.tsx', '../settings'],
    ['src/features/monitor/cache/index.tsx', '../../system/dept/api'],
  ])('%s cannot reach another feature via %s', async (filePath, source) => {
    const code = `export * from '${source}'\n`
    expect(await restrictedImportMessages(filePath, code)).toHaveLength(1)
  })

  test.each([
    ['src/features/system/user/components/users-columns.tsx', '../model'],
    ['src/features/system/role/api.ts', './model'],
    ['src/features/monitor/oper-log/index.tsx', '../log-clean'],
    ['src/features/monitor/log-clean.ts', './log-clean'],
    ['src/features/dashboard/index.tsx', './components/overview'],
  ])('%s may import %s within its feature', async (filePath, source) => {
    const code = `export * from '${source}'\n`
    expect(await restrictedImportMessages(filePath, code)).toHaveLength(0)
  })

  test.each([
    ['src/features/system/dict/api.ts', 'axios'],
    ['src/features/system/dict/api.ts', 'axios/unsafe/adapters/xhr.js'],
    ['src/features/monitor/log-clean.ts', 'axios'],
    ['src/features/monitor/log-clean.ts', 'axios/unsafe/adapters/xhr.js'],
  ])('%s cannot import %s', async (filePath, source) => {
    const code = `export * from '${source}'\n`
    expect(await restrictedImportMessages(filePath, code)).toHaveLength(1)
  })

  test.each([
    [
      'src/features/system/role/api.ts',
      "export { roleManagementSearchSchema } from '@/features/system/role/search-schema'\n",
    ],
    ['src/features/system/dict/api.ts', "export { cn } from '@/lib/utils'\n"],
    [
      'src/features/monitor/oper-log/index.tsx',
      "export { logCleanAccess } from '@/features/monitor/log-clean'\n",
    ],
    ['src/features/monitor/log-clean.ts', "export { cn } from '@/lib/utils'\n"],
    ['src/lib/utils.ts', "export { apiClient } from '@/lib/http'\n"],
    [
      'src/app/router.ts',
      "export { getMenuRouters } from '@/features/system/menu/api'\n",
    ],
  ])('%s allows layered imports', async (filePath, code) => {
    expect(await restrictedImportMessages(filePath, code)).toHaveLength(0)
  })
})
