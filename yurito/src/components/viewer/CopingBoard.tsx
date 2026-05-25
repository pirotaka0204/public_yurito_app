import { useState, useEffect } from 'react'
import { copingCardRepo, userCardRepo } from '@/db'
import { getCardById } from '@/utils/cardLibrary'
import { getImageURL } from '@/services/imageService'
import type { CopingCard } from '@/types/coping'
import type { UserCard } from '@/types/userCard'
import CardImage from '@/components/media/CardImage'

interface Props {
  onClose: () => void
}

// 統一表示形式
interface DisplayCard {
  id: string
  label: string
  cardImageId: string | null
  customImageKey: string | null
}

function toDisplayCard(card: CopingCard | UserCard): DisplayCard {
  if ('imageKey' in card) {
    return { id: card.id, label: card.label, cardImageId: null, customImageKey: card.imageKey }
  }
  return { id: card.id, label: card.label, cardImageId: card.cardImageId, customImageKey: card.customImageKey }
}

export default function CopingBoard({ onClose }: Props) {
  const [cards, setCards] = useState<DisplayCard[]>([])
  const [selected, setSelected] = useState<DisplayCard | null>(null)

  useEffect(() => {
    Promise.all([userCardRepo.getAll(), copingCardRepo.getAll()]).then(([userCards, copingCards]) => {
      // マイカード全件 + 追加の組み込みカード（重複除外）
      const userDisplayCards = userCards.map(toDisplayCard)
      const extraCopingCards = copingCards
        .filter((c) => c.cardImageId !== null) // customImageKeyのものはマイカード経由なので除外
        .map(toDisplayCard)
      setCards([...userDisplayCards, ...extraCopingCards])
    })
  }, [])

  if (selected) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col animate-fade"
        style={{ background: '#FFFDF9' }}>
        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <button onClick={() => setSelected(null)}
            className="px-4 py-2 rounded-xl text-base font-bold tap-card"
            style={{ background: '#F0EDE6', color: '#3D3D3D' }}>
            ← もどる
          </button>
          <button onClick={onClose}
            className="px-4 py-2 rounded-xl text-base font-bold tap-card"
            style={{ background: '#EEE', color: '#666' }}>
            とじる
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-8 pb-12">
          <LargeCardImage card={selected} />
          <p style={{ fontSize: 36, fontWeight: 'bold', color: '#3D3D3D', textAlign: 'center', lineHeight: 1.3 }}>
            {selected.label}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col animate-fade"
      style={{ background: '#F5F0E8' }}>
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <p className="text-xl font-bold" style={{ color: '#3D3D3D' }}>どれがほしい？</p>
        <button onClick={onClose}
          className="w-10 h-10 flex items-center justify-center rounded-full tap-card"
          style={{ background: '#E0DBD3', color: '#555', fontSize: 20 }}>
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {cards.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 pt-12">
            <p style={{ fontSize: 48 }}>🃏</p>
            <p className="text-base text-center" style={{ color: '#888' }}>
              カードがまだとうろくされていません
            </p>
            <p className="text-sm text-center" style={{ color: '#BBB' }}>
              かんりがめんの「マイカード」からしゃしんをついかしてください
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {cards.map((card) => (
              <button key={card.id} onClick={() => setSelected(card)}
                className="flex flex-col items-center gap-3 p-4 rounded-3xl tap-card"
                style={{ background: '#FFF', border: '2px solid #E8E4DC', minHeight: 180 }}>
                <CardImage
                  cardImageId={card.cardImageId}
                  customImageKey={card.customImageKey}
                  label={card.label}
                  size="lg"
                />
                <p style={{ fontSize: 18, fontWeight: 'bold', color: '#3D3D3D', textAlign: 'center' }}>
                  {card.label}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function LargeCardImage({ card }: { card: DisplayCard }) {
  const [customUrl, setCustomUrl] = useState<string | null>(null)
  const size = 240

  useEffect(() => {
    if (!card.customImageKey) { setCustomUrl(null); return }
    getImageURL(card.customImageKey).then(setCustomUrl)
  }, [card.customImageKey])

  const style: React.CSSProperties = { width: size, height: size, borderRadius: 28, objectFit: 'cover' }

  if (customUrl) {
    return <img src={customUrl} alt={card.label} style={style} />
  }

  if (card.cardImageId) {
    const lib = getCardById(card.cardImageId)
    if (lib) {
      return <img src={lib.filename} alt={lib.label} style={{ ...style, objectFit: 'contain' }} />
    }
  }

  return (
    <div style={{ ...style, background: '#EEE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80 }}>
      📷
    </div>
  )
}
