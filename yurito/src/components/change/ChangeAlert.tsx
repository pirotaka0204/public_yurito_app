import { useState } from 'react'
import { useUIStore } from '@/store/uiStore'
import CardImage from '@/components/media/CardImage'

// Sequential Before → After display (not side-by-side)
// Avoids "surprise" by showing Before with X first, then After with checkmark
export default function ChangeAlert() {
  const { isChangeAlertOpen, pendingChanges, currentChangeIndex, acknowledgeCurrentChange } = useUIStore()
  const [phase, setPhase] = useState<'before' | 'after'>('before')

  if (!isChangeAlertOpen || pendingChanges.length === 0) return null

  const current = pendingChanges[currentChangeIndex]
  const { change } = current
  const total = pendingChanges.length
  const index = currentChangeIndex + 1

  function handleBeforeAck() {
    setPhase('after')
  }

  function handleAfterAck() {
    setPhase('before')
    acknowledgeCurrentChange()
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center animate-fade"
      style={{ background: '#2B5EA7' }}>

      {/* Progress indicator */}
      {total > 1 && (
        <div className="absolute top-6 flex gap-2">
          {pendingChanges.map((_, i) => (
            <div key={i} className="w-3 h-3 rounded-full"
              style={{ background: i < index ? '#FFFFFF' : 'rgba(255,255,255,0.4)' }} />
          ))}
        </div>
      )}

      <div className="flex flex-col items-center gap-8 px-8 max-w-sm w-full animate-scale">
        {phase === 'before' ? (
          <>
            <p className="text-white text-2xl font-bold text-center">よていが かわったよ</p>
            <div className="relative">
              <CardImage cardImageId={change.originalCardImageId} label={change.originalLabel}
                size="xl" />
              <div className="absolute inset-0 flex items-center justify-center" style={{ fontSize: 100, opacity: 0.9 }}>❌</div>
              <div className="absolute inset-0 rounded-2xl" style={{ border: '4px solid #FF6B6B' }} />
            </div>
            <p className="text-white text-3xl font-bold text-center">{change.originalLabel}</p>

            {change.changeNote && (
              <div className="rounded-2xl px-6 py-4" style={{ background: 'rgba(255,255,255,0.15)' }}>
                <p className="text-white text-xl text-center">{change.changeNote}</p>
              </div>
            )}

            <button onClick={handleBeforeAck}
              className="w-full h-16 rounded-2xl text-2xl font-bold tap-card"
              style={{ background: '#FFFFFF', color: '#2B5EA7' }}>
              つぎへ →
            </button>
          </>
        ) : (
          <>
            <p className="text-white text-2xl font-bold text-center">これからはこれ！</p>
            <div className="relative">
              <CardImage
                cardImageId={change.newCardImageId}
                customImageKey={change.newCustomImageKey}
                label={change.newLabel}
                size="xl" />
              <div className="absolute -bottom-3 -right-3 text-5xl">✅</div>
              <div className="absolute inset-0 rounded-2xl" style={{ border: '4px solid #6BFF6B' }} />
            </div>
            <p className="text-white text-3xl font-bold text-center">{change.newLabel}</p>

            <button onClick={handleAfterAck}
              className="w-full h-16 rounded-2xl text-2xl font-bold tap-card"
              style={{ background: '#FFFFFF', color: '#2B5EA7' }}>
              わかった！
            </button>
          </>
        )}
      </div>
    </div>
  )
}
