import { useState, useEffect } from 'react'
import { searchCards } from '@/utils/cardLibrary'
import { userCardRepo } from '@/db'
import { getThumbnailURL } from '@/services/imageService'
import type { CardLibraryItem } from '@/types/schedule'
import type { UserCard } from '@/types/userCard'

interface Props {
  onSelect: (card: CardLibraryItem) => void
  onSelectUserCard?: (card: UserCard) => void
  onClose: () => void
}

type TabValue = CardLibraryItem['category'] | 'all' | 'mine'

const CATEGORIES: { value: TabValue; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'mine', label: 'マイカード' },
  { value: 'places', label: 'ばしょ' },
  { value: 'daily', label: 'にちじょう' },
  { value: 'emotions', label: 'りゆう' },
]

export default function CardLibraryPicker({ onSelect, onSelectUserCard, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<TabValue>('all')
  const [userCardFilter, setUserCardFilter] = useState<'all' | 'place' | 'activity'>('all')
  const [userCards, setUserCards] = useState<UserCard[]>([])
  const [userCardUrls, setUserCardUrls] = useState<Record<string, string>>({})

  useEffect(() => {
    if (category !== 'mine') return
    userCardRepo.getAll().then(async (cards) => {
      setUserCards(cards)
      const urlEntries = await Promise.all(
        cards.map(async (c): Promise<[string, string]> => {
          const url = await getThumbnailURL(c.imageKey)
          return [c.id, url ?? '']
        })
      )
      setUserCardUrls(Object.fromEntries(urlEntries))
    })
  }, [category])

  const libraryResults = category === 'mine'
    ? []
    : searchCards(query, (category === 'all' ? undefined : category) as CardLibraryItem['category'] | undefined)

  const filteredUserCards = category === 'mine'
    ? userCards.filter((c) => {
        const matchQuery = !query || c.label.includes(query)
        const matchCat = userCardFilter === 'all' || (c.category ?? 'activity') === userCardFilter
        return matchQuery && matchCat
      })
    : []

  return (
    <div className="fixed inset-0 z-40 flex flex-col" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="absolute inset-x-0 bottom-0 flex flex-col rounded-t-3xl animate-slide-right"
        style={{ background: '#F5F0E8', maxHeight: '85vh' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <h2 className="text-xl font-bold" style={{ color: '#3D3D3D' }}>えカードをえらぶ</h2>
          <button onClick={onClose} className="text-2xl tap-card" style={{ color: '#888' }}>✕</button>
        </div>

        {/* Search */}
        <div className="px-4 pb-3">
          <input value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="さがす..."
            className="w-full px-4 py-3 rounded-xl text-base"
            style={{ background: '#FFF', border: '1px solid #E0DBD3', color: '#3D3D3D', outline: 'none' }} />
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 px-4 pb-4 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button key={cat.value} onClick={() => setCategory(cat.value)}
              className="px-4 py-2 rounded-full whitespace-nowrap text-sm font-semibold tap-card flex-shrink-0"
              style={{
                background: category === cat.value ? '#3D3D3D' : '#FFF',
                color: category === cat.value ? '#FFF' : '#3D3D3D',
                border: cat.value === 'mine' && category !== 'mine' ? '1px solid #E87A2A' : '1px solid #E0DBD3',
              }}>
              {cat.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="overflow-y-auto px-4 pb-6">
          {category === 'mine' ? (
          <>
            {/* マイカード カテゴリフィルター */}
            <div className="flex gap-2 mb-3">
              {(['all', 'place', 'activity'] as const).map((f) => (
                <button key={f} onClick={() => setUserCardFilter(f)}
                  className="px-3 py-1 rounded-full text-xs font-semibold tap-card"
                  style={{
                    background: userCardFilter === f ? '#3D3D3D' : '#FFF',
                    color: userCardFilter === f ? '#FFF' : '#666',
                    border: '1px solid #E0DBD3',
                  }}>
                  {f === 'all' ? 'すべて' : f === 'place' ? 'ばしょ' : 'かつどう'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {filteredUserCards.map((card) => (
                <button key={card.id}
                  onClick={() => onSelectUserCard ? onSelectUserCard(card) : undefined}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl tap-card"
                  style={{ background: '#FFF', border: '2px solid #E87A2A' }}>
                  {userCardUrls[card.id] ? (
                    <img src={userCardUrls[card.id]} alt={card.label}
                      style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10 }} />
                  ) : (
                    <div style={{ width: 72, height: 72, borderRadius: 10, background: '#EEE' }} />
                  )}
                  <span className="text-sm font-semibold text-center" style={{ color: '#3D3D3D' }}>{card.label}</span>
                </button>
              ))}
              {filteredUserCards.length === 0 && (
                <p className="col-span-3 text-center py-8" style={{ color: '#888' }}>
                  {userCards.length === 0 ? 'マイカードがまだありません' : 'みつかりませんでした'}
                </p>
              )}
            </div>
          </>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {libraryResults.map((card) => (
                <button key={card.id} onClick={() => onSelect(card)}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl tap-card"
                  style={{ background: '#FFF', border: '2px solid #E0DBD3' }}>
                  <img src={card.filename} alt={card.label}
                    style={{ width: 72, height: 72, objectFit: 'contain' }}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/card-library/placeholder.svg' }} />
                  <span className="text-sm font-semibold text-center" style={{ color: '#3D3D3D' }}>{card.label}</span>
                </button>
              ))}
              {libraryResults.length === 0 && (
                <p className="col-span-3 text-center py-8" style={{ color: '#888' }}>みつかりませんでした</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
