import { getMonthDates, DOW_LABELS } from '@/utils/weekDates'
import { isHolidayOrWeekend } from '@/utils/japaneseHolidays'

interface Props {
  year: number
  month: number
  today: string
  selectedDate: string
  onSelectDate: (date: string) => void
  onPrevMonth: () => void
  onNextMonth: () => void
}

export default function MonthCalendar({ year, month, today, selectedDate, onSelectDate, onPrevMonth, onNextMonth }: Props) {
  const monthDates = getMonthDates(year, month)
  const firstDay = new Date(year, month - 1, 1).getDay()
  // Pad from Monday: getDay() returns 0=Sun, so Mon offset
  const offset = firstDay === 0 ? 6 : firstDay - 1

  return (
    <div className="px-4">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={onPrevMonth} className="w-10 h-10 rounded-full tap-card flex items-center justify-center"
          style={{ background: '#FFF', border: '1.5px solid #E0DBD3', fontSize: 18 }}>‹</button>
        <span className="text-lg font-bold" style={{ color: '#3D3D3D' }}>
          {year}年 {month}月
        </span>
        <button onClick={onNextMonth} className="w-10 h-10 rounded-full tap-card flex items-center justify-center"
          style={{ background: '#FFF', border: '1.5px solid #E0DBD3', fontSize: 18 }}>›</button>
      </div>

      {/* DOW header */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DOW_LABELS.map((label, i) => (
          <div key={label} className="text-center text-xs font-semibold py-1"
            style={{ color: i >= 5 ? '#CC4444' : '#888' }}>
            {label}
          </div>
        ))}
      </div>

      {/* Date grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Leading empty cells */}
        {Array.from({ length: offset }).map((_, i) => <div key={`e${i}`} />)}

        {monthDates.map((date) => {
          const isToday = date === today
          const isPast = date < today
          const isSelected = date === selectedDate
          const isHoliday = isHolidayOrWeekend(date)
          const dayNum = parseInt(date.slice(8))

          let bg = 'transparent'
          let textColor = '#3D3D3D'
          if (isSelected) { bg = isToday ? '#E87A2A' : '#3D3D3D'; textColor = '#FFF' }
          else if (isToday) { bg = '#FFF3EC'; textColor = '#E87A2A' }
          else if (isPast) { textColor = '#CCC' }
          else if (isHoliday) { textColor = '#CC4444' }

          return (
            <button key={date} onClick={() => onSelectDate(date)}
              className="aspect-square flex items-center justify-center rounded-xl tap-card text-sm font-semibold"
              style={{ background: bg, color: textColor }}>
              {dayNum}
            </button>
          )
        })}
      </div>
    </div>
  )
}
