/** Day-level date range; shape-compatible with react-day-picker's DateRange. */
export type DayRange = {
  from: Date | undefined
  to?: Date | undefined
}

export type DateRangePresetKey = 'today' | 'last7' | 'last30' | 'thisMonth'

export const DATE_RANGE_PRESETS: ReadonlyArray<{
  key: DateRangePresetKey
  label: string
}> = [
  { key: 'today', label: '今天' },
  { key: 'last7', label: '最近 7 天' },
  { key: 'last30', label: '最近 30 天' },
  { key: 'thisMonth', label: '本月' },
]

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

/** Local calendar day as `YYYY-MM-DD`. */
export function formatDay(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Resolves a preset to whole days ending today, relative to `now`. */
export function getPresetRange(key: DateRangePresetKey, now: Date): DayRange {
  const today = startOfDay(now)
  switch (key) {
    case 'today':
      return { from: today, to: today }
    case 'last7':
      return { from: addDays(today, -6), to: today }
    case 'last30':
      return { from: addDays(today, -29), to: today }
    case 'thisMonth':
      return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: today }
  }
}

/**
 * Widens a picked range to whole days: begin at 00:00:00, end at 23:59:59,
 * in the `YYYY-MM-DDTHH:mm:ss` format the log APIs accept. The times are
 * written from the calendar day, not the Date's wall clock, so a midnight
 * skipped by DST cannot shift them. A range with only a start day covers
 * that single day.
 */
export function toDateRangeParams(range: DayRange | undefined): {
  beginTime?: string
  endTime?: string
} {
  if (!range?.from) return {}
  return {
    beginTime: `${formatDay(range.from)}T00:00:00`,
    endTime: `${formatDay(range.to ?? range.from)}T23:59:59`,
  }
}

/**
 * Trigger label, e.g. `2026-02-03 ~ 2026-02-14`. A half-open range (legacy
 * URLs carrying only one bound) renders as `YYYY-MM-DD ~` or `~ YYYY-MM-DD`
 * so an active filter is never invisible.
 */
export function formatDateRangeLabel(range: DayRange) {
  const from = range.from ? formatDay(range.from) : ''
  const to = range.to ? formatDay(range.to) : ''
  if (from && to) return `${from} ~ ${to}`
  if (from) return `${from} ~`
  if (to) return `~ ${to}`
  return ''
}

const dayPrefix = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/

function parseDay(value: string | undefined) {
  const match = value ? dayPrefix.exec(value) : null
  if (!match) return undefined
  const [, year, month, day] = match
  return new Date(Number(year), Number(month) - 1, Number(day))
}

/**
 * Reads `beginTime`/`endTime` search params back into a day range. Only the
 * date part is used, so older minute-precision URLs still load.
 */
export function parseDateRangeParams(
  beginTime: string | undefined,
  endTime: string | undefined
): DayRange | undefined {
  const from = parseDay(beginTime)
  const to = parseDay(endTime)
  if (!from && !to) return undefined
  return { from, to }
}
