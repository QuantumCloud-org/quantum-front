import { describe, expect, setDefaultTimeout, test } from 'bun:test'
import { ESLint } from 'eslint'

setDefaultTimeout(60_000)

const eslint = new ESLint({ cwd: process.cwd() })

async function restrictedImportMessages(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages.filter(
    (message) => message.fatal || message.ruleId === 'no-restricted-imports'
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

  test('a feature cannot import axios', async () => {
    const messages = await restrictedImportMessages(
      'src/features/system/dict/api.ts',
      "export { isAxiosError } from 'axios'\n"
    )

    expect(messages).toHaveLength(1)
  })

  test.each([
    [
      'src/features/system/role/api.ts',
      "export { roleManagementSearchSchema } from '@/features/system/role/search-schema'\n",
    ],
    ['src/features/system/dict/api.ts', "export { cn } from '@/lib/utils'\n"],
    ['src/lib/utils.ts', "export { apiClient } from '@/lib/http'\n"],
    [
      'src/app/router.ts',
      "export { getMenuRouters } from '@/features/system/menu/api'\n",
    ],
  ])('%s allows layered imports', async (filePath, code) => {
    expect(await restrictedImportMessages(filePath, code)).toHaveLength(0)
  })
})
