const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

const pad2 = (n: number): string => String(n).padStart(2, '0')

export function formatUsd(value: number, digits = 2): string {
  return `$${value.toFixed(digits)}`
}

/** 161 -> "2m 41s". */
export function formatDuration(totalSec: number | undefined): string {
  if (totalSec === undefined) return '–'
  const sec = Math.max(0, Math.round(totalSec))
  return `${Math.floor(sec / 60)}m ${pad2(sec % 60)}s`
}

/** 58 -> "58 min", 240 -> "4 h 00 min". */
export function formatMinutes(totalMin: number): string {
  if (totalMin < 60) return `${totalMin} min`
  return `${Math.floor(totalMin / 60)} h ${pad2(totalMin % 60)} min`
}

/** 9600 -> "9.6k", 101000 -> "101k", 18280 -> "18.3k". */
export function formatTokensShort(tokens: number): string {
  if (tokens < 1000) return String(tokens)
  const thousands = tokens / 1000
  if (thousands >= 100) return `${Math.round(thousands)}k`
  return `${Number(thousands.toFixed(1))}k`
}

export function formatInt(value: number): string {
  return value.toLocaleString('en-US')
}

export function formatPercent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`
}

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function sameDay(a: Date, b: Date): boolean {
  return dateKey(a) === dateKey(b)
}

export function formatTime(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/** "Today 10:05", "Yesterday 19:47", otherwise "Sun 19:47" within a week or "30 Nov 19:47". */
export function formatStarted(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (sameDay(date, now)) return `Today ${formatTime(date)}`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameDay(date, yesterday)) return `Yesterday ${formatTime(date)}`
  const ageDays = (now.getTime() - date.getTime()) / 86_400_000
  if (ageDays < 7) return `${WEEKDAYS[date.getDay()]} ${formatTime(date)}`
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${formatTime(date)}`
}

/** "Sun 30 Nov". */
export function formatDay(date: Date): string {
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`
}

/** "Sun 30 Nov 19:20". */
export function formatSessionStart(iso: string): string {
  const date = new Date(iso)
  return `${formatDay(date)} ${formatTime(date)}`
}

/** Day of month for a YYYY-MM-DD key, e.g. "2026-11-05" -> "5". */
export function dayOfMonth(key: string): string {
  return String(Number(key.slice(8, 10)))
}

export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}
