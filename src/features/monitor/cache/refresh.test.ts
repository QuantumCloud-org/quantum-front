import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

// No DOM in bun test: the refresh handler must key off the cache shown, which
// falls back to the first row before any row is clicked.
test('刷新数据 refetches the details of the cache currently shown', () => {
  const source = readFileSync(new URL('./index.tsx', import.meta.url), 'utf8')
  expect(source).toMatch(
    /if \(currentCacheName\)[\s\S]{0,40}cacheDetailQuery\.refetch\(\)/
  )
  expect(source).not.toMatch(/if \(activeCacheName\)/)
})
