import { useState } from 'react'
import type { Schedule, TemplateBinding } from '@/types/schedule'
import { scheduleRepo } from '@/db'
import { getApplicableDates } from '@/utils/weekDates'

const DAYS = ['日', '月', '火', '水', '木', '金', '土']

interface Props {
  schedule: Schedule
  templates: Schedule[]
  onApplied: () => void
  onClose: () => void
}

type Step = 'select' | 'configure' | 'confirm'

export default function TemplateBindingModal({ schedule, templates, onApplied, onClose }: Props) {
  const [step, setStep] = useState<Step>('select')
  const [selectedTemplate, setSelectedTemplate] = useState<Schedule | null>(null)
  const [recurrenceType, setRecurrenceType] = useState<TemplateBinding['recurrence']['type']>('weekly')
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [applying, setApplying] = useState(false)

  function selectTemplate(t: Schedule) {
    setSelectedTemplate(t)
    setStep('configure')
  }

  function toggleDay(day: number) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    )
  }

  function buildRecurrence(): TemplateBinding['recurrence'] {
    if (recurrenceType === 'dateRange') {
      return {
        type: 'dateRange',
        startDate,
        endDate,
        ...(daysOfWeek.length > 0 && daysOfWeek.length < 7 ? { daysOfWeek } : {}),
      }
    }
    return { type: 'weekly', daysOfWeek }
  }

  function validateConfigure(): string | null {
    if (recurrenceType === 'weekly' && daysOfWeek.length === 0) {
      return '曜日を1つ以上えらんでください'
    }
    if (recurrenceType === 'dateRange') {
      if (!startDate) return '開始日をえらんでください'
      if (!endDate) return '終了日をえらんでください'
      if (startDate > endDate) return '開始日は終了日より前にしてください'
      if (daysOfWeek.length === 0) return '曜日を1つ以上えらんでください'
    }
    return null
  }

  const [validationError, setValidationError] = useState<string | null>(null)

  function handleConfigure() {
    const err = validateConfigure()
    if (err) { setValidationError(err); return }
    setValidationError(null)
    setStep('confirm')
  }

  async function applyNow() {
    if (!selectedTemplate) return
    setApplying(true)
    try {
      await scheduleRepo.applyTemplate(schedule.id, selectedTemplate.id, buildRecurrence())
      onApplied()
    } finally {
      setApplying(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-3xl overflow-hidden" style={{ background: '#F5F0E8', maxHeight: '80vh' }}>
        <div className="p-5 flex flex-col" style={{ maxHeight: '80vh' }}>

          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold" style={{ color: '#3D3D3D' }}>
              {step === 'select' && 'テンプレートをえらぶ'}
              {step === 'configure' && 'くりかえしを設定する'}
              {step === 'confirm' && '上書きの確認'}
            </h2>
            <button onClick={onClose} className="tap-card px-3 py-1 rounded-xl text-sm"
              style={{ background: '#EEE', color: '#555' }}>とじる</button>
          </div>

          {/* Step: select */}
          {step === 'select' && (
            <div className="overflow-y-auto space-y-3">
              {templates.length === 0 ? (
                <p className="text-center py-8 text-sm" style={{ color: '#888' }}>
                  テンプレートがありません。<br />設定からテンプレートをつくってください。
                </p>
              ) : (
                templates.map((t) => (
                  <button key={t.id}
                    onClick={() => selectTemplate(t)}
                    className="w-full flex items-center gap-3 p-4 rounded-2xl tap-card text-left"
                    style={{ background: '#FFF', border: '2px solid #E0DBD3' }}>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate" style={{ color: '#3D3D3D' }}>{t.title}</p>
                      <p className="text-sm" style={{ color: '#888' }}>{t.places.length}かしょ</p>
                    </div>
                    <span style={{ color: '#4A9EDB' }}>›</span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Step: configure */}
          {step === 'configure' && selectedTemplate && (
            <div className="space-y-5 overflow-y-auto">
              <div className="p-3 rounded-xl" style={{ background: '#FFF', border: '1px solid #E0DBD3' }}>
                <p className="text-sm font-semibold mb-1" style={{ color: '#888' }}>テンプレート</p>
                <p className="font-bold" style={{ color: '#3D3D3D' }}>{selectedTemplate.title}</p>
              </div>

              <div>
                <p className="text-sm font-bold mb-3" style={{ color: '#3D3D3D' }}>くりかえしのしゅるい</p>
                <div className="space-y-2">
                  {([
                    ['weekly',    '曜日指定（全期間）',  '毎週○曜日に適用'],
                    ['dateRange', '期間＋曜日指定',      '〇月〇日〜△月△日の○曜日に適用'],
                  ] as const).map(([type, label, desc]) => (
                    <label key={type} className="flex items-start gap-3 p-3 rounded-xl cursor-pointer tap-card"
                      style={{ background: recurrenceType === type ? '#E8F4FF' : '#FFF', border: `2px solid ${recurrenceType === type ? '#4A9EDB' : '#E0DBD3'}` }}>
                      <input type="radio" name="recurrence" value={type} className="mt-1"
                        checked={recurrenceType === type}
                        onChange={() => setRecurrenceType(type)} />
                      <div>
                        <p className="font-semibold text-sm" style={{ color: '#3D3D3D' }}>{label}</p>
                        <p className="text-xs mt-0.5" style={{ color: '#888' }}>{desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* 曜日選択（weekly / dateRange で表示） */}
              {(recurrenceType === 'weekly' || recurrenceType === 'dateRange') && (
                <div>
                  <p className="text-sm font-bold mb-3" style={{ color: '#3D3D3D' }}>
                    曜日を選ぶ（青＝選択中）
                    {recurrenceType === 'dateRange' && (
                      <span className="text-xs font-normal ml-2" style={{ color: '#888' }}>
                        ※ 全曜日選ぶと期間内すべての日に適用
                      </span>
                    )}
                  </p>
                  <div className="flex gap-1.5">
                    {DAYS.map((label, i) => {
                      const selected = daysOfWeek.includes(i)
                      return (
                        <button key={i} onClick={() => toggleDay(i)}
                          className="flex-1 flex flex-col items-center py-2 rounded-xl tap-card"
                          style={{
                            background: selected ? '#4A9EDB' : '#F5F0E8',
                            color: selected ? '#FFF' : '#3D3D3D',
                            border: selected ? '2px solid #4A9EDB' : '2px solid #D0C8C0',
                            fontWeight: selected ? 700 : 400,
                          }}>
                          <span className="text-sm">{label}</span>
                          <span className="text-xs mt-0.5">{selected ? '✓' : '　'}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* 期間指定（dateRange のみ） */}
              {recurrenceType === 'dateRange' && (
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <p className="text-sm font-bold mb-1" style={{ color: '#3D3D3D' }}>開始日</p>
                      <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl"
                        style={{ background: '#FFF', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold mb-1" style={{ color: '#3D3D3D' }}>終了日</p>
                      <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl"
                        style={{ background: '#FFF', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
                    </div>
                  </div>
                </div>
              )}

              {validationError && (
                <p className="text-sm text-center font-semibold" style={{ color: '#CC4444' }}>
                  {validationError}
                </p>
              )}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setStep('select')}
                  className="flex-1 h-12 rounded-2xl font-bold tap-card"
                  style={{ background: '#EEE', color: '#555' }}>もどる</button>
                <button onClick={handleConfigure}
                  className="flex-1 h-12 rounded-2xl font-bold tap-card"
                  style={{ background: '#4A9EDB', color: '#FFF' }}>
                  てきようする
                </button>
              </div>
            </div>
          )}

          {/* Step: confirm */}
          {step === 'confirm' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl" style={{ background: '#E8F4FF', border: '2px solid #4A9EDB' }}>
                <p className="font-bold mb-2" style={{ color: '#4A9EDB' }}>作成内容の確認</p>
                <p className="text-sm" style={{ color: '#3D3D3D' }}>
                  <span className="font-bold">{selectedTemplate?.title}</span> を
                  <span className="font-bold"> {getApplicableDates(buildRecurrence()).length}日分</span>
                  のよていに適用します。
                </p>
                <p className="text-xs mt-2" style={{ color: '#888' }}>
                  ※ {schedule.date} のよていは上書きされます<br />
                  ※ すでによていがある日はスキップします
                </p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep('configure')}
                  className="flex-1 h-12 rounded-2xl font-bold tap-card"
                  style={{ background: '#EEE', color: '#555' }}>もどる</button>
                <button onClick={() => applyNow()} disabled={applying}
                  className="flex-1 h-12 rounded-2xl font-bold tap-card"
                  style={{ background: applying ? '#DDD' : '#4A9EDB', color: '#FFF' }}>
                  {applying ? 'さくせい中...' : 'よていをつくる'}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
