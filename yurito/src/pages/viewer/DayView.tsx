import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { scheduleRepo, progressRepo } from '@/db'
import { useScheduleStore } from '@/store/scheduleStore'
import { useUIStore } from '@/store/uiStore'
import type { Schedule, Place } from '@/types/schedule'
import { today as todayFn } from '@/utils/date'
import { shiftWeek } from '@/utils/weekDates'
import CardImage from '@/components/media/CardImage'
import WeekStrip from '@/components/schedule/WeekStrip'
import MonthCalendar from '@/components/schedule/MonthCalendar'
import CopingBoard from '@/components/viewer/CopingBoard'

const COLOR_HEX: Record<string, string> = {
  blue: '#4A9EDB', green: '#5CB85C', orange: '#E87A2A', purple: '#9B59B6', teal: '#1ABC9C'
}

export default function DayView() {
  const todayStr = todayFn()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedDate = searchParams.get('date') || todayStr
  const [allSchedules, setAllSchedules] = useState<Schedule[]>([])
  const [weekAnchor, setWeekAnchor] = useState(() => searchParams.get('date') || todayStr)
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week')
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() + 1 }
  })

  const [copingOpen, setCopingOpen] = useState(false)
  const navigate = useNavigate()
  const { setCurrentSchedule, setCurrentProgress } = useScheduleStore()
  const { addPendingChanges } = useUIStore()

  const [allTemplates, setAllTemplates] = useState<Schedule[]>([])

  useEffect(() => {
    scheduleRepo.getAll().then((s) => {
      setAllSchedules(s.filter((x) => !x.isTemplate))
      setAllTemplates(s.filter((x) => x.isTemplate))
    })
  }, [])

  const scheduleDates = new Set(allSchedules.map((s) => s.date))
  const selectedSchedule = allSchedules.find((s) => s.date === selectedDate) ?? null

  function resolveActiveTemplateName(schedule: Schedule): string | null {
    if (!schedule.templateBindings?.length) return null
    const last = schedule.templateBindings[schedule.templateBindings.length - 1]
    return allTemplates.find((t) => t.id === last.templateId)?.title ?? null
  }

  async function openPlace(s: Schedule, placeId: string) {
    setCurrentSchedule(s)
    const progress = await progressRepo.getOrCreate(s.id, selectedDate)
    setCurrentProgress(progress)
    const unacknowledged = Object.entries(progress.changedBlocks)
      .filter(([, c]) => !c.acknowledged)
      .map(([blockId, change]) => {
        const block = s.places.flatMap((p) => p.blocks).find((b) => b.id === blockId)
        return { blockId, blockLabel: block?.label ?? change.newLabel, change }
      })
    if (unacknowledged.length > 0) addPendingChanges(unacknowledged)
    navigate(`/view/${s.id}/${placeId}`)
  }

  function handleSelectDate(date: string) {
    setSearchParams(date === todayStr ? {} : { date }, { replace: true })
    if (calendarMode === 'month') { setWeekAnchor(date); setCalendarMode('week') }
  }

  function handlePrevWeek() {
    const next = shiftWeek(weekAnchor, -1)
    setWeekAnchor(next)
  }

  function handleNextWeek() {
    const next = shiftWeek(weekAnchor, 1)
    setWeekAnchor(next)
  }

  // "あと何日で土日"
  function daysUntilWeekend(): number {
    const d = new Date(todayStr)
    for (let i = 0; i <= 7; i++) {
      const day = d.getDay()
      if (day === 0 || day === 6) return i
      d.setDate(d.getDate() + 1)
    }
    return 0
  }
  const untilWeekend = daysUntilWeekend()

  return (
    <div className="h-full flex flex-col animate-fade">
      {/* Calendar header */}
      <div className="pt-5 pb-3 space-y-3 flex-shrink-0">
        {/* Mode toggle */}
        <div className="flex items-center justify-between px-5">
          <div>
            <p className="text-sm" style={{ color: '#888' }}>
              {new Date(selectedDate).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })}
            </p>
            {untilWeekend > 0 && selectedDate === todayStr && (
              <p className="text-sm font-semibold" style={{ color: '#CC4444' }}>
                あと {untilWeekend}日で おやすみ 🏠
              </p>
            )}
            {untilWeekend === 0 && selectedDate === todayStr && (
              <p className="text-sm font-semibold" style={{ color: '#CC4444' }}>
                きょうは おやすみ 🏠
              </p>
            )}
          </div>
          <button onClick={() => setCalendarMode(calendarMode === 'week' ? 'month' : 'week')}
            className="px-3 py-1.5 rounded-xl text-sm font-semibold tap-card"
            style={{ background: '#FFF', border: '1.5px solid #E0DBD3', color: '#3D3D3D' }}>
            {calendarMode === 'week' ? '月表示' : '週表示'}
          </button>
        </div>

        {calendarMode === 'week' ? (
          <WeekStrip
            selectedDate={selectedDate}
            today={todayStr}
            anchor={weekAnchor}
            scheduleDates={scheduleDates}
            onSelectDate={handleSelectDate}
            onPrevWeek={handlePrevWeek}
            onNextWeek={handleNextWeek}
          />
        ) : (
          <MonthCalendar
            year={calendarMonth.year}
            month={calendarMonth.month}
            today={todayStr}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            onPrevMonth={() => setCalendarMonth((m) => {
              const d = new Date(m.year, m.month - 2)
              return { year: d.getFullYear(), month: d.getMonth() + 1 }
            })}
            onNextMonth={() => setCalendarMonth((m) => {
              const d = new Date(m.year, m.month)
              return { year: d.getFullYear(), month: d.getMonth() + 1 }
            })}
          />
        )}
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: '#E8E4DC', margin: '0 20px' }} />

      {/* Day content */}
      <div className="flex-1 overflow-y-auto scroll-area px-5 pt-4 pb-8">
        {selectedSchedule ? (
          <div className="space-y-4">
            <div className="flex items-baseline gap-2 flex-wrap">
              <p className="text-lg font-bold" style={{ color: '#3D3D3D' }}>{selectedSchedule.title}</p>
              {resolveActiveTemplateName(selectedSchedule) && (
                <span className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: '#9B59B622', color: '#9B59B6', border: '1px solid #9B59B6' }}>
                  {resolveActiveTemplateName(selectedSchedule)}
                </span>
              )}
            </div>
            {selectedSchedule.places.map((place, i) => (
              <PlaceCard key={place.id} place={place} index={i}
                onClick={() => openPlace(selectedSchedule, place.id)} />
            ))}
          </div>
        ) : (
          <EmptyDay date={selectedDate} isPast={selectedDate < todayStr} />
        )}

        {/* 子ども自身が使えるよりそいカードボタン */}
        <button onClick={() => setCopingOpen(true)}
          className="w-full mt-6 py-5 rounded-3xl tap-card flex flex-col items-center gap-1"
          style={{ background: '#FFF', border: '2.5px solid #4A9EDB' }}>
          <span style={{ fontSize: 32 }}>🃏</span>
          <span className="text-base font-bold" style={{ color: '#4A9EDB' }}>これがほしい・つたえたいことがある</span>
        </button>

      </div>

      {copingOpen && <CopingBoard onClose={() => setCopingOpen(false)} />}
    </div>
  )
}

