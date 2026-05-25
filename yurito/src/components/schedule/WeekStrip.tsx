import { getWeekDates, DOW_LABELS, parseLocalDate } from '@/utils/weekDates'
import { isHolidayOrWeekend } from '@/utils/japaneseHolidays'

interface Props {
  selectedDate: string
  today: string
  anchor: string              // which week to show (can differ from today)
  scheduleDates: Set<string>
  onSelectDate: (date: string) => void
  onPrevWeek: () => void
  onNextWeek: () => void
}

export default function WeekStrip({ selectedDate, today, anchor, scheduleDates, onSelectDate, onPrevWeek, onNextWeek }: Props) {
  const weekDates = getWeekDates(anchor)

  return (
    <div className="flex items-center gap-1 px-2">
      {/* Prev week */}
      <button onClick={onPrevWeek}
        className="w-8 h-full flex items-center justify-center flex-shrink-0 tap-card rounded-xl"
        style={{ color: '#888', fontSize: 20, minHeight: 72 }}>
        ‹
      </button>

      {/* Days */}
      <div className="flex flex-1 gap-1">
        {weekDates.map((date) => {
          const isToday = date === today
          const isPast = date < today
          const isSelected = date === selectedDate
          const isHoliday = isHolidayOrWeekend(date)
          const hasSchedule = scheduleDates.has(date)
          const dayNum = parseInt(date.slice(8))
          const dow = parseLocalDate(date).getDay()
          const dowLabel = DOW_LABELS[dow === 0 ? 6 : dow - 1]

          let bg = '#FFFFFF'
          let textColor = '#3D3D3D'
          let dotColor = '#E87A2A'

          if (isSelected && isToday) { bg = '#E87A2A'; textColor = '#FFF' }
          else if (isSelected) { bg = '#3D3D3D'; textColor = '#FFF' }
          else if (isToday) { bg = '#FFF3EC'; textColor = '#E87A2A' }
          else if (isPast) { bg = '#F5F5F5'; textColor = '#BBB'; dotColor = '#CCC' }
          else if (isHoliday) { bg = '#FFF0F0'; textColor = '#CC4444' }

          return (
            <button key={date} onClick={() => onSelectDate(date)}
              className="flex-1 flex flex-col items-center py-2 rounded-2xl tap-card gap-1"
              style={{ background: bg, border: isSelected ? 'none' : '1.5px solid #E8E4DC' }}>
              <span className="text-xs font-semibold"
                style={{ color: isSelected ? textColor : isHoliday && !isPast ? '#CC4444' : '#888' }}>
                {dowLabel}
              </span>
              <span className="text-lg font-bold" style={{ color: textColor }}>{dayNum}</span>
              <div className="h-2 flex items-center justify-center">
                {hasSchedule && (
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: isSelected ? textColor : dotColor }} />
                )}
              </div>
              {isPast && (
                <span style={{ fontSize: 10, color: '#CCC' }}>✓</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Next week */}
      <button onClick={onNextWeek}
        className="w-8 h-full flex items-center justify-center flex-shrink-0 tap-card rounded-xl"
        style={{ color: '#888', fontSize: 20, minHeight: 72 }}>
        ›
      </button>
    </div>
  )
}
