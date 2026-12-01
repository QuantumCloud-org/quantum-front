import { build, type Rolldown } from 'vite'
import { afterAll, beforeAll, expect, setDefaultTimeout, test } from 'bun:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

setDefaultTimeout(300_000)

const srcDir = join(import.meta.dir, '..')
// Hand-written memos must carry this marker in the comment right above them.
const memoReasonMarker = 'Manual memo:'
const previousNodeEnv = process.env.NODE_ENV
let outDir: string
let chunks: Rolldown.OutputChunk[]

beforeAll(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'quantum-compiler-'))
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
  if (previousNodeEnv === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = previousNodeEnv
  await rm(outDir, { recursive: true, force: true })
})

// Comment lines directly above `lineIndex`, joined.
function commentAbove(lines: string[], lineIndex: number) {
  const comment: string[] = []
  for (let index = lineIndex - 1; index >= 0; index--) {
    const line = lines[index].trim()
    if (!line.startsWith('//')) break
    comment.unshift(line)
  }
  return comment.join(' ')
}

test('the production build is compiled by React Compiler', () => {
  // Compiled components import the memo cache hook from this module; React's
  // own bundle already contains the cache sentinel, so match the module id.
  const runtime = chunks.filter((chunk) =>
    chunk.moduleIds.some((id) => /react[\\/]compiler-runtime\.js$/.test(id))
  )

  expect(runtime.length).toBeGreaterThan(0)
})

test('hand-written memos outside components/ui state why they stay', async () => {
  const glob = new Bun.Glob('**/*.{ts,tsx}')
  const unexplained: string[] = []
  for await (const path of glob.scan(srcDir)) {
    if (path.startsWith('components/ui/') || /\.test\.tsx?$/.test(path)) {
      continue
    }
    const lines = (await readFile(join(srcDir, path), 'utf8')).split('\n')
    lines.forEach((line, index) => {
      if (!/\b(useMemo|useCallback)\s*[<(]/.test(line)) return
      if (commentAbove(lines, index).includes(memoReasonMarker)) return
      unexplained.push(`${relative(srcDir, join(srcDir, path))}:${index + 1}`)
    })
  }

  expect(unexplained).toEqual([])
})

test('the production build ships no devtools code', () => {
  const devtools = chunks.flatMap((chunk) =>
    chunk.moduleIds.filter((id) => /@tanstack[\\/]react-\w+-devtools/.test(id))
  )

  expect(devtools).toEqual([])
})
