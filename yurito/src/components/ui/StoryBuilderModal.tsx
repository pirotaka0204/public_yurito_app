import { useState, useEffect, useRef } from 'react'
import { visualStoryRepo, storyJobRepo } from '@/db'
import { CARD_LIBRARY } from '@/utils/cardLibrary'
import { generateId } from '@/utils/id'
import CardImage from '@/components/media/CardImage'
import CardLibraryPicker from '@/components/ui/CardLibraryPicker'
import type { VisualStory, VisualPanel, VisualSymbol, StoryJob } from '@/types/visualStory'
import type { CardLibraryItem } from '@/types/schedule'
import type { UserCard } from '@/types/userCard'

const SYMBOLS: { value: VisualSymbol; emoji: string; label: string }[] = [
  { value: 'cross',    emoji: '❌', label: 'ない' },
  { value: 'check',    emoji: '✅', label: 'OK' },
  { value: 'arrow',    emoji: '→',  label: 'つぎ' },
  { value: 'rain',     emoji: '🌧️', label: 'あめ' },
  { value: 'sun',      emoji: '☀️', label: 'はれ' },
  { value: 'cloud',    emoji: '⛅', label: 'くもり' },
  { value: 'question', emoji: '❓', label: 'はてな' },
]

interface Props {
  blockId: string
  placeId: string
  blockLabel: string
  onClose: () => void
}

type Step = 'input' | 'generating' | 'preview'

function makeEmptyPanel(order: number): VisualPanel {
  return { order, cardImageId: null, customImageKey: null, label: '', symbol: null }
}

