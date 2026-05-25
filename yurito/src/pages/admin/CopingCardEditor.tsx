import { useState, useEffect } from 'react'
import { copingCardRepo } from '@/db'
import type { CopingCard } from '@/types/coping'
import type { CardLibraryItem } from '@/types/schedule'
import { generateId } from '@/utils/id'
import CardImage from '@/components/media/CardImage'
import CardLibraryPicker from '@/components/ui/CardLibraryPicker'

export default function CopingCardEditor() {
  const [cards, setCards] = useState<CopingCard[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // 組み込みカード（cardImageIdあり）のみ管理。マイカードはUserCardManagerで管理
    copingCardRepo.getAll().then((all) => setCards(all.filter((c) => c.cardImageId !== null)))
  }, [])

  function addFromLibrary(card: CardLibraryItem) {
    const next: CopingCard = {
      id: generateId(),
      label: card.label,
      cardImageId: card.id,
      customImageKey: null,
      order: cards.length,
    }
    setCards((prev) => [...prev, next])
    setPickerOpen(false)
  }

  function updateLabel(id: string, label: string) {
    setCards((prev) => prev.map((c) => c.id === id ? { ...c, label } : c))
  }

  function deleteCard(id: string) {
    setCards((prev) => prev.filter((c) => c.id !== id).map((c, i) => ({ ...c, order: i })))
  }

  async function save() {
    setSaving(true)
    // マイカード由来(customImageKeyあり)のものは触らず、組み込みカードのみ上書き
    const all = await copingCardRepo.getAll()
    const userCardBacked = all.filter((c) => c.customImageKey !== null)
    const ordered = cards.map((c, i) => ({ ...c, order: i }))
    await copingCardRepo.saveAll([...userCardBacked, ...ordered])
    setSaving(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto pb-20">
      {/* マイカードが自動で含まれる旨の説明 */}
      <div className="mx-4 mt-4 mb-2 p-3 rounded-xl" style={{ background: '#FFF3EC', border: '1px solid #F5D5B8' }}>
        <p className="text-sm font-semibold" style={{ color: '#E87A2A' }}>
          「マイカード」はすべて自動でよりそいカードにふくまれます
        </p>
        <p className="text-xs mt-0.5" style={{ color: '#888' }}>
          ここでは絵カードライブラリからの追加カードのみ管理します
        </p>
      </div>

      <div className="px-4 space-y-3 mt-2">
        {cards.length === 0 && (
          <div className="py-8 text-center" style={{ color: '#BBB' }}>
            <p className="text-sm">追加の絵カードはありません</p>
          </div>
        )}

        {cards.map((card) => (
          <div key={card.id} className="flex items-center gap-3 p-4 rounded-2xl"
            style={{ background: '#FFF', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <div className="flex-shrink-0">
              <CardImage cardImageId={card.cardImageId} customImageKey={card.customImageKey}
                label={card.label} size="md" />
            </div>
            <div className="flex-1 min-w-0">
              <input value={card.label}
                onChange={(e) => updateLabel(card.id, e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-base font-bold"
                style={{ background: '#F8F7F4', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
            </div>
            <button onClick={() => deleteCard(card.id)}
              className="px-3 py-2 rounded-xl text-sm font-semibold tap-card flex-shrink-0"
              style={{ background: '#FFE5E5', color: '#CC4444' }}>
              けす
            </button>
          </div>
        ))}

        <button onClick={() => setPickerOpen(true)}
          className="w-full py-4 rounded-2xl text-sm font-bold tap-card"
          style={{ background: '#FFF', color: '#3D3D3D', border: '2px dashed #DDD' }}>
          + 絵カードライブラリからついか
        </button>
      </div>

      <div className="fixed bottom-0 inset-x-0 p-4" style={{ background: '#F5F0E8', borderTop: '1px solid #E0DBD3' }}>
        <button onClick={save} disabled={saving}
          className="w-full h-14 rounded-2xl text-xl font-bold tap-card"
          style={{ background: saving ? '#DDD' : '#E87A2A', color: '#FFF' }}>
          {saving ? 'ほぞんちゅう...' : 'ほぞんする'}
        </button>
      </div>

      {pickerOpen && (
        <CardLibraryPicker onSelect={addFromLibrary} onClose={() => setPickerOpen(false)} />
      )}
      </div>
    </div>
  )
}
