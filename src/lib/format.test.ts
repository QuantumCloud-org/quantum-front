import { describe, expect, test } from 'bun:test'
import { formatCount, formatDateTime } from './format'

describe('formatDateTime', () => {
  test('formats timestamps as zh-CN 24-hour date time', () => {
    expect(formatDateTime('2026-04-19T20:05:09')).toBe('2026/04/19 20:05:09')
  })

  test('falls back for missing or unparsable values', () => {
    expect(formatDateTime(null)).toBe('未记录')
    expect(formatDateTime(undefined)).toBe('未记录')
    expect(formatDateTime('')).toBe('未记录')
    expect(formatDateTime('not-a-date')).toBe('not-a-date')
  })
})

test('formatCount groups thousands', () => {
  expect(formatCount(10000)).toBe('10,000')
})

test('source code formats through @/lib/format instead of toLocaleString', async () => {
  const offenders: string[] = []
  for await (const path of new Bun.Glob('src/**/*.{ts,tsx}').scan('.')) {
    if (/\.test\.tsx?$/.test(path)) continue
    if ((await Bun.file(path).text()).includes('toLocaleString(')) {
      offenders.push(path)
    }
  }

  expect(offenders).toEqual([])
})