export default function StoryBuilderModal({ blockId, placeId, blockLabel, onClose }: Props) {
  const [step, setStep] = useState<Step>('input')
  const [sourceText, setSourceText] = useState('')
  const [panels, setPanels] = useState<VisualPanel[]>([makeEmptyPanel(0), makeEmptyPanel(1)])
  const [existingStory, setExistingStory] = useState<VisualStory | null>(null)
  const [genError, setGenError] = useState<string | null>(null)
  const [pickerPanelIdx, setPickerPanelIdx] = useState<number | null>(null)
  const unsubRef = useRef<(() => void) | null>(null)

  // Load existing story on mount
  useEffect(() => {
    visualStoryRepo.getByBlockId(blockId).then((story) => {
      if (story) {
        setExistingStory(story)
        setSourceText(story.sourceText)
        setPanels([...story.panels].sort((a, b) => a.order - b.order))
        setStep('preview')
      }
    })
  }, [blockId])

  // Cleanup job watcher on unmount
  useEffect(() => () => { unsubRef.current?.() }, [])

  async function startAIGeneration() {
    if (!sourceText.trim()) return
    setGenError(null)
    setStep('generating')

    const id = generateId()
    const job: StoryJob = {
      id,
      sourceText: sourceText.trim(),
      blockLabel,
      blockId,
      placeId,
      cardList: CARD_LIBRARY.map((c) => ({ id: c.id, label: c.label })),
      status: 'pending',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await storyJobRepo.create(job)

    unsubRef.current = storyJobRepo.onJobUpdate(id, (updated) => {
      if (!updated) return
      if (updated.status === 'done' && updated.panels) {
        unsubRef.current?.()
        const sorted = [...updated.panels as VisualPanel[]].sort((a, b) => a.order - b.order)
        setPanels(sorted)
        setStep('preview')
        storyJobRepo.delete(id)
      } else if (updated.status === 'error') {
        unsubRef.current?.()
        setGenError(updated.error ?? 'エラーがおきました')
        setStep('input')
        storyJobRepo.delete(id)
      }
    })
  }

  async function save() {
    const story: VisualStory = {
      id: existingStory?.id ?? generateId(),
      blockId,
      placeId,
      sourceText,
      panels: panels.map((p, i) => ({ ...p, order: i })),
      createdAt: existingStory?.createdAt ?? Date.now(),
      seenAt: null,
    }
    await visualStoryRepo.save(story)
    onClose()
  }

  async function deleteStory() {
    if (existingStory) await visualStoryRepo.delete(existingStory.id)
    onClose()
  }

  function updatePanel(idx: number, fn: (p: VisualPanel) => VisualPanel) {
    setPanels((prev) => prev.map((p, i) => i === idx ? fn(p) : p))
  }

  function removePanel(idx: number) {
    setPanels((prev) => prev.filter((_, i) => i !== idx).map((p, i) => ({ ...p, order: i })))
  }

  function addPanel() {
    if (panels.length >= 4) return
    setPanels((prev) => [...prev, makeEmptyPanel(prev.length)])
  }

  function handleCardSelect(card: CardLibraryItem) {
    if (pickerPanelIdx === null) return
    updatePanel(pickerPanelIdx, (p) => ({
      ...p, cardImageId: card.id, customImageKey: null,
      label: p.label || card.label,
    }))
    setPickerPanelIdx(null)
  }

  function handleUserCardSelect(card: UserCard) {
    if (pickerPanelIdx === null) return
    updatePanel(pickerPanelIdx, (p) => ({
      ...p, customImageKey: card.imageKey, cardImageId: null,
      label: p.label || card.label,
    }))
    setPickerPanelIdx(null)
  }

  return (
    <div className="fixed inset-0 z-60 flex items-end justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="w-full max-w-lg rounded-t-3xl p-6 flex flex-col gap-5"
        style={{ background: '#F5F0E8', maxHeight: '90vh', overflowY: 'auto' }}>

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold" style={{ color: '#3D3D3D' }}>
            {existingStory ? 'まんがをへんしゅう' : 'まんがをつくる'}
          </h2>
          <button onClick={onClose} className="w-10 h-10 rounded-full flex items-center justify-center tap-card"
            style={{ background: '#E0DBD3', color: '#555', fontSize: 18 }}>✕</button>
        </div>

        {/* step: input */}
        {step === 'input' && (
          <div className="flex flex-col gap-4">
            {genError && (
              <p className="text-sm px-3 py-2 rounded-xl" style={{ background: '#FFE5E5', color: '#CC4444' }}>
                {genError}
              </p>
            )}
            <div>
              <p className="text-sm font-semibold mb-2" style={{ color: '#555' }}>
                よていがかわった りゆうをかいてください
              </p>
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                maxLength={100}
                rows={3}
                placeholder="たとえば「あめで たいいくができません。としょかんにいきます。」"
                className="w-full px-3 py-2 rounded-xl text-sm resize-none"
                style={{ background: '#FFF', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }} />
            </div>
            <button
              onClick={startAIGeneration}
              disabled={!sourceText.trim()}
              className="w-full h-14 rounded-2xl text-lg font-bold tap-card"
              style={{
                background: sourceText.trim() ? '#2B5EA7' : '#DDD',
                color: sourceText.trim() ? '#FFF' : '#999',
              }}>
              AIにたのむ
            </button>
            <button
              onClick={() => setStep('preview')}
              className="w-full h-12 rounded-2xl text-base font-semibold tap-card"
              style={{ background: '#F0EDE6', color: '#3D3D3D', border: '1px solid #DDD' }}>
              じぶんでつくる
            </button>
          </div>
        )}

        {/* step: generating */}
        {step === 'generating' && (
          <div className="flex flex-col items-center gap-6 py-8">
            <div className="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
              style={{ borderColor: '#2B5EA7', borderTopColor: 'transparent' }} />
            <p className="text-lg font-bold" style={{ color: '#3D3D3D' }}>まんがを つくっています...</p>
          </div>
        )}

        {/* step: preview */}
        {step === 'preview' && (
          <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold" style={{ color: '#555' }}>
              コマをかくにんして「ほぞんする」をおしてください
            </p>

            {/* Panel list */}
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {panels.map((panel, idx) => (
                <div key={idx} className="flex-shrink-0 w-36 rounded-2xl p-3 flex flex-col gap-2"
                  style={{ background: '#FFF', border: '2px solid #E0DBD3' }}>

                  {/* Symbol picker */}
                  <div className="flex flex-wrap gap-1">
                    <button
                      onClick={() => updatePanel(idx, (p) => ({ ...p, symbol: null }))}
                      className="px-1.5 py-0.5 rounded text-xs tap-card"
                      style={{
                        background: panel.symbol === null ? '#2B5EA7' : '#F0EDE6',
                        color: panel.symbol === null ? '#FFF' : '#555',
                      }}>
                      なし
                    </button>
                    {SYMBOLS.map((s) => (
                      <button key={s.value}
                        onClick={() => updatePanel(idx, (p) => ({ ...p, symbol: s.value }))}
                        className="px-1.5 py-0.5 rounded text-xs tap-card"
                        style={{
                          background: panel.symbol === s.value ? '#2B5EA7' : '#F0EDE6',
                          color: panel.symbol === s.value ? '#FFF' : '#555',
                        }}>
                        {s.emoji}
                      </button>
                    ))}
                  </div>

                  {/* Card image */}
                  <button
                    onClick={() => setPickerPanelIdx(idx)}
                    className="flex items-center justify-center relative tap-card rounded-xl"
                    style={{ minHeight: 80 }}>
                    {panel.cardImageId || panel.customImageKey ? (
                      <div className="relative">
                        <CardImage cardImageId={panel.cardImageId} customImageKey={panel.customImageKey}
                          label={panel.label} size="md" />
                        {panel.symbol && (
                          <div className="absolute inset-0 flex items-center justify-center"
                            style={{ fontSize: 32 }}>
                            {SYMBOLS.find((s) => s.value === panel.symbol)?.emoji}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl flex items-center justify-center"
                        style={{ background: '#F0EDE6', fontSize: 28 }}>
                        {panel.symbol ? SYMBOLS.find((s) => s.value === panel.symbol)?.emoji : '＋'}
                      </div>
                    )}
                  </button>

                  {/* Label input */}
                  <input
                    value={panel.label}
                    onChange={(e) => updatePanel(idx, (p) => ({ ...p, label: e.target.value }))}
                    placeholder="ラベル"
                    className="w-full px-2 py-1 rounded-lg text-xs"
                    style={{ background: '#F8F7F4', border: '1px solid #DDD', color: '#3D3D3D', outline: 'none' }} />

                  {/* Delete panel */}
                  {panels.length > 2 && (
                    <button onClick={() => removePanel(idx)}
                      className="w-full h-7 rounded-lg text-xs tap-card"
                      style={{ background: '#FFE5E5', color: '#CC4444' }}>
                      けす
                    </button>
                  )}
                </div>
              ))}

              {/* Add panel button */}
              {panels.length < 4 && (
                <button onClick={addPanel}
                  className="flex-shrink-0 w-16 rounded-2xl flex items-center justify-center tap-card"
                  style={{ background: '#EDF4FF', color: '#2B5EA7', border: '2px dashed #4A9EDB', minHeight: 120, fontSize: 28 }}>
                  ＋
                </button>
              )}
            </div>

            {/* AI redo button (if sourceText exists) */}
            {sourceText && (
              <button onClick={() => setStep('input')}
                className="text-sm underline text-center tap-card"
                style={{ color: '#2B5EA7' }}>
                もう一度 AI につくってもらう
              </button>
            )}

            {/* Save */}
            <button onClick={save}
              className="w-full h-14 rounded-2xl text-lg font-bold tap-card"
              style={{ background: '#2B5EA7', color: '#FFF' }}>
              ほぞんする
            </button>

            {/* Delete existing */}
            {existingStory && (
              <button onClick={deleteStory}
                className="w-full h-12 rounded-2xl text-base font-semibold tap-card"
                style={{ background: '#FFE5E5', color: '#CC4444' }}>
                このまんがをけす
              </button>
            )}
          </div>
        )}
      </div>

      {/* Card picker overlay */}
      {pickerPanelIdx !== null && (
        <CardLibraryPicker
          onSelect={handleCardSelect}
          onSelectUserCard={handleUserCardSelect}
          onClose={() => setPickerPanelIdx(null)} />
      )}
    </div>
  )
}
