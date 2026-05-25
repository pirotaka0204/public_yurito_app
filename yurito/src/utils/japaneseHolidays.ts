// Returns nth weekday of given month/year (0=Sun, 1=Mon, ...)
function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  const d = new Date(year, month - 1, 1)
  let count = 0
  while (d.getMonth() === month - 1) {
    if (d.getDay() === weekday) {
      count++
      if (count === n) return d.getDate()
    }
    d.setDate(d.getDate() + 1)
  }
  return -1
}

// Spring/Autumn equinox (approximate)
function springEquinox(year: number): number {
  return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4))
}
function autumnEquinox(year: number): number {
  return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4))
}

function getHolidaysForYear(year: number): Set<string> {
  const fmt = (m: number, d: number) =>
    `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`

  const holidays = new Set<string>([
    fmt(1, 1),                                          // 元日
    fmt(1, nthWeekday(year, 1, 1, 2)),                  // 成人の日(第2月曜)
    fmt(2, 11),                                         // 建国記念の日
    fmt(2, 23),                                         // 天皇誕生日
    fmt(3, springEquinox(year)),                        // 春分の日
    fmt(4, 29),                                         // 昭和の日
    fmt(5, 3),                                          // 憲法記念日
    fmt(5, 4),                                          // みどりの日
    fmt(5, 5),                                          // こどもの日
    fmt(7, nthWeekday(year, 7, 1, 3)),                  // 海の日(第3月曜)
    fmt(8, 11),                                         // 山の日
    fmt(9, nthWeekday(year, 9, 1, 3)),                  // 敬老の日(第3月曜)
    fmt(9, autumnEquinox(year)),                        // 秋分の日
    fmt(10, nthWeekday(year, 10, 1, 2)),                // スポーツの日(第2月曜)
    fmt(11, 3),                                         // 文化の日
    fmt(11, 23),                                        // 勤労感謝の日
  ])

  return holidays
}

const cache = new Map<number, Set<string>>()

export function isJapaneseHoliday(dateStr: string): boolean {
  const year = parseInt(dateStr.slice(0, 4))
  if (!cache.has(year)) cache.set(year, getHolidaysForYear(year))
  return cache.get(year)!.has(dateStr)
}

export function isWeekend(dateStr: string): boolean {
  const d = new Date(dateStr)
  return d.getDay() === 0 || d.getDay() === 6
}

export function isHolidayOrWeekend(dateStr: string): boolean {
  return isWeekend(dateStr) || isJapaneseHoliday(dateStr)
}
