const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const

/** Format a byte count with 1024-based units, e.g. `1.4 MB`. */
export function formatBytes(bytes: number, fractionDigits = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return `0 B`
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), BYTE_UNITS.length - 1)
  const value = bytes / 1024 ** exponent
  const digits = exponent === 0 ? 0 : fractionDigits
  return `${value.toFixed(digits)} ${BYTE_UNITS[exponent]}`
}

/** Format a per-second byte rate, e.g. `1.4 MB/s`. */
export function formatSpeed(bytesPerSecond: number): string {
  return `${formatBytes(bytesPerSecond)}/s`
}

/** Split a formatted value like `1.4 MB/s` into its numeric and unit parts. */
export function splitUnit(formatted: string): { value: string; unit?: string } {
  const index = formatted.indexOf(' ')
  if (index === -1) return { value: formatted }
  return { value: formatted.slice(0, index), unit: formatted.slice(index + 1) }
}

/** Compact integer formatting with thousands separators, e.g. `12,480`. */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(value)
}

/** Format a duration in seconds into a human readable Chinese string. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—'
  const total = Math.floor(seconds)
  const days = Math.floor(total / 86_400)
  const hours = Math.floor((total % 86_400) / 3_600)
  const minutes = Math.floor((total % 3_600) / 60)
  const secs = total % 60

  if (days > 0) return `${days} 天 ${hours} 小时`
  if (hours > 0) return `${hours} 小时 ${minutes} 分`
  if (minutes > 0) return `${minutes} 分 ${secs} 秒`
  return `${secs} 秒`
}

const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const timeFormatter = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

/** Format an ISO timestamp from the mihomo API. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

/** Format just the clock part of an ISO timestamp. */
export function formatTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : timeFormatter.format(date)
}

const RELATIVE_STEPS: { limit: number; div: number; unit: string }[] = [
  { limit: 60, div: 1, unit: '秒' },
  { limit: 3600, div: 60, unit: '分' },
  { limit: 86_400, div: 3600, unit: '小时' },
  { limit: 2_592_000, div: 86_400, unit: '天' },
]

/** `3 分钟前` / `2 天前`；超过一个月直接给日期。 */
export function formatRelative(iso: string, now = Date.now()): string {
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return '—'
  const seconds = Math.max(0, Math.round((now - time) / 1000))
  if (seconds < 10) return '刚刚'
  for (const step of RELATIVE_STEPS) {
    if (seconds < step.limit) return `${Math.floor(seconds / step.div)} ${step.unit}前`
  }
  return formatDateTime(iso)
}
