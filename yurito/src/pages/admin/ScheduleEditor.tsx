import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { scheduleRepo, subLocationPresetRepo } from '@/db'
import type { Schedule, Place, Block, SubLocation, PlaceColor, SubLocationPreset } from '@/types/schedule'
import { generateId } from '@/utils/id'
import CardImage from '@/components/media/CardImage'
import CardLibraryPicker from '@/components/ui/CardLibraryPicker'
import PhotoUploader from '@/components/media/PhotoUploader'
import TemplateBindingModal from '@/components/ui/TemplateBindingModal'
import StoryBuilderModal from '@/components/ui/StoryBuilderModal'
import type { CardLibraryItem } from '@/types/schedule'
import type { UserCard } from '@/types/userCard'

const COLORS: PlaceColor[] = ['blue', 'green', 'orange', 'purple', 'teal']
const COLOR_HEX: Record<PlaceColor, string> = {
  blue: '#4A9EDB', green: '#5CB85C', orange: '#E87A2A', purple: '#9B59B6', teal: '#1ABC9C'
}

type PickerTarget =
  | { type: 'place'; placeId: string }
  | { type: 'sublocation'; placeId: string; subLocationId: string }
  | { type: 'block'; placeId: string; blockId: string }
  | { type: 'sl-hint'; placeId: string; subLocationId: string; hintIndex: number }
  | null

