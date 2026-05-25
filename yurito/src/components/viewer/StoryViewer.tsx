import { useState } from 'react'
import { useUIStore } from '@/store/uiStore'
import { visualStoryRepo } from '@/db'
import CardImage from '@/components/media/CardImage'
import type { VisualSymbol } from '@/types/visualStory'

const SYMBOL_MAP: Record<VisualSymbol, string> = {
  cross: '❌',
  check: '✅',
  arrow: '→',
  rain: '🌧️',
  sun: '☀️',
  cloud: '⛅',
  question: '❓',
}

function SymbolOverlay({ symbol }: { symbol: VisualSymbol | null }) {
  if (!symbol) return null
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none"
      style={{ fontSize: 80, filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.5))' }}>
      {SYMBOL_MAP[symbol]}
    </div>
  )
}

export default function StoryViewer() {
  const { isStoryViewerOpen, pendingStory, closeStory } = useUIStore()
  const [panelIndex, setPanelIndex] = useState(0)

  if (!isStoryViewerOpen || !pendingStory) return null

  const panels = [...pendingStory.panels].sort((a, b) => a.order - b.order)
  const current = panels[panelIndex]
  const isLast = panelIndex >= panels.length - 1

  function handleNext() {
    if (isLast) {
      visualStoryRepo.markSeen(pendingStory!.id)
      setPanelIndex(0)
      closeStory()
    } else {
      setPanelIndex((i) => i + 1)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center animate-fade"
      style={{ background: '#2B5EA7' }}>

      {/* Progress dots */}
      {panels.length > 1 && (
        <div className="absolute top-6 flex gap-2">
          {panels.map((_, i) => (
            <div key={i} className="w-3 h-3 rounded-full"
              style={{ background: i <= panelIndex ? '#FFFFFF' : 'rgba(255,255,255,0.4)' }} />
          ))}
        </div>
      )}

      <div className="flex flex-col items-center gap-8 px-8 max-w-sm w-full animate-scale"
        key={panelIndex}>

        {/* Card + symbol */}
        <div className="relative">
          {current.cardImageId || current.customImageKey ? (
            <CardImage
              cardImageId={current.cardImageId}
              customImageKey={current.customImageKey}
              label={current.label}
              size="xl" />
          ) : (
            <div className="w-48 h-48 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.15)' }}>
              <span style={{ fontSize: 80 }}>{current.symbol ? SYMBOL_MAP[current.symbol] : '❓'}</span>
            </div>
          )}
          {current.cardImageId || current.customImageKey
            ? <SymbolOverlay symbol={current.symbol} />
            : null}
        </div>

        {/* Label */}
        {current.label && (
          <p className="text-white text-3xl font-bold text-center">{current.label}</p>
        )}

        {/* Next / Done button */}
        <button
          onClick={handleNext}
          className="w-full h-20 rounded-3xl text-2xl font-bold tap-card"
          style={{ background: '#FFFFFF', color: '#2B5EA7' }}>
          {isLast ? 'わかった！' : 'つぎへ →'}
        </button>
      </div>
    </div>
  )
}
