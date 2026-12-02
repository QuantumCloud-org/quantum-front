import { build, loadEnv, resolveConfig, type Rolldown } from 'vite'
import { afterAll, beforeAll, expect, setDefaultTimeout, test } from 'bun:test'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { apiOrigin, contentSecurityPolicy } from './csp'

setDefaultTimeout(300_000)

// Entry chunk gzip size at main@d678dd1 before vendor grouping (vite reports kB = 1000 B).
const baselineEntryGzipBytes = 80_160
const vendorGroups = [
  'vendor-react',
  'vendor-tanstack',
  'vendor-radix',
  'vendor-recharts',
]
const fixtureMarkers = ['demo.user', '演示用户管理员', 'MOCK_MENU_ROUTERS']
const previousMockFlag = process.env.VITE_FEATURE_MOCK
const previousNodeEnv = process.env.NODE_ENV
let outDir: string
let chunks: Rolldown.OutputChunk[]

beforeAll(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'quantum-build-'))
  process.env.VITE_FEATURE_MOCK = 'true'
  // bun test sets NODE_ENV=test, which Vite keeps and which makes React
  // resolve its development builds; match the `vite build` CLI instead.
  process.env.NODE_ENV = 'production'
  const result = await build({
    mode: 'production',
    logLevel: 'silent',
    build: { outDir, emptyOutDir: true },
  })
  const [output] = Array.isArray(result) ? result : [result]
  chunks = (output as Rolldown.RolldownOutput).output.filter(
    (item): item is Rolldown.OutputChunk => item.type === 'chunk'
  )
})

