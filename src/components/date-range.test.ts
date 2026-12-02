import { describe, expect, test } from 'bun:test'
import {
  formatDateRangeLabel,
  getPresetRange,
  parseDateRangeParams,
  toDateRangeParams,
} from './date-range'

// Wednesday 2026-12-02 14:30:15 local time.
const now = new Date(2026, 11, 2, 14, 30, 15)

function params(key: Parameters<typeof getPresetRange>[0]) {
  return toDateRangeParams(getPresetRange(key, now))
}

describe('getPresetRange', () => {
  test('today spans the whole current day', () => {
    expect(params('today')).toEqual({
      beginTime: '2026-12-02T00:00:00',
      endTime: '2026-12-02T23:59:59',
    })
  })

  test('last 7 days includes today', () => {
    expect(params('last7')).toEqual({
      beginTime: '2026-11-26T00:00:00',
      endTime: '2026-12-02T23:59:59',
    })
  })

  test('last 30 days includes today', () => {
    expect(params('last30')).toEqual({
      beginTime: '2026-11-03T00:00:00',
      endTime: '2026-12-02T23:59:59',
    })
  })

  test('this month runs from the first through today', () => {
    expect(params('thisMonth')).toEqual({
      beginTime: '2026-12-01T00:00:00',
      endTime: '2026-12-02T23:59:59',
    })
  })
})

describe('serialization', () => {
  test('zero-pads the calendar day', () => {
    const day = new Date(2026, 0, 5)
    expect(toDateRangeParams({ from: day, to: day })).toEqual({
      beginTime: '2026-01-05T00:00:00',
      endTime: '2026-01-05T23:59:59',
    })
  })

  test('keeps whole-day bounds on a day whose midnight DST skips', () => {
    // In America/Sao_Paulo 2018-11-04 00:00 did not exist, so the Date lands
    // on 01:00. A child process scopes the zone so no other test sees it.
    const script = `
      const { toDateRangeParams } = await import(${JSON.stringify(
        new URL('./date-range.ts', import.meta.url).pathname
      )})
      const day = new Date(2018, 10, 4)
      console.log(JSON.stringify(toDateRangeParams({ from: day, to: day })))
    `
    const result = Bun.spawnSync([process.execPath, '-e', script], {
      env: { ...process.env, TZ: 'America/Sao_Paulo' },
    })
    expect(JSON.parse(result.stdout.toString())).toEqual({
      beginTime: '2018-11-04T00:00:00',
      endTime: '2018-11-04T23:59:59',
    })
  })

  test('widens a picked range to whole days', () => {
    expect(
      toDateRangeParams({
        from: new Date(2026, 1, 3, 9, 0),
        to: new Date(2026, 1, 4, 9, 0),
      })
    ).toEqual({
      beginTime: '2026-02-03T00:00:00',
      endTime: '2026-02-04T23:59:59',
    })
  })

  test('labels a range by day', () => {
    expect(
      formatDateRangeLabel({
        from: new Date(2026, 1, 3),
        to: new Date(2026, 1, 14),
      })
    ).toBe('2026-02-03 ~ 2026-02-14')
  })

  test('labels a half-open range from legacy URLs', () => {
    expect(
      formatDateRangeLabel({ from: undefined, to: new Date(2026, 1, 14) })
    ).toBe('~ 2026-02-14')
    expect(formatDateRangeLabel({ from: new Date(2026, 1, 3) })).toBe(
      '2026-02-03 ~'
    )
  })

  test('reads URL params back into a day range', () => {
    expect(
      parseDateRangeParams('2026-02-03T00:00:00', '2026-02-14T23:59:59')
    ).toEqual({ from: new Date(2026, 1, 3), to: new Date(2026, 1, 14) })
  })

  test('accepts the legacy minute-precision URL params', () => {
    expect(parseDateRangeParams('2026-02-03T08:15', '')).toEqual({
      from: new Date(2026, 1, 3),
      to: undefined,
    })
  })

  test('ignores missing or malformed params', () => {
    expect(parseDateRangeParams(undefined, 'garbage')).toBeUndefined()
  })
})
