import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSettingsStore } from '@/store/settingsStore'
import { imageRepo, subLocationPresetRepo, scheduleRepo } from '@/db'
import type { SubLocationPreset, Schedule } from '@/types/schedule'
import { generateId } from '@/utils/id'
import CardImage from '@/components/media/CardImage'
import CardLibraryPicker from '@/components/ui/CardLibraryPicker'
import PhotoUploader from '@/components/media/PhotoUploader'
import { today } from '@/utils/date'
import type { CardLibraryItem } from '@/types/schedule'
import type { UserCard } from '@/types/userCard'

export default function Settings() {
  const navigate = useNavigate()
  const { adminPin, setAdminPin, timerEnabled, setTimerEnabled } = useSettingsStore()
  const [newPin, setNewPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pinMsg, setPinMsg] = useState('')
  const [usage, setUsage] = useState<{ usage?: number; quota?: number } | null>(null)
  const [presets, setPresets] = useState<SubLocationPreset[]>([])
  const [presetPickerTarget, setPresetPickerTarget] = useState<
    { presetId: string; hintIndex: number | 'place' } | null
  >(null)
  const [presetMsg, setPresetMsg] = useState('')
  const [templates, setTemplates] = useState<Schedule[]>([])

  useEffect(() => {
    subLocationPresetRepo.getAll().then(setPresets)
    scheduleRepo.getTemplates().then(setTemplates)
  }, [])

  async function createTemplate() {
    const id = generateId()
    const s: Schedule = {
      id,
      title: 'あたらしいテンプレート',
      date: today(),
      isTemplate: true,
      places: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      metadata: {},
    }
    await scheduleRepo.save(s)
    navigate(`/admin/schedule/${id}`)
  }

  async function deleteTemplate(id: string) {
    if (!window.confirm(`このテンプレートをけしますか？`)) return
    await scheduleRepo.delete(id)
    setTemplates((prev) => prev.filter((t) => t.id !== id))
  }

  async function checkStorage() {
    const est = await imageRepo.estimateUsage()
    setUsage(est)
  }

  function changePin() {
    if (newPin.length < 4) { setPinMsg('4けたにゅうりょくしてください'); return }
    if (newPin !== confirm) { setPinMsg('PINがあいません'); return }
    setAdminPin(newPin)
    setNewPin('')
    setConfirm('')
    setPinMsg('PINをかえました')
    setTimeout(() => setPinMsg(''), 2000)
  }

  async function addPreset() {
    const preset: SubLocationPreset = {
      id: generateId(),
      label: 'あたらしいばしょ',
      cardImageId: null,
      customImageKey: null,
      hints: [],
      createdAt: Date.now(),
    }
    await subLocationPresetRepo.save(preset)
    setPresets((prev) => [...prev, preset])
  }

  async function updatePreset(id: string, fn: (p: SubLocationPreset) => SubLocationPreset) {
    const updated = presets.map((p) => p.id === id ? fn(p) : p)
    const target = updated.find((p) => p.id === id)
    setPresets(updated)
    if (target) {
      await subLocationPresetRepo.save(target)
      setPresetMsg('保存しました ✓')
      setTimeout(() => setPresetMsg(''), 1500)
    }
  }

  async function deletePreset(id: string) {
    await subLocationPresetRepo.delete(id)
    setPresets((prev) => prev.filter((p) => p.id !== id))
  }

  function addHint(presetId: string) {
    updatePreset(presetId, (p) => ({
      ...p,
      hints: [...p.hints, { cardImageId: null, customImageKey: null, label: 'ヒント' }],
    }))
  }

  function deleteHint(presetId: string, index: number) {
    updatePreset(presetId, (p) => ({
      ...p,
      hints: p.hints.filter((_, i) => i !== index),
    }))
  }

  function handlePresetCardPick(card: CardLibraryItem) {
    if (!presetPickerTarget) return
    const { presetId, hintIndex } = presetPickerTarget
    if (hintIndex === 'place') {
      updatePreset(presetId, (p) => ({
        ...p,
        cardImageId: card.id,
        customImageKey: null,
        label: p.label === 'あたらしいばしょ' ? card.label : p.label,
      }))
    } else {
      updatePreset(presetId, (p) => ({
        ...p,
        hints: p.hints.map((h, i) => i === hintIndex
          ? { ...h, cardImageId: card.id, customImageKey: null, label: h.label === 'ヒント' ? card.label : h.label }
          : h
        ),
      }))
    }
    setPresetPickerTarget(null)
  }

  function handlePresetUserCardPick(card: UserCard) {
    if (!presetPickerTarget) return
    const { presetId, hintIndex } = presetPickerTarget
    if (hintIndex === 'place') {
      updatePreset(presetId, (p) => ({
        ...p,
        cardImageId: null,
        customImageKey: card.imageKey,
        label: p.label === 'あたらしいばしょ' ? card.label : p.label,
      }))
    } else {
      updatePreset(presetId, (p) => ({
        ...p,
        hints: p.hints.map((h, i) => i === hintIndex
          ? { ...h, cardImageId: null, customImageKey: card.imageKey }
          : h
        ),
      }))
    }
    setPresetPickerTarget(null)
  }

  const usageMB = usage?.usage ? (usage.usage / 1024 / 1024).toFixed(1) : '–'
  const quotaMB = usage?.quota ? (usage.quota / 1024 / 1024).toFixed(0) : '–'

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
      <Section title="中間の場所プリセット">
        <div className="space-y-4">
          {presets.map((preset) => (
            <div key={preset.id} className="rounded-xl p-3 space-y-3"
              style={{ background: '#F8F7F4', border: '1px solid #E8E4DC' }}>
              {/* Place row */}
              <div className="flex items-center gap-3">
                <button onClick={() => setPresetPickerTarget({ presetId: preset.id, hintIndex: 'place' })}
                  className="tap-card flex-shrink-0">
                  <CardImage cardImageId={preset.cardImageId} customImageKey={preset.customImageKey}
                    label={preset.label} size="sm" />
                </button>
                <input value={preset.label}
                  onChange={(e) => updatePreset(preset.id, (p) => ({ ...p, label: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-lg text-sm font-bold"
                  style={inputStyle} />
                <PhotoUploader onUploaded={(key) => updatePreset(preset.id, (p) => ({ ...p, customImageKey: key, cardImageId: null }))} capture>
                  <button className="px-2 py-1 rounded-lg text-xs tap-card"
                    style={{ background: '#EEE', color: '#555' }}>📷</button>
                </PhotoUploader>
                <PhotoUploader onUploaded={(key) => updatePreset(preset.id, (p) => ({ ...p, customImageKey: key, cardImageId: null }))}>
                  <button className="px-2 py-1 rounded-lg text-xs tap-card"
                    style={{ background: '#EEE', color: '#555' }}>🖼</button>
                </PhotoUploader>
                <button onClick={() => deletePreset(preset.id)}
                  className="px-2 py-1 rounded-lg text-xs tap-card"
                  style={{ background: '#FFE5E5', color: '#CC4444' }}>✕</button>
              </div>
              {/* Hints row */}
              <div className="flex flex-wrap gap-2 pl-1">
                {preset.hints.map((hint, i) => (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <button onClick={() => setPresetPickerTarget({ presetId: preset.id, hintIndex: i })}
                      className="tap-card">
                      <CardImage cardImageId={hint.cardImageId} customImageKey={hint.customImageKey}
                        label={hint.label} size="sm" />
                    </button>
                    <input value={hint.label}
                      onChange={(e) => updatePreset(preset.id, (p) => ({
                        ...p,
                        hints: p.hints.map((h, j) => j === i ? { ...h, label: e.target.value } : h),
                      }))}
                      className="w-16 px-1 py-0.5 rounded text-xs text-center"
                      style={inputStyle} />
                    <button onClick={() => deleteHint(preset.id, i)}
                      className="text-xs tap-card" style={{ color: '#CC4444' }}>✕</button>
                  </div>
                ))}
                <button onClick={() => addHint(preset.id)}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center tap-card text-2xl"
                  style={{ background: '#F0EDE6', color: '#888', border: '1.5px dashed #CCC' }}>+</button>
              </div>
            </div>
          ))}
          <button onClick={addPreset}
            className="w-full py-3 rounded-xl text-sm font-bold tap-card"
            style={{ background: '#F0EDE6', color: '#3D3D3D', border: '2px dashed #DDD' }}>
            + ばしょをついかする
          </button>
          {presetMsg && (
            <p className="text-center text-sm font-semibold" style={{ color: '#5CB85C' }}>{presetMsg}</p>
          )}
        </div>
      </Section>

      {presetPickerTarget && (
        <CardLibraryPicker
          onSelect={handlePresetCardPick}
          onSelectUserCard={handlePresetUserCardPick}
          onClose={() => setPresetPickerTarget(null)}
        />
      )}

      <Section title="テンプレート">
        <div className="space-y-3">
          {templates.map((t) => (
            <div key={t.id} className="flex items-center gap-3 p-3 rounded-xl"
              style={{ background: '#F8F7F4', border: '1px solid #E8E4DC' }}>
              <div className="flex-1 min-w-0" onClick={() => navigate(`/admin/schedule/${t.id}`)}>
                <p className="font-bold truncate" style={{ color: '#3D3D3D' }}>{t.title}</p>
                <p className="text-xs" style={{ color: '#888' }}>{t.places.length}かしょ</p>
              </div>
              <button onClick={() => navigate(`/admin/schedule/${t.id}`)}
                className="px-3 py-2 rounded-xl text-sm font-semibold tap-card"
                style={{ background: '#F0EDE6', color: '#3D3D3D' }}>
                へんしゅう
              </button>
              <button onClick={() => deleteTemplate(t.id)}
                className="px-3 py-2 rounded-xl text-sm font-semibold tap-card"
                style={{ background: '#FFE5E5', color: '#CC4444' }}>
                けす
              </button>
            </div>
          ))}
          <button onClick={createTemplate}
            className="w-full py-3 rounded-xl text-sm font-bold tap-card"
            style={{ background: '#F0EDE6', color: '#3D3D3D', border: '2px dashed #DDD' }}>
            + テンプレートをつくる
          </button>
        </div>
      </Section>

      <Section title="PIN設定">
        <div className="space-y-3">
          <input value={newPin} onChange={(e) => setNewPin(e.target.value)} type="password" inputMode="numeric"
            placeholder="あたらしいPIN（4けた）" maxLength={4}
            className="w-full px-4 py-3 rounded-xl" style={inputStyle} />
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} type="password" inputMode="numeric"
            placeholder="もういちどにゅうりょく" maxLength={4}
            className="w-full px-4 py-3 rounded-xl" style={inputStyle} />
          <button onClick={changePin}
            className="w-full h-12 rounded-xl font-bold tap-card"
            style={{ background: '#3D3D3D', color: '#FFF' }}>
            PINをかえる
          </button>
          {pinMsg && <p className="text-center text-sm" style={{ color: '#E87A2A' }}>{pinMsg}</p>}
          <p className="text-sm" style={{ color: '#888' }}>げんざいのPIN: {adminPin ? '●●●●' : '未設定'}</p>
        </div>
      </Section>

      <Section title="タイマー">
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input type="checkbox" checked={timerEnabled} onChange={(e) => setTimerEnabled(e.target.checked)} className="sr-only" />
            <div className="w-12 h-6 rounded-full transition-colors"
              style={{ background: timerEnabled ? '#E87A2A' : '#DDD' }}>
              <div className="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform"
                style={{ left: timerEnabled ? 28 : 4 }} />
            </div>
          </div>
          <span style={{ color: '#3D3D3D' }}>カウントダウンタイマーを表示する</span>
        </label>
      </Section>

      <Section title="ストレージ">
        <div className="space-y-3">
          <button onClick={checkStorage}
            className="w-full h-12 rounded-xl font-bold tap-card"
            style={{ background: '#F0EDE6', color: '#3D3D3D' }}>
            つかっているようりょうをしらべる
          </button>
          {usage && (
            <p style={{ color: '#3D3D3D' }}>
              {usageMB} MB つかっています（さいだい {quotaMB} MB）
            </p>
          )}
        </div>
      </Section>
      </div>
    </div>
  )
}

const inputStyle = {
  background: '#FFF', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none'
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl p-5" style={{ background: '#FFF', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
      <h2 className="text-base font-bold mb-4" style={{ color: '#3D3D3D' }}>{title}</h2>
      {children}
    </div>
  )
}