afterAll(async () => {
  if (previousMockFlag === undefined) delete process.env.VITE_FEATURE_MOCK
  else process.env.VITE_FEATURE_MOCK = previousMockFlag
  if (previousNodeEnv === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = previousNodeEnv
  await rm(outDir, { recursive: true, force: true })
})

function chunkByFile(fileName: string) {
  const chunk = chunks.find((item) => item.fileName === fileName)
  if (!chunk) throw new Error(`missing chunk ${fileName}`)
  return chunk
}

// File names of a chunk plus everything it imports statically, i.e. what the
// browser must fetch before the chunk can run.
function staticClosure(root: Rolldown.OutputChunk) {
  const seen = new Set<string>()
  const pending = [root.fileName]
  while (pending.length) {
    const fileName = pending.pop()!
    if (seen.has(fileName)) continue
    seen.add(fileName)
    pending.push(...chunkByFile(fileName).imports)
  }
  return seen
}

function chunksContaining(pathPart: string) {
  return chunks.filter((chunk) =>
    chunk.moduleIds.some((id) => id.includes(pathPart))
  )
}

function entryChunk() {
  const entry = chunks.find((chunk) => chunk.isEntry)
  if (!entry) throw new Error('missing entry chunk')
  return entry
}

test('a production build drops mock fixtures even with the mock flag set', async () => {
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

test('recharts stays out of the first-screen and dashboard static graph', async () => {
  const recharts = chunksContaining('/node_modules/recharts/').map(
    (chunk) => chunk.fileName
  )
  const [dashboard] = chunksContaining('/src/features/dashboard/index.tsx')
  const html = await readFile(join(outDir, 'index.html'), 'utf8')
  const preloads = [
    ...html.matchAll(/rel="modulepreload"[^>]*href="\/([^"]+)"/g),
  ].map((match) => match[1])

  expect(recharts.length).toBeGreaterThan(0)
  expect(dashboard).toBeDefined()
  expect(preloads.length).toBeGreaterThan(0)
  for (const fileName of recharts) {
    expect(preloads).not.toContain(fileName)
    expect(staticClosure(entryChunk())).not.toContain(fileName)
    expect(staticClosure(dashboard)).not.toContain(fileName)
  }
})

test('fonts are self-hosted with their licenses', async () => {
  const files = await readdir(outDir, { recursive: true, withFileTypes: true })
  const external: string[] = []
  for (const file of files.filter((entry) => entry.isFile())) {
    if (file.name.endsWith('.woff2')) continue
    const content = await readFile(join(file.parentPath, file.name), 'utf8')
    if (/fonts\.(googleapis|gstatic)\.com/.test(content)) {
      external.push(file.name)
    }
  }
  const fonts = await readdir(join(import.meta.dir, '../../public/fonts'))

  expect(external).toEqual([])
  expect(fonts.some((name) => name.endsWith('.woff2'))).toBe(true)
  expect(fonts.some((name) => /^OFL.*\.txt$/.test(name))).toBe(true)
})

test('the entry stays within the gzip baseline and vendor groups exist', () => {
  const entryGzipBytes = gzipSync(entryChunk().code).length
  const names = chunks.map((chunk) => chunk.name)

  expect(entryGzipBytes).toBeLessThanOrEqual(baselineEntryGzipBytes)
  for (const group of vendorGroups) expect(names).toContain(group)
})

test('the build target covers Array.prototype.toSorted (Firefox 115+)', async () => {
  const config = await resolveConfig(
    { mode: 'production', logLevel: 'silent' },
    'build'
  )
  const targets = [config.build.target].flat()
  const firefox = targets.find(
    (target): target is string =>
      typeof target === 'string' && target.startsWith('firefox')
  )

  expect(firefox).toBeDefined()
  expect(Number(firefox!.slice('firefox'.length))).toBeGreaterThanOrEqual(115)
})

// A static import cycle between chunks lets the evaluation order depend on which
// lazy route loads first (recharts once read d3-shape bindings from analytics).
test('no static import cycle between chunks', () => {
  const visiting = new Set<string>()
  const done = new Set<string>()
  const cycle: string[] = []
  const visit = (fileName: string): boolean => {
    if (done.has(fileName)) return false
    if (visiting.has(fileName)) {
      cycle.push(fileName)
      return true
    }
    visiting.add(fileName)
    const found = chunkByFile(fileName).imports.some(visit)
    if (found) cycle.push(fileName)
    visiting.delete(fileName)
    done.add(fileName)
    return found
  }
  chunks.some((chunk) => visit(chunk.fileName))
  expect(cycle).toEqual([])
})

test('recharts chart dependencies live in the recharts vendor chunk', () => {
  const owners = chunksContaining('node_modules/d3-shape/').map(
    (chunk) => chunk.name
  )
  expect(owners).toEqual(['vendor-recharts'])
})

test('index.html carries the CSP meta and no inline script', async () => {
  const html = await readFile(join(outDir, 'index.html'), 'utf8')
  // Vite escapes the single quotes as &#39;; browsers decode them back.
  const policy = html
    .match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]
    ?.replaceAll('&#39;', "'")
  const api = apiOrigin(
    loadEnv('production', join(import.meta.dir, '../..'), 'VITE_')
      .VITE_API_BASE_URL
  )
  const external = (policy ?? '')
    .split(/[\s;]+/)
    .filter((source) => /^[a-z]+:\/\//.test(source) && source !== api)

  expect(policy).toBe(contentSecurityPolicy(api))
  expect(policy).toContain("script-src 'self' 'wasm-unsafe-eval'")
  expect(policy).toContain("worker-src 'self'")
  expect(external).toEqual([])
  expect(html).not.toMatch(/<script(?![^>]*\ssrc=)[^>]*>/)
})

// netlify.toml is static, so an absolute production API origin must be listed
// there by hand; a relative base leaves connect-src at 'self'.
test('the netlify header connect-src matches the production API origin', async () => {
  const config = Bun.TOML.parse(
    await readFile(join(import.meta.dir, '../../netlify.toml'), 'utf8')
  ) as { headers?: { for: string; values: Record<string, string> }[] }
  const header = config.headers?.find((rule) => rule.for === '/*')?.values[
    'Content-Security-Policy'
  ]
  const api = apiOrigin(
    loadEnv('production', join(import.meta.dir, '../..'), 'VITE_')
      .VITE_API_BASE_URL
  )
  const connectSrc = (policy: string | undefined) =>
    policy
      ?.split(';')
      .map((directive) => directive.trim())
      .find((directive) => directive.startsWith('connect-src '))

  expect(connectSrc(header)).toBe(
    api ? `connect-src 'self' ${api}` : "connect-src 'self'"
  )
  expect(connectSrc(header)).toBe(connectSrc(contentSecurityPolicy(api)))
})
