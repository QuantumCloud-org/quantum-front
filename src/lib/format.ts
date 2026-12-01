// Formatters are built once per module: constructing Intl objects per call
// (as toLocaleString does) is costly in table cells rendered per row.
const dateTimeFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const countFormat = new Intl.NumberFormat('en-US')

/** Formats an API timestamp; empty values read as '未记录', unparsable ones pass through. */
export function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return '未记录'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return dateTimeFormat.format(date)
}

/** Formats an integer count with thousands separators. */
export function formatCount(value: number) {
  return countFormat.format(value)
}
