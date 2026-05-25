import { useState, useEffect } from 'react'
import { userCardRepo, imageRepo } from '@/db'
import type { UserCard, LocationType } from '@/types/userCard'
import { generateId } from '@/utils/id'
import { LOCATION_LABELS } from '@/utils/locationTypes'
import CardImage from '@/components/media/CardImage'
import PhotoUploader from '@/components/media/PhotoUploader'

type Category = 'place' | 'activity'

const CATEGORY_LABELS: Record<Category, string> = {
  place: 'ばしょ',
  activity: 'かつどう',
}

const LOCATION_TYPES: LocationType[] = ['school', 'home', 'day', 'outside']

export default function UserCardManager() {
  const [cards, setCards] = useState<UserCard[]>([])
  const [filter, setFilter] = useState<Category | 'all'>('all')

  // 新規カード作成フォームの状態
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [pendingLabel, setPendingLabel] = useState('')
  const [pendingCategory, setPendingCategory] = useState<Category>('activity')
  const [pendingUrl, setPendingUrl] = useState('')
  const [pendingNote, setPendingNote] = useState('')
  const [pendingAvailableAt, setPendingAvailableAt] = useState<LocationType[]>([])

  useEffect(() => {
    userCardRepo.getAll().then(setCards)
  }, [])

  function handlePhotoUploaded(key: string) {
    setPendingKey(key)
    setPendingLabel('')
    setPendingCategory('activity')
    setPendingUrl('')
    setPendingNote('')
    setPendingAvailableAt([])
  }

  async function savePending() {
    if (!pendingKey || !pendingLabel.trim()) return
    const card: UserCard = {
      id: generateId(),
      label: pendingLabel.trim(),
      imageKey: pendingKey,
      category: pendingCategory,
      url: pendingUrl.trim() || null,
      note: pendingNote.trim() || null,
      availableAt: pendingAvailableAt.length > 0 ? pendingAvailableAt : undefined,
      createdAt: Date.now(),
    }
    await userCardRepo.save(card)
    setCards((prev) => [card, ...prev])
    setPendingKey(null)
  }

  function cancelPending() {
    setPendingKey(null)
  }

  async function deleteCard(card: UserCard) {
    if (!confirm(`「${card.label}」をけしますか？`)) return
    await userCardRepo.delete(card.id)
    await imageRepo.delete(card.imageKey)
    setCards((prev) => prev.filter((c) => c.id !== card.id))
  }

  async function updateCard(updated: UserCard) {
    await userCardRepo.save(updated)
    setCards((prev) => prev.map((c) => c.id === updated.id ? updated : c))
  }

  const placeCards = cards.filter((c) => (c.category ?? 'activity') === 'place')
  const activityCards = cards.filter((c) => (c.category ?? 'activity') === 'activity')
  const displayed = filter === 'all' ? cards : filter === 'place' ? placeCards : activityCards

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
      <p className="text-sm mb-4" style={{ color: '#888' }}>
        しゃしんとなまえをセットで登録して、スケジュールやよりそいカードで使いまわせます
      </p>

      {/* 新規追加フォーム */}
      {pendingKey ? (
        <div className="p-4 rounded-2xl mb-4"
          style={{ background: '#FFF', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', border: '2px solid #E87A2A' }}>
          <p className="text-sm font-semibold mb-3" style={{ color: '#888' }}>カードのじょうほうをいれる</p>

          <div className="flex items-start gap-3">
            <CardImage cardImageId={null} customImageKey={pendingKey} label="" size="md" />
            <div className="flex-1 space-y-2">
              {/* ラベル */}
              <input
                value={pendingLabel}
                onChange={(e) => setPendingLabel(e.target.value)}
                placeholder="なまえ（ひらがな）"
                autoFocus
                className="w-full px-3 py-2 rounded-xl text-base font-bold"
                style={{ background: '#F8F7F4', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }}
              />

              {/* カテゴリ選択 */}
              <div className="flex gap-2">
                {(['activity', 'place'] as Category[]).map((cat) => (
                  <button key={cat} onClick={() => setPendingCategory(cat)}
                    className="flex-1 py-2 rounded-xl text-sm font-bold tap-card"
                    style={{
                      background: pendingCategory === cat ? '#3D3D3D' : '#F0EDE6',
                      color: pendingCategory === cat ? '#FFF' : '#666',
                    }}>
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 場所カード向け追加フィールド */}
          {pendingCategory === 'place' && (
            <div className="mt-3 space-y-2">
              <input
                value={pendingUrl}
                onChange={(e) => setPendingUrl(e.target.value)}
                placeholder="URL（任意）例: https://maps.google.com/..."
                className="w-full px-3 py-2 rounded-xl text-sm"
                style={{ background: '#F8F7F4', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }}
              />
              <textarea
                value={pendingNote}
                onChange={(e) => setPendingNote(e.target.value)}
                placeholder="補足メモ（任意）例: 月・水・金に行く場所"
                rows={2}
                className="w-full px-3 py-2 rounded-xl text-sm resize-none"
                style={{ background: '#F8F7F4', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }}
              />
            </div>
          )}

          {/* つかえるばしょ（活動カードのみ） */}
          {pendingCategory === 'activity' && (
            <div className="mt-3">
              <p className="text-xs font-semibold mb-2" style={{ color: '#888' }}>つかえるばしょ（えらばない=どこでも）</p>
              <div className="grid grid-cols-2 gap-2">
                {LOCATION_TYPES.map((locType) => (
                  <button key={locType} onClick={() => {
                    setPendingAvailableAt(prev =>
                      prev.includes(locType)
                        ? prev.filter(l => l !== locType)
                        : [...prev, locType]
                    )
                  }}
                    className="py-2 rounded-xl text-sm font-bold tap-card"
                    style={{
                      background: pendingAvailableAt.includes(locType) ? '#3D3D3D' : '#F0EDE6',
                      color: pendingAvailableAt.includes(locType) ? '#FFF' : '#666',
                    }}>
                    {LOCATION_LABELS[locType]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 mt-3">
            <button onClick={savePending} disabled={!pendingLabel.trim()}
              className="flex-1 py-2 rounded-xl text-sm font-bold tap-card"
              style={{ background: pendingLabel.trim() ? '#E87A2A' : '#DDD', color: '#FFF' }}>
              ほぞんする
            </button>
            <button onClick={cancelPending}
              className="px-4 py-2 rounded-xl text-sm font-semibold tap-card"
              style={{ background: '#F0EDE6', color: '#888' }}>
              キャンセル
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 mb-4">
          <PhotoUploader onUploaded={handlePhotoUploaded} capture>
            <button className="flex-1 py-4 rounded-2xl text-sm font-bold tap-card"
              style={{ background: '#FFF', color: '#E87A2A', border: '2px dashed #E87A2A' }}>
              📷 カメラ
            </button>
          </PhotoUploader>
          <PhotoUploader onUploaded={handlePhotoUploaded}>
            <button className="flex-1 py-4 rounded-2xl text-sm font-bold tap-card"
              style={{ background: '#FFF', color: '#E87A2A', border: '2px dashed #E87A2A' }}>
              🖼 えらぶ
            </button>
          </PhotoUploader>
        </div>
      )}

      {/* フィルタータブ */}
      {cards.length > 0 && (
        <div className="flex gap-2 mb-3">
          {(['all', 'place', 'activity'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-4 py-1.5 rounded-full text-sm font-semibold tap-card"
              style={{
                background: filter === f ? '#3D3D3D' : '#FFF',
                color: filter === f ? '#FFF' : '#666',
                border: '1px solid #E0DBD3',
              }}>
              {f === 'all' ? 'すべて' : CATEGORY_LABELS[f]}
              <span className="ml-1 text-xs opacity-60">
                {f === 'all' ? cards.length : f === 'place' ? placeCards.length : activityCards.length}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* カード一覧（グループ表示） */}
      {cards.length === 0 && !pendingKey && (
        <div className="py-10 text-center" style={{ color: '#BBB' }}>
          <p>マイカードがまだありません</p>
        </div>
      )}

      {filter === 'all' && cards.length > 0 ? (
        <>
          {placeCards.length > 0 && (
            <CardGroup label="ばしょ" cards={placeCards} onDelete={deleteCard} onUpdate={updateCard} />
          )}
          {activityCards.length > 0 && (
            <CardGroup label="かつどう" cards={activityCards} onDelete={deleteCard} onUpdate={updateCard} />
          )}
        </>
      ) : (
        <div className="space-y-3">
          {displayed.map((card) => (
            <CardRow key={card.id} card={card} onDelete={deleteCard} onUpdate={updateCard} />
          ))}
        </div>
      )}
      </div>
    </div>
  )
}

function CardGroup({ label, cards, onDelete, onUpdate }: {
  label: string; cards: UserCard[]
  onDelete: (c: UserCard) => void
  onUpdate: (c: UserCard) => void
}) {
  return (
    <div className="mb-4">
      <p className="text-xs font-bold mb-2 px-1" style={{ color: '#AAA', letterSpacing: '0.05em' }}>
        {label.toUpperCase()}
      </p>
      <div className="space-y-3">
        {cards.map((card) => (
          <CardRow key={card.id} card={card} onDelete={onDelete} onUpdate={onUpdate} />
        ))}
      </div>
    </div>
  )
}

function CardRow({ card, onDelete, onUpdate }: {
  card: UserCard
  onDelete: (c: UserCard) => void
  onUpdate: (c: UserCard) => void
}) {
  const [editing, setEditing] = useState(false)
  const [label, setLabel] = useState(card.label)
  const [category, setCategory] = useState<Category>(card.category ?? 'activity')
  const [url, setUrl] = useState(card.url ?? '')
  const [note, setNote] = useState(card.note ?? '')
  const [availableAt, setAvailableAt] = useState<LocationType[]>(card.availableAt ?? [])

  function startEdit() {
    setLabel(card.label)
    setCategory(card.category ?? 'activity')
    setUrl(card.url ?? '')
    setNote(card.note ?? '')
    setAvailableAt(card.availableAt ?? [])
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
  }

  async function saveEdit() {
    if (!label.trim()) return
    await onUpdate({
      ...card,
      label: label.trim(),
      category,
      url: url.trim() || null,
      note: note.trim() || null,
      availableAt: availableAt.length > 0 ? availableAt : undefined,
    })
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="rounded-2xl overflow-hidden p-4 space-y-3"
        style={{ background: '#FFF', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', border: '2px solid #E87A2A' }}>
        <div className="flex items-start gap-3">
          <CardImage cardImageId={null} customImageKey={card.imageKey} label={card.label} size="md" />
          <div className="flex-1 space-y-2">
            <input value={label} onChange={(e) => setLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-base font-bold"
              style={{ background: '#F8F7F4', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
            <div className="flex gap-2">
              {(['activity', 'place'] as Category[]).map((cat) => (
                <button key={cat} onClick={() => setCategory(cat)}
                  className="flex-1 py-2 rounded-xl text-sm font-bold tap-card"
                  style={{
                    background: category === cat ? '#3D3D3D' : '#F0EDE6',
                    color: category === cat ? '#FFF' : '#666',
                  }}>
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {category === 'place' && (
          <div className="space-y-2">
            <input value={url} onChange={(e) => setUrl(e.target.value)}
              placeholder="URL（任意）"
              className="w-full px-3 py-2 rounded-xl text-sm"
              style={{ background: '#F8F7F4', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
            <textarea value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="補足メモ（任意）"
              rows={2}
              className="w-full px-3 py-2 rounded-xl text-sm resize-none"
              style={{ background: '#F8F7F4', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
          </div>
        )}

        {category === 'activity' && (
          <div>
            <p className="text-xs font-semibold mb-2" style={{ color: '#888' }}>つかえるばしょ（えらばない=どこでも）</p>
            <div className="grid grid-cols-2 gap-2">
              {LOCATION_TYPES.map((locType) => (
                <button key={locType} onClick={() => {
                  setAvailableAt(prev =>
                    prev.includes(locType)
                      ? prev.filter(l => l !== locType)
                      : [...prev, locType]
                  )
                }}
                  className="py-2 rounded-xl text-sm font-bold tap-card"
                  style={{
                    background: availableAt.includes(locType) ? '#3D3D3D' : '#F0EDE6',
                    color: availableAt.includes(locType) ? '#FFF' : '#666',
                  }}>
                  {LOCATION_LABELS[locType]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={saveEdit} disabled={!label.trim()}
            className="flex-1 py-2 rounded-xl text-sm font-bold tap-card"
            style={{ background: label.trim() ? '#E87A2A' : '#DDD', color: '#FFF' }}>
            ほぞんする
          </button>
          <button onClick={cancelEdit}
            className="px-4 py-2 rounded-xl text-sm font-semibold tap-card"
            style={{ background: '#F0EDE6', color: '#888' }}>
            キャンセル
          </button>
        </div>
      </div>
    )
  }

  const hasExtra = card.url || card.note

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: '#FFF', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
      <div className="flex items-center gap-3 p-4">
        <CardImage cardImageId={null} customImageKey={card.imageKey} label={card.label} size="md" />
        <div className="flex-1 min-w-0">
          <p className="font-bold text-base" style={{ color: '#3D3D3D' }}>{card.label}</p>
          <p className="text-xs" style={{ color: '#AAA' }}>{CATEGORY_LABELS[card.category ?? 'activity']}</p>
          {hasExtra && (
            <div className="mt-0.5 space-y-0.5">
              {card.url && (
                <a href={card.url} target="_blank" rel="noopener noreferrer"
                  className="block text-xs truncate" style={{ color: '#4A9EDB' }}>
                  🔗 {card.url}
                </a>
              )}
              {card.note && (
                <p className="text-xs" style={{ color: '#AAA' }}>📝 {card.note}</p>
              )}
            </div>
          )}
        </div>
        <button onClick={startEdit}
          className="px-3 py-2 rounded-xl text-sm font-semibold tap-card"
          style={{ background: '#F0EDE6', color: '#3D3D3D' }}>
          へんしゅう
        </button>
        <button onClick={() => onDelete(card)}
          className="px-3 py-2 rounded-xl text-sm font-semibold tap-card"
          style={{ background: '#FFE5E5', color: '#CC4444' }}>
          けす
        </button>
      </div>
    </div>
  )
}