export default function ScheduleEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null)
  const [saving, setSaving] = useState(false)
  const [presets, setPresets] = useState<SubLocationPreset[]>([])
  const [subLocationPickerPlaceId, setSubLocationPickerPlaceId] = useState<string | null>(null)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [templates, setTemplates] = useState<import('@/types/schedule').Schedule[]>([])
  const [storyTarget, setStoryTarget] = useState<{ blockId: string; placeId: string; blockLabel: string } | null>(null)

  useEffect(() => {
    if (id) scheduleRepo.getById(id).then((s) => s && setSchedule(s))
  }, [id])

  useEffect(() => {
    subLocationPresetRepo.getAll().then(setPresets)
    scheduleRepo.getTemplates().then(setTemplates)
  }, [])

  if (!schedule) return <div className="p-8 text-center" style={{ color: '#888' }}>よみこみちゅう...</div>

  function update(fn: (s: Schedule) => Schedule) {
    setSchedule((prev) => prev ? fn(prev) : prev)
  }

  function addPlace() {
    const place: Place = {
      id: generateId(), scheduleId: schedule!.id, order: schedule!.places.length,
      label: 'あたらしいばしょ', cardImageId: null, customImageKey: null,
      estimatedStart: null, estimatedEnd: null, subLocations: [], blocks: [],
      color: COLORS[schedule!.places.length % COLORS.length],
    }
    update((s) => ({ ...s, places: [...s.places, place] }))
  }

  function updatePlace(placeId: string, fn: (p: Place) => Place) {
    update((s) => ({ ...s, places: s.places.map((p) => p.id === placeId ? fn(p) : p) }))
  }

  function deletePlace(placeId: string) {
    if (!confirm('このばしょをけしますか？')) return
    update((s) => ({ ...s, places: s.places.filter((p) => p.id !== placeId) }))
  }

  function movePlaceUp(placeId: string) {
    update((s) => {
      const sorted = [...s.places].sort((a, b) => a.order - b.order)
      const idx = sorted.findIndex(p => p.id === placeId)
      if (idx <= 0) return s
      ;[sorted[idx - 1], sorted[idx]] = [sorted[idx], sorted[idx - 1]]
      return { ...s, places: sorted.map((p, i) => ({ ...p, order: i })) }
    })
  }

  function movePlaceDown(placeId: string) {
    update((s) => {
      const sorted = [...s.places].sort((a, b) => a.order - b.order)
      const idx = sorted.findIndex(p => p.id === placeId)
      if (idx === -1 || idx >= sorted.length - 1) return s
      ;[sorted[idx], sorted[idx + 1]] = [sorted[idx + 1], sorted[idx]]
      return { ...s, places: sorted.map((p, i) => ({ ...p, order: i })) }
    })
  }

  function addSubLocation(placeId: string, preset?: SubLocationPreset) {
    updatePlace(placeId, (p) => {
      const sl: SubLocation = preset
        ? {
            id: generateId(), placeId, order: (p.subLocations ?? []).length,
            label: preset.label, cardImageId: preset.cardImageId,
            customImageKey: preset.customImageKey, hints: preset.hints,
          }
        : {
            id: generateId(), placeId, order: (p.subLocations ?? []).length,
            label: 'あたらしいばしょ', cardImageId: null, customImageKey: null, hints: [],
          }
      return { ...p, subLocations: [...(p.subLocations ?? []), sl] }
    })
  }

  function updateSubLocation(placeId: string, subLocationId: string, fn: (sl: SubLocation) => SubLocation) {
    updatePlace(placeId, (p) => ({
      ...p,
      subLocations: (p.subLocations ?? []).map((sl) => sl.id === subLocationId ? fn(sl) : sl),
    }))
  }

  function deleteSubLocation(placeId: string, subLocationId: string) {
    updatePlace(placeId, (p) => ({
      ...p,
      subLocations: (p.subLocations ?? []).filter((sl) => sl.id !== subLocationId),
      blocks: p.blocks.map((b) => b.subLocationId === subLocationId ? { ...b, subLocationId: null } : b),
    }))
  }

  function addHintToSubLocation(placeId: string, subLocationId: string) {
    updateSubLocation(placeId, subLocationId, (sl) => ({
      ...sl,
      hints: [...(sl.hints ?? []), { cardImageId: null, customImageKey: null, label: 'ヒント' }],
    }))
  }

  function deleteHintFromSubLocation(placeId: string, subLocationId: string, hintIndex: number) {
    updateSubLocation(placeId, subLocationId, (sl) => ({
      ...sl,
      hints: (sl.hints ?? []).filter((_, i) => i !== hintIndex),
    }))
  }

  function addBlock(placeId: string, subLocationId: string | null) {
    updatePlace(placeId, (p) => {
      const block: Block = {
        id: generateId(), placeId, order: p.blocks.length, label: 'あたらしいかつどう',
        cardImageId: null, customImageKey: null, durationMinutes: null, note: '',
        subLocationId, steps: [],
      }
      return { ...p, blocks: [...p.blocks, block] }
    })
  }

  function updateBlock(placeId: string, blockId: string, fn: (b: Block) => Block) {
    updatePlace(placeId, (p) => ({ ...p, blocks: p.blocks.map((b) => b.id === blockId ? fn(b) : b) }))
  }

  function deleteBlock(placeId: string, blockId: string) {
    updatePlace(placeId, (p) => ({ ...p, blocks: p.blocks.filter((b) => b.id !== blockId) }))
  }

  function moveBlockUp(placeId: string, blockId: string, groupKey: string | null) {
    updatePlace(placeId, (p) => {
      const inGroup = (b: Block) =>
        groupKey !== null
          ? b.subLocationId === groupKey
          : !b.subLocationId || !(p.subLocations ?? []).some(sl => sl.id === b.subLocationId)
      const group = p.blocks.filter(inGroup).sort((a, b) => a.order - b.order)
      const rest = p.blocks.filter(b => !inGroup(b))
      const idx = group.findIndex(b => b.id === blockId)
      if (idx <= 0) return p
      ;[group[idx - 1], group[idx]] = [group[idx], group[idx - 1]]
      return { ...p, blocks: [...rest, ...group.map((b, i) => ({ ...b, order: i }))] }
    })
  }

  function moveBlockDown(placeId: string, blockId: string, groupKey: string | null) {
    updatePlace(placeId, (p) => {
      const inGroup = (b: Block) =>
        groupKey !== null
          ? b.subLocationId === groupKey
          : !b.subLocationId || !(p.subLocations ?? []).some(sl => sl.id === b.subLocationId)
      const group = p.blocks.filter(inGroup).sort((a, b) => a.order - b.order)
      const rest = p.blocks.filter(b => !inGroup(b))
      const idx = group.findIndex(b => b.id === blockId)
      if (idx === -1 || idx >= group.length - 1) return p
      ;[group[idx], group[idx + 1]] = [group[idx + 1], group[idx]]
      return { ...p, blocks: [...rest, ...group.map((b, i) => ({ ...b, order: i }))] }
    })
  }

  function handleCardPick(card: CardLibraryItem) {
    if (!pickerTarget) return
    if (pickerTarget.type === 'place') {
      updatePlace(pickerTarget.placeId, (p) => ({
        ...p, cardImageId: card.id, customImageKey: null,
        label: p.label === 'あたらしいばしょ' ? card.label : p.label,
      }))
    } else if (pickerTarget.type === 'sublocation') {
      updateSubLocation(pickerTarget.placeId, pickerTarget.subLocationId, (sl) => ({
        ...sl, cardImageId: card.id, customImageKey: null,
        label: sl.label === 'あたらしいばしょ' ? card.label : sl.label,
      }))
    } else if (pickerTarget.type === 'sl-hint') {
      updateSubLocation(pickerTarget.placeId, pickerTarget.subLocationId, (sl) => ({
        ...sl,
        hints: (sl.hints ?? []).map((h, i) =>
          i === pickerTarget.hintIndex ? { ...h, cardImageId: card.id, customImageKey: null } : h
        ),
      }))
    } else {
      updateBlock(pickerTarget.placeId, pickerTarget.blockId, (b) => ({
        ...b, cardImageId: card.id, customImageKey: null,
        label: b.label === 'あたらしいかつどう' ? card.label : b.label,
      }))
    }
    setPickerTarget(null)
  }

  function handleUserCardPick(card: UserCard) {
    if (!pickerTarget) return
    if (pickerTarget.type === 'place') {
      updatePlace(pickerTarget.placeId, (p) => ({
        ...p, cardImageId: null, customImageKey: card.imageKey,
        label: p.label === 'あたらしいばしょ' ? card.label : p.label,
      }))
    } else if (pickerTarget.type === 'sublocation') {
      updateSubLocation(pickerTarget.placeId, pickerTarget.subLocationId, (sl) => ({
        ...sl, cardImageId: null, customImageKey: card.imageKey,
        label: sl.label === 'あたらしいばしょ' ? card.label : sl.label,
      }))
    } else if (pickerTarget.type === 'sl-hint') {
      updateSubLocation(pickerTarget.placeId, pickerTarget.subLocationId, (sl) => ({
        ...sl,
        hints: (sl.hints ?? []).map((h, i) =>
          i === pickerTarget.hintIndex ? { ...h, cardImageId: null, customImageKey: card.imageKey } : h
        ),
      }))
    } else {
      updateBlock(pickerTarget.placeId, pickerTarget.blockId, (b) => ({
        ...b, cardImageId: null, customImageKey: card.imageKey,
        label: b.label === 'あたらしいかつどう' ? card.label : b.label,
      }))
    }
    setPickerTarget(null)
  }

  async function save() {
    setSaving(true)
    await scheduleRepo.save({ ...schedule!, updatedAt: Date.now() })
    setSaving(false)
    navigate('/admin')
  }

  const sortedPlaces = [...schedule.places].sort((a, b) => a.order - b.order)

  return (
    <div className="pb-32">
      {/* Title */}
      <div className="px-4 py-4 sticky top-0 z-10" style={{ background: '#F5F0E8' }}>
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-1 mb-3 tap-card"
          style={{ color: '#888', fontSize: 14 }}>
          ← もどる
        </button>
        <input value={schedule.title}
          onChange={(e) => update((s) => ({ ...s, title: e.target.value }))}
          className="w-full px-4 py-3 rounded-xl text-xl font-bold"
          style={{ background: '#FFF', border: '2px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
        <div className="flex gap-3 mt-3">
          <input type="date" value={schedule.date}
            onChange={(e) => update((s) => ({ ...s, date: e.target.value }))}
            className="flex-1 px-3 py-2 rounded-xl text-base"
            style={{ background: '#FFF', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer"
            style={{ background: '#FFF', border: '1px solid #E0DBD3' }}>
            <input type="checkbox" checked={schedule.isTemplate}
              onChange={(e) => update((s) => ({ ...s, isTemplate: e.target.checked }))} />
            <span className="text-sm" style={{ color: '#3D3D3D' }}>テンプレート</span>
          </label>
        </div>
        {!schedule.isTemplate && (
          <button onClick={() => setShowTemplateModal(true)}
            className="mt-2 w-full py-2 rounded-xl text-sm font-semibold tap-card"
            style={{ background: '#FFF', color: '#9B59B6', border: '2px solid #9B59B6' }}>
            テンプレートをてきようする
          </button>
        )}
      </div>

      {/* Places */}
      <div className="px-4 space-y-4">
        {sortedPlaces.map((place, placeIdx) => (
          <div key={place.id} className="rounded-2xl overflow-hidden"
            style={{ border: `3px solid ${COLOR_HEX[place.color]}`, background: '#FFF' }}>

            {/* Place header */}
            <div className="flex items-center gap-3 p-4"
              style={{ background: `${COLOR_HEX[place.color]}22` }}>
              {/* Up/Down buttons */}
              <div className="flex flex-col gap-1 flex-shrink-0">
                <button
                  onClick={() => movePlaceUp(place.id)}
                  disabled={placeIdx === 0}
                  className="flex items-center justify-center rounded-lg tap-card"
                  style={{ width: 36, height: 36, background: placeIdx === 0 ? '#F0EDE6' : '#E0DBD3', color: placeIdx === 0 ? '#CCC' : '#555', fontSize: 16 }}>
                  ▲
                </button>
                <button
                  onClick={() => movePlaceDown(place.id)}
                  disabled={placeIdx === sortedPlaces.length - 1}
                  className="flex items-center justify-center rounded-lg tap-card"
                  style={{ width: 36, height: 36, background: placeIdx === sortedPlaces.length - 1 ? '#F0EDE6' : '#E0DBD3', color: placeIdx === sortedPlaces.length - 1 ? '#CCC' : '#555', fontSize: 16 }}>
                  ▼
                </button>
              </div>
              <button onClick={() => setPickerTarget({ type: 'place', placeId: place.id })}
                className="tap-card flex-shrink-0">
                <CardImage cardImageId={place.cardImageId} customImageKey={place.customImageKey}
                  label={place.label} size="sm" />
              </button>
              <div className="flex-1 min-w-0">
                <input value={place.label}
                  onChange={(e) => updatePlace(place.id, (p) => ({ ...p, label: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl text-base font-bold"
                  style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }} />
                <div className="flex gap-2 mt-2">
                  <input type="time" value={place.estimatedStart ?? ''}
                    onChange={(e) => updatePlace(place.id, (p) => ({ ...p, estimatedStart: e.target.value || null }))}
                    onWheel={(e) => e.currentTarget.blur()}
                    className="flex-1 px-2 py-1 rounded-lg text-sm"
                    style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }}
                    placeholder="開始" />
                  <input type="time" value={place.estimatedEnd ?? ''}
                    onChange={(e) => updatePlace(place.id, (p) => ({ ...p, estimatedEnd: e.target.value || null }))}
                    onWheel={(e) => e.currentTarget.blur()}
                    className="flex-1 px-2 py-1 rounded-lg text-sm"
                    style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }}
                    placeholder="終了" />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <PhotoUploader onUploaded={(key) => updatePlace(place.id, (p) => ({ ...p, customImageKey: key, cardImageId: null }))} capture>
                  <button className="px-2 py-1 rounded-lg text-xs tap-card"
                    style={{ background: '#EEE', color: '#555' }}>📷</button>
                </PhotoUploader>
                <PhotoUploader onUploaded={(key) => updatePlace(place.id, (p) => ({ ...p, customImageKey: key, cardImageId: null }))}>
                  <button className="px-2 py-1 rounded-lg text-xs tap-card"
                    style={{ background: '#EEE', color: '#555' }}>🖼</button>
                </PhotoUploader>
                <button onClick={() => deletePlace(place.id)}
                  className="px-2 py-1 rounded-lg text-xs tap-card"
                  style={{ background: '#FFE5E5', color: '#CC4444' }}>✕</button>
              </div>
            </div>

            {/* SubLocations + Blocks */}
            <div className="p-3 space-y-3">
              {(place.subLocations ?? [])
                .slice().sort((a, b) => a.order - b.order)
                .map((sl) => {
                  const slBlocks = place.blocks
                    .filter((b) => b.subLocationId === sl.id)
                    .sort((a, b) => a.order - b.order)
                  return (
                    <div key={sl.id} className="rounded-xl overflow-hidden"
                      style={{ border: '2px solid #D0C8C0' }}>
                      <div className="flex items-center gap-2 px-3 py-2" style={{ background: '#EDE9E3' }}>
                        <button onClick={() => setPickerTarget({ type: 'sublocation', placeId: place.id, subLocationId: sl.id })}
                          className="tap-card flex-shrink-0">
                          <CardImage cardImageId={sl.cardImageId} customImageKey={sl.customImageKey}
                            label={sl.label} size="sm" />
                        </button>
                        <input value={sl.label}
                          onChange={(e) => updateSubLocation(place.id, sl.id, (s) => ({ ...s, label: e.target.value }))}
                          className="flex-1 px-2 py-1.5 rounded-lg text-sm font-bold"
                          style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }} />
                        <PhotoUploader onUploaded={(key) => updateSubLocation(place.id, sl.id, (s) => ({ ...s, customImageKey: key, cardImageId: null }))} capture>
                          <button className="px-2 py-1 rounded-lg text-xs tap-card"
                            style={{ background: '#EEE', color: '#555' }}>📷</button>
                        </PhotoUploader>
                        <PhotoUploader onUploaded={(key) => updateSubLocation(place.id, sl.id, (s) => ({ ...s, customImageKey: key, cardImageId: null }))}>
                          <button className="px-2 py-1 rounded-lg text-xs tap-card"
                            style={{ background: '#EEE', color: '#555' }}>🖼</button>
                        </PhotoUploader>
                        <button onClick={() => deleteSubLocation(place.id, sl.id)}
                          className="px-2 py-1 rounded-lg text-xs tap-card"
                          style={{ background: '#FFE5E5', color: '#CC4444' }}>✕</button>
                      </div>

                      <div className="px-3 pt-2 pb-1 flex flex-wrap gap-2">
                        {(sl.hints ?? []).map((hint, i) => (
                          <div key={i} className="flex flex-col items-center gap-1">
                            <button onClick={() => setPickerTarget({ type: 'sl-hint', placeId: place.id, subLocationId: sl.id, hintIndex: i })}
                              className="tap-card flex-shrink-0">
                              <CardImage cardImageId={hint.cardImageId} customImageKey={hint.customImageKey}
                                label={hint.label} size="sm" />
                            </button>
                            <input value={hint.label}
                              onChange={(e) => updateSubLocation(place.id, sl.id, (s) => ({
                                ...s,
                                hints: (s.hints ?? []).map((h, j) => j === i ? { ...h, label: e.target.value } : h),
                              }))}
                              className="w-16 px-1 py-0.5 rounded text-xs text-center"
                              style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }} />
                            <button onClick={() => deleteHintFromSubLocation(place.id, sl.id, i)}
                              className="text-xs tap-card" style={{ color: '#CC4444' }}>✕</button>
                          </div>
                        ))}
                        <button onClick={() => addHintToSubLocation(place.id, sl.id)}
                          className="w-14 h-14 rounded-2xl flex items-center justify-center tap-card text-2xl flex-shrink-0"
                          style={{ background: '#F0EDE6', color: '#888', border: '1.5px dashed #CCC' }}>+</button>
                      </div>

                      <div className="p-2 space-y-2">
                        {slBlocks.map((block, blockIdx) => (
                          <BlockEditorRow key={block.id} block={block}
                            subLocations={place.subLocations ?? []}
                            isFirst={blockIdx === 0}
                            isLast={blockIdx === slBlocks.length - 1}
                            onMoveUp={() => moveBlockUp(place.id, block.id, sl.id)}
                            onMoveDown={() => moveBlockDown(place.id, block.id, sl.id)}
                            onPickCard={() => setPickerTarget({ type: 'block', placeId: place.id, blockId: block.id })}
                            onUpdate={(fn) => updateBlock(place.id, block.id, fn)}
                            onDelete={() => deleteBlock(place.id, block.id)}
                            onEditStory={() => setStoryTarget({ blockId: block.id, placeId: place.id, blockLabel: block.label })} />
                        ))}
                        <button onClick={() => addBlock(place.id, sl.id)}
                          className="w-full py-2 rounded-lg text-sm font-semibold tap-card"
                          style={{ background: '#F8F7F4', color: '#3D3D3D', border: '1.5px dashed #CCC' }}>
                          + かつどうをついかする
                        </button>
                      </div>
                    </div>
                  )
                })}

              {/* Unassigned blocks */}
              {(() => {
                const unassigned = place.blocks
                  .filter((b) => {
                    const subLocs = place.subLocations ?? []
                    return !b.subLocationId || !subLocs.some((sl) => sl.id === b.subLocationId)
                  })
                  .sort((a, b) => a.order - b.order)
                return unassigned.map((block, blockIdx) => (
                  <BlockEditorRow key={block.id} block={block}
                    subLocations={place.subLocations ?? []}
                    isFirst={blockIdx === 0}
                    isLast={blockIdx === unassigned.length - 1}
                    onMoveUp={() => moveBlockUp(place.id, block.id, null)}
                    onMoveDown={() => moveBlockDown(place.id, block.id, null)}
                    onPickCard={() => setPickerTarget({ type: 'block', placeId: place.id, blockId: block.id })}
                    onUpdate={(fn) => updateBlock(place.id, block.id, fn)}
                    onDelete={() => deleteBlock(place.id, block.id)}
                    onEditStory={() => setStoryTarget({ blockId: block.id, placeId: place.id, blockLabel: block.label })} />
                ))
              })()}

              <button onClick={() => addBlock(place.id, null)}
                className="w-full py-3 rounded-xl text-sm font-semibold tap-card"
                style={{ background: '#F0EDE6', color: '#3D3D3D', border: '2px dashed #DDD' }}>
                + かつどうをついかする
              </button>

              <button onClick={() => setSubLocationPickerPlaceId(place.id)}
                className="w-full py-2 rounded-xl text-sm font-semibold tap-card"
                style={{ background: '#FFF', color: '#4A9EDB', border: '2px dashed #4A9EDB' }}>
                + 中間の場所をついかする
              </button>
            </div>
          </div>
        ))}

        <button onClick={addPlace}
          className="w-full py-4 rounded-2xl text-base font-bold tap-card"
          style={{ background: '#FFF', color: '#3D3D3D', border: '3px dashed #DDD' }}>
          + ばしょをついかする
        </button>
      </div>

      {/* Save bar */}
      <div className="fixed bottom-0 inset-x-0 p-4" style={{ background: '#F5F0E8', borderTop: '1px solid #E0DBD3' }}>
        <div className="text-xs text-center mb-2" style={{ color: '#888' }}>
          ※ 「ほぞん」するまでこどもの画面には反映されません
        </div>
        <button onClick={save} disabled={saving}
          className="w-full h-14 rounded-2xl text-xl font-bold tap-card"
          style={{ background: saving ? '#DDD' : '#E87A2A', color: '#FFF' }}>
          {saving ? 'ほぞんちゅう...' : 'ほぞんする'}
        </button>
      </div>

      {pickerTarget && (
        <CardLibraryPicker onSelect={handleCardPick} onSelectUserCard={handleUserCardPick} onClose={() => setPickerTarget(null)} />
      )}

      {showTemplateModal && (
        <TemplateBindingModal
          schedule={schedule}
          templates={templates.filter((t) => t.id !== schedule.id)}
          onApplied={() => {
            setShowTemplateModal(false)
            scheduleRepo.getById(schedule.id).then((s) => s && setSchedule(s))
          }}
          onClose={() => setShowTemplateModal(false)}
        />
      )}

      {storyTarget && (
        <StoryBuilderModal
          blockId={storyTarget.blockId}
          placeId={storyTarget.placeId}
          blockLabel={storyTarget.blockLabel}
          onClose={() => setStoryTarget(null)}
        />
      )}

      {subLocationPickerPlaceId && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="flex-1" onClick={() => setSubLocationPickerPlaceId(null)} />
          <div className="rounded-t-3xl overflow-hidden" style={{ background: '#F5F0E8', maxHeight: '70vh' }}>
            <div className="p-5">
              <h2 className="text-lg font-bold mb-4" style={{ color: '#3D3D3D' }}>中間の場所を選ぶ</h2>
              <div className="overflow-y-auto space-y-3" style={{ maxHeight: 'calc(70vh - 120px)' }}>
                {presets.map((preset) => (
                  <button key={preset.id}
                    onClick={() => { addSubLocation(subLocationPickerPlaceId, preset); setSubLocationPickerPlaceId(null) }}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl tap-card text-left"
                    style={{ background: '#FFF', border: '2px solid #E0DBD3' }}>
                    <CardImage cardImageId={preset.cardImageId} customImageKey={preset.customImageKey}
                      label={preset.label} size="sm" />
                    <div className="flex-1">
                      <p className="text-base font-bold" style={{ color: '#3D3D3D' }}>{preset.label}</p>
                      {preset.hints.length > 0 && (
                        <div className="flex gap-1 mt-1">
                          {preset.hints.map((hint, i) => (
                            <CardImage key={i} cardImageId={hint.cardImageId} customImageKey={hint.customImageKey}
                              label={hint.label} size="sm" />
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
                <button
                  onClick={() => { addSubLocation(subLocationPickerPlaceId); setSubLocationPickerPlaceId(null) }}
                  className="w-full py-3 rounded-xl text-sm font-semibold tap-card"
                  style={{ background: '#F0EDE6', color: '#3D3D3D', border: '2px dashed #DDD' }}>
                  + あたらしくつくる
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function BlockEditorRow({ block, subLocations, isFirst, isLast, onMoveUp, onMoveDown, onPickCard, onUpdate, onDelete, onEditStory }: {
  block: Block
  subLocations: SubLocation[]
  isFirst: boolean
  isLast: boolean
  onMoveUp: () => void
  onMoveDown: () => void
  onPickCard: () => void
  onUpdate: (fn: (b: Block) => Block) => void
  onDelete: () => void
  onEditStory: () => void
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl"
      style={{ background: '#F8F7F4', border: '1px solid #E8E4DC' }}>
      <button onClick={onPickCard} className="tap-card flex-shrink-0">
        <CardImage cardImageId={block.cardImageId} customImageKey={block.customImageKey}
          label={block.label} size="sm" />
      </button>
      <div className="flex-1 min-w-0 space-y-1">
        <input value={block.label}
          onChange={(e) => onUpdate((b) => ({ ...b, label: e.target.value }))}
          className="w-full px-3 py-2 rounded-lg text-sm font-semibold"
          style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }} />
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: '#888' }}>じかん(ふん)</span>
          <input type="number" value={block.durationMinutes ?? ''}
            onChange={(e) => onUpdate((b) => ({ ...b, durationMinutes: e.target.value ? Number(e.target.value) : null }))}
            onWheel={(e) => e.currentTarget.blur()}
            className="w-20 px-2 py-1 rounded-lg text-sm"
            min="1" max="480"
            style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }} />
        </div>
        {subLocations.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: '#888' }}>中間の場所</span>
            <select
              value={block.subLocationId ?? ''}
              onChange={(e) => onUpdate((b) => ({ ...b, subLocationId: e.target.value || null }))}
              onWheel={(e) => e.currentTarget.blur()}
              className="flex-1 px-2 py-1 rounded-lg text-sm"
              style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }}>
              <option value="">（なし）</option>
              {subLocations.map((sl) => (
                <option key={sl.id} value={sl.id}>{sl.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1 items-center">
        <button onClick={onMoveUp} disabled={isFirst}
          className="flex items-center justify-center rounded-lg tap-card"
          style={{ width: 36, height: 36, background: isFirst ? '#F0EDE6' : '#E0DBD3', color: isFirst ? '#CCC' : '#555', fontSize: 14 }}>
          ▲
        </button>
        <button onClick={onMoveDown} disabled={isLast}
          className="flex items-center justify-center rounded-lg tap-card"
          style={{ width: 36, height: 36, background: isLast ? '#F0EDE6' : '#E0DBD3', color: isLast ? '#CCC' : '#555', fontSize: 14 }}>
          ▼
        </button>
        <PhotoUploader onUploaded={(key) => onUpdate((b) => ({ ...b, customImageKey: key, cardImageId: null }))} capture>
          <button className="px-2 py-1 rounded-lg text-xs tap-card"
            style={{ background: '#EEE', color: '#555' }}>📷</button>
        </PhotoUploader>
        <PhotoUploader onUploaded={(key) => onUpdate((b) => ({ ...b, customImageKey: key, cardImageId: null }))}>
          <button className="px-2 py-1 rounded-lg text-xs tap-card"
            style={{ background: '#EEE', color: '#555' }}>🖼</button>
        </PhotoUploader>
        <button onClick={onEditStory}
          className="px-2 py-1 rounded-lg text-xs tap-card"
          style={{ background: '#EDF4FF', color: '#2B5EA7', border: '1px solid #4A9EDB' }}
          title="ストーリーをつくる">
          📖
        </button>
        <button onClick={onDelete}
          className="px-2 py-1 rounded-lg text-xs tap-card"
          style={{ background: '#FFE5E5', color: '#CC4444' }}>✕</button>
      </div>
    </div>
  )
}
