import { build } from 'vite'
import { afterAll, beforeAll, expect, setDefaultTimeout, test } from 'bun:test'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

setDefaultTimeout(300_000)

const fixtureMarkers = ['demo.user', '演示用户管理员', 'MOCK_MENU_ROUTERS']
const previousMockFlag = process.env.VITE_FEATURE_MOCK
let outDir: string

beforeAll(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'quantum-build-'))
})

afterAll(async () => {
  if (previousMockFlag === undefined) delete process.env.VITE_FEATURE_MOCK
  else process.env.VITE_FEATURE_MOCK = previousMockFlag
  await rm(outDir, { recursive: true, force: true })
})

test('a production build drops mock fixtures even with the mock flag set', async () => {
  process.env.VITE_FEATURE_MOCK = 'true'
  await build({
    mode: 'production',
    logLevel: 'silent',
    build: { outDir, emptyOutDir: true },
  })

  const files = await readdir(outDir, { recursive: true, withFileTypes: true })
  const leaks: string[] = []
  for (const file of files.filter((entry) => entry.isFile())) {
    const path = join(file.parentPath, file.name)
    const content = await readFile(path, 'utf8')
    for (const marker of fixtureMarkers) {
      if (content.includes(marker)) leaks.push(`${file.name}: ${marker}`)
    }
  }

  expect(files.length).toBeGreaterThan(0)
  expect(leaks).toEqual([])
})
