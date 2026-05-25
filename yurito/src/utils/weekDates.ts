export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Parse "YYYY-MM-DD" as LOCAL midnight (avoids UTC→local timezone shift)
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Returns Mon–Sun of the week containing the given date string
export function getWeekDates(anchorStr: string): string[] {
  const d = parseLocalDate(anchorStr)
  const day = d.getDay() === 0 ? 7 : d.getDay() // treat Sunday as 7
  d.setDate(d.getDate() - (day - 1))             // move to Monday
  return Array.from({ length: 7 }, (_, i) => {
    const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)
    return toDateStr(dd)
  })
}

// Returns all dates in the month (YYYY-MM-DD)
export function getMonthDates(year: number, month: number): string[] {
  const result: string[] = []
  const d = new Date(year, month - 1, 1)
  while (d.getMonth() === month - 1) {
    result.push(toDateStr(d))
    d.setDate(d.getDate() + 1)
  }
  return result
}

// Day-of-week label
export const DOW_LABELS = ['月', '火', '水', '木', '金', '土', '日']

export function shiftWeek(anchor: string, direction: 1 | -1): string {
  const d = new Date(anchor)
  d.setDate(d.getDate() + direction * 7)
  return toDateStr(d)
}

import type { TemplateBinding } from '@/types/schedule'

export function getApplicableDates(recurrence: TemplateBinding['recurrence']): string[] {
  if (recurrence.type === 'weekly') {
    const daysOfWeek = recurrence.daysOfWeek ?? []
    if (daysOfWeek.length === 0) return []
    const start = new Date()
    const end = new Date(start)
    end.setDate(end.getDate() + 28)
    const dates: string[] = []
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    while (cur <= end) {
      if (daysOfWeek.includes(cur.getDay())) dates.push(toDateStr(cur))
      cur.setDate(cur.getDate() + 1)
    }
    return dates
  }
  if (recurrence.type === 'dateRange') {
    const { startDate, endDate, daysOfWeek } = recurrence
    if (!startDate || !endDate) return []
    const dates: string[] = []
    const cur = parseLocalDate(startDate)
    const end = parseLocalDate(endDate)
    while (cur <= end) {
      if (!daysOfWeek?.length || daysOfWeek.includes(cur.getDay())) dates.push(toDateStr(cur))
      cur.setDate(cur.getDate() + 1)
    }
    return dates
  }
  return []
}

export function isTemplateApplicableToDate(binding: TemplateBinding, date: string): boolean {
  const { recurrence } = binding
  const dayOfWeek = parseLocalDate(date).getDay()

  if (recurrence.type === 'weekly') {
    return recurrence.daysOfWeek?.includes(dayOfWeek) ?? false
  }
  if (recurrence.type === 'dateRange') {
    const start = recurrence.startDate
    const end = recurrence.endDate
    if (!start || !end) return false  // 日付未設定は適用しない
    const inRange = date >= start && date <= end
    if (!inRange) return false
    // 曜日指定がある場合はさらに絞り込む
    if (recurrence.daysOfWeek?.length) return recurrence.daysOfWeek.includes(dayOfWeek)
    return true
  }
  // interval type: not shown in UI, treat as non-applicable
  return false
}
