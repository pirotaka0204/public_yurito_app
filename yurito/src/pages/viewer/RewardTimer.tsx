import { useState, useEffect } from 'react'
import { userCardRepo } from '@/db'
import { CARD_LIBRARY } from '@/utils/cardLibrary'
import { getLocationType, isCardAvailableAt } from '@/utils/locationTypes'
import CardImage from '@/components/media/CardImage'

interface RewardCard {
  id: string
  label: string
  cardImageId: string | null
  customImageKey: string | null
}

type Phase = 'select-card' | 'select-time' | 'running' | 'done'

const TIME_PRESETS = [5, 10, 15, 20, 30]

interface Props {
  onClose: () => void
  placeLabel?: string
}

export default function RewardTimer({ onClose, placeLabel }: Props) {
  const [phase, setPhase] = useState<Phase>('select-card')
  const [cards, setCards] = useState<RewardCard[]>([])
  const [selected, setSelected] = useState<RewardCard | null>(null)
  const [totalSeconds, setTotalSeconds] = useState(0)
  const [startTime, setStartTime] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    userCardRepo.getAll().then((userCards) => {
      const currentLocationType = placeLabel ? getLocationType(placeLabel) : null

      const myCards: RewardCard[] = userCards
        .filter((c) => (c.category ?? 'activity') === 'activity')
        .filter((c) => isCardAvailableAt(c.availableAt, currentLocationType))
        .map((c) => ({ id: c.id, label: c.label, cardImageId: null, customImageKey: c.imageKey }))
      const builtIn: RewardCard[] = CARD_LIBRARY
        .filter((c) => c.category === 'daily')
        .map((c) => ({ id: c.id, label: c.label, cardImageId: c.id, customImageKey: null }))
      setCards([...myCards, ...builtIn])
    })
  }, [placeLabel])

  useEffect(() => {
    if (phase !== 'running') return
    const interval = setInterval(() => {
      const sec = Math.floor((Date.now() - startTime) / 1000)
      if (sec >= totalSeconds) {
        setElapsed(totalSeconds)
        setPhase('done')
      } else {
        setElapsed(sec)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [phase, startTime, totalSeconds])

  function selectCard(card: RewardCard) {
    setSelected(card)
    setPhase('select-time')
  }

  function startTimer(minutes: number) {
    setTotalSeconds(minutes * 60)
    setElapsed(0)
    setStartTime(Date.now())
    setPhase('running')
  }

  const progress = totalSeconds > 0 ? elapsed / totalSeconds : 0
  const remainingMin = Math.ceil(Math.max(0, totalSeconds - elapsed) / 60)

  // ── おわり ──────────────────────────────────────────────
  if (phase === 'done') {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 animate-fade"
        style={{ background: '#F0FFF4' }}>
        <div style={{ fontSize: 80 }}>🎉</div>
        <p style={{ fontSize: 40, fontWeight: 'bold', color: '#5CB85C' }}>おわり！</p>
        <p style={{ fontSize: 22, fontWeight: 'bold', color: '#3D3D3D' }}>よくできました！</p>
        {selected && (
          <CardImage cardImageId={selected.cardImageId} customImageKey={selected.customImageKey}
            label={selected.label} size="lg" />
        )}
        <button onClick={onClose}
          className="mt-2 px-10 py-4 rounded-2xl text-xl font-bold tap-card"
          style={{ background: '#5CB85C', color: '#FFF' }}>
          とじる
        </button>
      </div>
    )
  }

  // ── タイマー動作中 ───────────────────────────────────────
  if (phase === 'running' && selected) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#FFFDF9' }}>
        {/* 選んだカード */}
        <div className="flex items-center gap-4 px-5 pt-5 pb-2">
          <CardImage cardImageId={selected.cardImageId} customImageKey={selected.customImageKey}
            label={selected.label} size="md" />
          <p className="flex-1 text-2xl font-bold" style={{ color: '#3D3D3D' }}>{selected.label}</p>
          <button onClick={onClose}
            className="px-3 py-2 rounded-xl text-sm font-semibold tap-card"
            style={{ background: '#EEE', color: '#888' }}>
            やめる
          </button>
        </div>

        {/* ビジュアルタイマー */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6 pb-8">
          <p style={{ fontSize: 32, fontWeight: 'bold', color: '#E87A2A' }}>
            あと {remainingMin} ふん
          </p>

          {/* 時計パイタイマー */}
          <PieTimer progress={progress} />

          {/* りんごグリッド */}
          <AppleGrid progress={progress} />
        </div>
      </div>
    )
  }

  // ── 時間を選ぶ ───────────────────────────────────────────
  if (phase === 'select-time' && selected) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#F5F0E8' }}>
        <div className="flex items-center px-5 pt-5 pb-4 gap-3">
          <button onClick={() => setPhase('select-card')}
            className="px-4 py-2 rounded-xl text-base font-bold tap-card"
            style={{ background: '#F0EDE6', color: '#3D3D3D' }}>
            ← もどる
          </button>
          <div className="flex-1" />
          <button onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm tap-card"
            style={{ background: '#EEE', color: '#888' }}>
            とじる
          </button>
        </div>

        <div className="flex flex-col items-center gap-5 px-5 pt-2">
          <CardImage cardImageId={selected.cardImageId} customImageKey={selected.customImageKey}
            label={selected.label} size="xl" thumbnail={false} />
          <p className="text-2xl font-bold" style={{ color: '#3D3D3D' }}>{selected.label}</p>
          <p className="text-lg" style={{ color: '#888' }}>なんぷん あそぶ？</p>

          <div className="grid grid-cols-3 gap-3 w-full" style={{ maxWidth: 300 }}>
            {TIME_PRESETS.map((min) => (
              <button key={min} onClick={() => startTimer(min)}
                className="py-5 rounded-2xl font-bold tap-card"
                style={{ background: '#E87A2A', color: '#FFF', fontSize: 22 }}>
                {min}
                <span style={{ fontSize: 14 }}> ふん</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ── カードを選ぶ ─────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#F5F0E8' }}>
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <p className="text-xl font-bold" style={{ color: '#3D3D3D' }}>なにをする？</p>
        <button onClick={onClose}
          className="w-10 h-10 flex items-center justify-center rounded-full tap-card"
          style={{ background: '#E0DBD3', color: '#555', fontSize: 20 }}>
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {cards.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 pt-12">
            <p style={{ fontSize: 48 }}>🎮</p>
            <p className="text-base text-center" style={{ color: '#888' }}>
              マイカード（かつどう）を登録すると<br />ここにでてきます
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {cards.map((card) => (
              <button key={card.id} onClick={() => selectCard(card)}
                className="flex flex-col items-center gap-3 p-4 rounded-3xl tap-card"
                style={{ background: '#FFF', border: '2px solid #E8E4DC', minHeight: 160 }}>
                <CardImage cardImageId={card.cardImageId} customImageKey={card.customImageKey}
                  label={card.label} size="lg" />
                <p style={{ fontSize: 16, fontWeight: 'bold', color: '#3D3D3D', textAlign: 'center' }}>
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

// ── 時計パイタイマー（扇型が減っていく）────────────────────
function PieTimer({ progress }: { progress: number }) {
  const cx = 120, cy = 120, r = 100
  const remaining = 1 - progress

  // 0〜1 の remaining を扇型パスに変換
  const angle = remaining * 360
  const rad = (angle - 90) * (Math.PI / 180)
  const x = cx + r * Math.cos(rad)
  const y = cy + r * Math.sin(rad)
  const largeArc = angle > 180 ? 1 : 0

  let sectorPath: string
  if (remaining <= 0) {
    sectorPath = ''
  } else if (remaining >= 1) {
    // 全円を2つの半円で描く
    sectorPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.001} ${cy - r} Z`
  } else {
    sectorPath = `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${largeArc} 1 ${x} ${y} Z`
  }

  return (
    <svg width="240" height="240" viewBox="0 0 240 240">
      {/* 背景円（残り時間=グレー） */}
      <circle cx={cx} cy={cy} r={r} fill="#E8E4DC" />
      {/* 扇型（残り時間=オレンジ） */}
      {sectorPath && <path d={sectorPath} fill="#E87A2A" />}
      {/* 中心の白円（時計の文字盤風） */}
      <circle cx={cx} cy={cy} r={36} fill="#FFFDF9" />
      {/* 中心点 */}
      <circle cx={cx} cy={cy} r={5} fill="#E87A2A" />
    </svg>
  )
}

// ── りんごグリッド（食べられて減っていく）───────────────────
function AppleGrid({ progress }: { progress: number }) {
  const total = 6
  const eaten = Math.floor(progress * total)

  return (
    <div className="flex gap-3 justify-center">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} style={{
          fontSize: 40,
          opacity: i < eaten ? 0.12 : 1,
          filter: i < eaten ? 'grayscale(1)' : 'none',
          transition: 'opacity 1s ease, filter 1s ease',
        }}>
          🍎
        </span>
      ))}
    </div>
  )
}
