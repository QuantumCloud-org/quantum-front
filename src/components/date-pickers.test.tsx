import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { DatePicker } from './date-picker'
import { DateRangePicker } from './date-range-picker'
import { Calendar } from './ui/calendar'

const noop = () => undefined

describe('Calendar', () => {
  const markup = renderToStaticMarkup(
    <Calendar mode='single' defaultMonth={new Date(2026, 11, 1)} />
  )

  test('renders Chinese month captions and weekday headers', () => {
    expect(markup).toContain('2026年12月')
    expect(markup).not.toMatch(/December|>Mo<|>Su<|Next Month|Previous Month/)
  })

  test('labels the month dropdown in Chinese', () => {
    const dropdown = renderToStaticMarkup(
      <Calendar
        mode='single'
        captionLayout='dropdown'
        defaultMonth={new Date(2026, 11, 1)}
      />
    )
    expect(dropdown).toContain('十二月')
    expect(dropdown).not.toMatch(/>Dec|December/)
  })

  test('starts the week on Monday', () => {
    const headers = [...markup.matchAll(/<th[^>]*aria-label="([^"]+)"/g)].map(
      ([, label]) => label
    )
    expect(headers[0]).toBe('星期一')
    expect(headers[6]).toBe('星期日')
  })
})

describe('DateRangePicker', () => {
  test('shows the picked range by day with a clear button', () => {
    const markup = renderToStaticMarkup(
      <DateRangePicker
        value={{ from: new Date(2026, 1, 3), to: new Date(2026, 1, 14) }}
        onChange={noop}
      />
    )
    expect(markup).toContain('2026-02-03 ~ 2026-02-14')
    expect(markup).toContain('aria-label="清除"')
  })

  test('keeps an end-only legacy condition visible and clearable', () => {
    const markup = renderToStaticMarkup(
      <DateRangePicker
        value={{ from: undefined, to: new Date(2026, 1, 14) }}
        onChange={noop}
      />
    )
    expect(markup).toContain('~ 2026-02-14')
    expect(markup).toContain('aria-label="清除"')
  })

  test('shows a placeholder and no clear button when empty', () => {
    const markup = renderToStaticMarkup(
      <DateRangePicker value={undefined} onChange={noop} />
    )
    expect(markup).toContain('选择时间范围')
    expect(markup).not.toContain('aria-label="清除"')
  })
})

describe('DatePicker', () => {
  test('shows the picked day with a clear button', () => {
    const markup = renderToStaticMarkup(
      <DatePicker value={new Date(2026, 1, 3)} onChange={noop} />
    )
    expect(markup).toContain('2026-02-03')
    expect(markup).toContain('aria-label="清除"')
  })

  test('shows a placeholder when empty', () => {
    const markup = renderToStaticMarkup(
      <DatePicker value={undefined} onChange={noop} />
    )
    expect(markup).toContain('选择日期')
    expect(markup).not.toContain('aria-label="清除"')
  })
})
