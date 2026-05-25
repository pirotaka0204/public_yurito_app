import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { scheduleRepo, userCardRepo } from '@/db'
import { importJobRepo } from '@/db/firestore'
import type { Schedule } from '@/types/schedule'
import type { UserCard } from '@/types/userCard'
import type { ImportJob } from '@/types/importJob'
import { buildPlaces } from '@/utils/buildPlaces'
import { today } from '@/utils/date'
import { generateId } from '@/utils/id'
import WeekStrip from '@/components/schedule/WeekStrip'
import { shiftWeek } from '@/utils/weekDates'
import MonthCalendar from '@/components/schedule/MonthCalendar'
import ScheduleImporter from '@/components/admin/ScheduleImporter'

export default function ScheduleList() {
  const todayStr = today()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [weekAnchor, setWeekAnchor] = useState(todayStr)
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week')
  const [showImporter, setShowImporter] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() + 1 }
  })
  const [doneJob, setDoneJob] = useState<ImportJob | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const navigate = useNavigate()

  async function load() {
    setSchedules(await scheduleRepo.getAll())
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    return importJobRepo.watchJobs((jobs) => {
      const done = jobs.find((j) => j.status === 'done')
      setDoneJob(done ?? null)
    })
  }, [])

  const daily = schedules.filter((s) => !s.isTemplate)
  const scheduleDates = new Set(daily.map((s) => s.date))
  const daySchedules = daily.filter((s) => s.date === selectedDate)

  async function createForDate(date: string) {
    const id = generateId()
    const s: Schedule = {
      id,
      title: `${date} のよてい`,
      date,
      isTemplate: false,
      places: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      metadata: {},
    }
    await scheduleRepo.save(s)
    navigate(`/admin/schedule/${id}`)
  }

  async function deleteSchedule(id: string) {
    if (!confirm('このよていを けしますか？')) return
    await scheduleRepo.delete(id)
    load()
  }

  function handleSelectDate(date: string) {
    setSelectedDate(date)
    if (calendarMode === 'month') { setWeekAnchor(date); setCalendarMode('week') }
  }

  return (
    <div className="flex flex-col h-full">
      {showImporter && (
        <ScheduleImporter date={selectedDate} onCancel={() => setShowImporter(false)} />
      )}

      {showConfirm && doneJob && (
        <ImportConfirmModal
          job={doneJob}
          onClose={async () => {
            await importJobRepo.delete(doneJob.id)
            setDoneJob(null)
            setShowConfirm(false)
          }}
          onSaved={() => {
            setDoneJob(null)
            setShowConfirm(false)
            load()
          }}
        />
      )}

      {/* Calendar section */}
      <div className="pt-4 pb-3 space-y-3 flex-shrink-0" style={{ background: '#F5F0E8' }}>
        <div className="flex items-center justify-between px-4">
          <p className="text-base font-bold" style={{ color: '#3D3D3D' }}>
            {new Date(selectedDate).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })}
          </p>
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
            onPrevWeek={() => setWeekAnchor(shiftWeek(weekAnchor, -1))}
            onNextWeek={() => setWeekAnchor(shiftWeek(weekAnchor, 1))}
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

      <div style={{ height: 1, background: '#E8E4DC' }} />

      {/* 完了バナー */}
      {doneJob && !showConfirm && (
        <div
          className="mx-4 mt-3 p-4 rounded-2xl flex items-center gap-3 tap-card"
          style={{ background: '#E8F4E8', border: '1.5px solid #6BBF6B' }}
          onClick={() => setShowConfirm(true)}
        >
          <span className="text-2xl">📋</span>
          <div className="flex-1">
            <p className="text-sm font-bold" style={{ color: '#2D7A2D' }}>
              時間割インポートが完了しました
            </p>
            <p className="text-xs" style={{ color: '#4A9A4A' }}>タップして確認する</p>
          </div>
        </div>
      )}

      {/* Day detail */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-6 space-y-4">
        {daySchedules.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold" style={{ color: '#888' }}>このひのよてい</p>
            {daySchedules.map((s) => (
              <div key={s.id} className="flex items-center gap-3 p-4 rounded-2xl"
                style={{ background: '#FFF', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                <div className="flex-1 min-w-0" onClick={() => navigate(`/admin/schedule/${s.id}`)}>
                  <p className="font-bold truncate" style={{ color: '#3D3D3D' }}>{s.title}</p>
                  <p className="text-sm" style={{ color: '#888' }}>{s.places.length}かしょ</p>
                </div>
                <button onClick={() => navigate(`/admin/schedule/${s.id}`)}
                  className="px-3 py-2 rounded-xl text-sm font-semibold tap-card"
                  style={{ background: '#F0EDE6', color: '#3D3D3D' }}>
                  へんしゅう
                </button>
                <button onClick={() => deleteSchedule(s.id)}
                  className="px-3 py-2 rounded-xl text-sm font-semibold tap-card"
                  style={{ background: '#FFE5E5', color: '#CC4444' }}>
                  けす
                </button>
              </div>
            ))}
            <button onClick={() => createForDate(selectedDate)}
              className="w-full h-12 rounded-2xl text-sm font-bold tap-card"
              style={{ background: '#FFF', color: '#E87A2A', border: '2px dashed #E87A2A' }}>
              + この日にもう一つ追加
            </button>
            <button onClick={() => setShowImporter(true)}
              className="w-full h-12 rounded-2xl text-sm font-bold tap-card flex items-center justify-center gap-2"
              style={{ background: '#FFF', border: '2px solid #E0DBD3', color: '#3D3D3D' }}>
              <span>📷</span>
              <span>時間割インポート</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 pt-6">
            <p className="text-base" style={{ color: '#888' }}>よていがありません</p>
            <button onClick={() => createForDate(selectedDate)}
              className="w-full h-14 rounded-2xl text-base font-bold tap-card"
              style={{ background: '#E87A2A', color: '#FFF' }}>
              + {selectedDate} によていをつくる
            </button>
            <button onClick={() => setShowImporter(true)}
              className="w-full h-14 rounded-2xl text-base font-bold tap-card flex items-center justify-center gap-2"
              style={{ background: '#FFF', border: '2px solid #E0DBD3', color: '#3D3D3D' }}>
              <span>📷</span>
              <span>時間割インポート</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── ImportConfirmModal ───────────────────────────────────────────────────────


function ImportConfirmModal({
  job,
  onClose,
  onSaved,
}: {
  job: ImportJob
  onClose: () => void
  onSaved: () => void
}) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [userCards, setUserCards] = useState<UserCard[]>([])

  useEffect(() => {
    userCardRepo.getAll().then(setUserCards)
  }, [])

  const matchMap = new Map(userCards.map((c) => [c.label.trim(), c]))

  async function handleSave() {
    setSaving(true)
    const schedules = job.schedules ?? []
    const now = Date.now()
    let firstId: string | null = null

    // マイカードをラベルで引けるようにする（課題2: ラベル照合）
    const userCards = await userCardRepo.getAll()
    const userCardByLabel = new Map(userCards.map((c) => [c.label.trim(), c]))

    function applyUserCards(places: ReturnType<typeof buildPlaces>) {
      for (const place of places) {
        for (const block of place.blocks) {
          const matched = userCardByLabel.get(block.label.trim())
          if (matched) block.customImageKey = matched.imageKey
        }
      }
      return places
    }

    for (const ps of schedules) {
      const existing = await scheduleRepo.getByDate(ps.date)

      if (existing) {
        // 課題3: 既存スケジュールへの学校Place追記
        // すでに「がっこう」Placeがあればこの日はスキップ
        if (existing.places.some((p) => p.label === 'がっこう')) continue
        // なければ学校Placeだけ追記
        const allPlaces = applyUserCards(buildPlaces(ps, existing.id))
        const gakkouPlaces = allPlaces.filter((p) => p.label === 'がっこう')
        if (gakkouPlaces.length === 0) continue
        const offset = existing.places.length
        const newPlaces = gakkouPlaces.map((p, i) => ({ ...p, order: offset + i }))
        await scheduleRepo.save({
          ...existing,
          places: [...existing.places, ...newPlaces],
          updatedAt: now,
        })
        if (!firstId) firstId = existing.id
        continue
      }

      const scheduleId = generateId()
      if (!firstId) firstId = scheduleId
      const places = applyUserCards(buildPlaces(ps, scheduleId))
      await scheduleRepo.save({
        id: scheduleId,
        title: ps.title,
        date: ps.date,
        isTemplate: false,
        places,
        createdAt: now,
        updatedAt: now,
        metadata: {},
      })
    }
    await importJobRepo.delete(job.id)
    onSaved()
    if (firstId) navigate(`/admin/schedule/${firstId}`)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#F5F0E8' }}>
      <div className="flex items-center gap-3 px-4 py-4 flex-shrink-0" style={{ borderBottom: '1px solid #E8E4DC' }}>
        <button
          onClick={onClose}
          className="tap-card px-3 py-2 rounded-xl text-sm font-semibold"
          style={{ color: '#888', background: '#F0EDE6' }}
        >
          ← もどる
        </button>
        <h2 className="font-bold text-base" style={{ color: '#3D3D3D' }}>よみとった内容</h2>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        <p className="text-sm font-semibold" style={{ color: '#888' }}>{(job.schedules ?? []).length}日分</p>
        {(job.schedules ?? []).map((s, si) => {
          const previewPlaces = buildPlaces(s, 'preview')
          return (
            <div key={si} className="p-4 rounded-2xl" style={{ background: '#FFF', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <p className="font-bold mb-1" style={{ color: '#3D3D3D' }}>{s.title}</p>
              <p className="text-xs mb-2" style={{ color: '#AAA' }}>{s.date}</p>
              {previewPlaces.map((p, pi) => (
                <div key={pi} className="mb-1">
                  <p className="text-sm font-semibold" style={{ color: '#555' }}>{p.label}</p>
                  <div className="pl-2">
                    {p.blocks.map((b, bi) => {
                        const matched = matchMap.get(b.label.trim())
                        return (
                          <p key={bi} className="text-xs flex items-center gap-1" style={{ color: '#888' }}>
                            ・{b.label}
                            {matched && <span className="font-semibold" style={{ color: '#4A9A4A' }}>✓マイカード</span>}
                          </p>
                        )
                      })}
                  </div>
                </div>
              ))}
            </div>
          )
        })}
      </div>
      <div className="px-4 py-4 flex flex-col gap-3 flex-shrink-0" style={{ borderTop: '1px solid #E8E4DC' }}>
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full h-14 rounded-2xl text-base font-bold tap-card"
          style={{ background: saving ? '#CCC' : '#E87A2A', color: '#FFF' }}
        >
          {saving ? '保存中...' : `${(job.schedules ?? []).length}日分をいっきに登録する`}
        </button>
        <button
          onClick={onClose}
          className="w-full h-12 rounded-2xl text-sm font-semibold tap-card"
          style={{ background: '#F0EDE6', color: '#3D3D3D' }}
        >
          キャンセル
        </button>
      </div>
    </div>
  )
}