function PlaceCard({ place, index, onClick }: { place: Place; index: number; onClick: () => void }) {
  const color = COLOR_HEX[place.color] ?? '#4A9EDB'
  return (
    <div onClick={onClick}
      className="flex items-center gap-4 p-4 rounded-3xl tap-card"
      style={{ background: '#FFF', border: `2.5px solid ${color}`, minHeight: 100 }}>
      <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-base font-bold"
        style={{ background: color, color: '#FFF' }}>
        {index + 1}
      </div>
      <CardImage cardImageId={place.cardImageId} customImageKey={place.customImageKey}
        label={place.label} size="md" />
      <div className="flex-1">
        <p className="text-xl font-bold" style={{ color: '#3D3D3D' }}>{place.label}</p>
        {place.estimatedStart && (
          <p className="text-sm mt-0.5" style={{ color: '#888' }}>{place.estimatedStart}</p>
        )}
      </div>
      <div style={{ fontSize: 24, color: '#CCC' }}>›</div>
    </div>
  )
}

function EmptyDay({ date, isPast }: { date: string; isPast: boolean }) {
  const navigate = useNavigate()

  if (isPast) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 pt-12">
        <div style={{ fontSize: 56 }}>✓</div>
        <p className="text-lg font-semibold" style={{ color: '#CCC' }}>おわったひ</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center gap-5 pt-8">
      <div style={{ fontSize: 56 }}>📅</div>
      <p className="text-lg font-semibold text-center" style={{ color: '#888' }}>
        よていがまだないよ
      </p>
      <button
        onClick={() => navigate(`/admin?date=${date}`)}
        className="px-6 py-3 rounded-2xl text-base font-bold tap-card"
        style={{ background: '#E87A2A', color: '#FFF' }}>
        よていをついかする
      </button>
    </div>
  )
}
