import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { progressRepo, scheduleRepo, visualStoryRepo } from '@/db'
import { useScheduleStore } from '@/store/scheduleStore'
import { useSettingsStore } from '@/store/settingsStore'
import { useUIStore } from '@/store/uiStore'
import type { Block, Schedule } from '@/types/schedule'
import type { VisualStory } from '@/types/visualStory'
import CardImage from '@/components/media/CardImage'
import ProgressBar from '@/components/timer/ProgressBar'
import { useCountdown } from '@/hooks/useCountdown'
import { isTemplateApplicableToDate } from '@/utils/weekDates'
import { today } from '@/utils/date'

const COLOR_HEX: Record<string, string> = {
  blue: '#4A9EDB', green: '#5CB85C', orange: '#E87A2A', purple: '#9B59B6', teal: '#1ABC9C'
}

export default function PlaceView() {
  const { scheduleId, placeId } = useParams()
  const navigate = useNavigate()
  const { currentSchedule, currentProgress, setCurrentProgress } = useScheduleStore()
  const { timerEnabled } = useSettingsStore()
  const { openStory } = useUIStore()
  const currentRef = useRef<HTMLDivElement>(null)
  const [activeTemplateName, setActiveTemplateName] = useState<string | null>(null)
  const [storyMap, setStoryMap] = useState<Map<string, VisualStory>>(new Map())

  const place = currentSchedule?.places.find((p) => p.id === placeId)
  const completedIds = currentProgress?.completedBlockIds ?? []

  // Find current (first incomplete) block
  const currentBlockIndex = place?.blocks.findIndex((b) => !completedIds.includes(b.id)) ?? 0
  const currentBlock = place?.blocks[currentBlockIndex] ?? null

  const sortedSubLocations = [...(place?.subLocations ?? [])].sort((a, b) => a.order - b.order)

  // Countdown for current block
  const countdown = useCountdown(timerEnabled ? (currentBlock?.durationMinutes ?? null) : null)

  // Preload stories for this place
  useEffect(() => {
    if (!placeId) return
    visualStoryRepo.getByPlaceId(placeId).then((stories) => {
      setStoryMap(new Map(stories.map((s) => [s.blockId, s])))
    })
  }, [placeId])

  // Auto-scroll to current block
  useEffect(() => {
    currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [currentBlockIndex])

  // Resolve active template name from bindings
  useEffect(() => {
    if (!currentSchedule?.templateBindings?.length) return
    const dateStr = today()
    const applicable = currentSchedule.templateBindings.filter((b) =>
      isTemplateApplicableToDate(b, dateStr)
    )
    if (!applicable.length) return
    const last = applicable[applicable.length - 1]
    scheduleRepo.getById(last.templateId).then((t: Schedule | undefined) => {
      setActiveTemplateName(t?.title ?? null)
    })
  }, [currentSchedule])

  if (!currentSchedule || !place) {
    return <div className="h-full flex items-center justify-center" style={{ color: '#888' }}>よみこみちゅう...</div>
  }

  const allDone = place.blocks.every((b) => completedIds.includes(b.id))
  const color = COLOR_HEX[place.color] ?? '#4A9EDB'

  async function completeBlock(blockId: string) {
    if (!currentProgress) return
    const updated = {
      ...currentProgress,
      completedBlockIds: [...currentProgress.completedBlockIds, blockId],
    }
    await progressRepo.save(updated)
    setCurrentProgress(updated)
  }

  function handleBlockTap(block: Block) {
    const story = storyMap.get(block.id)
    const nav = () => navigate(`/view/${scheduleId}/${placeId}/${block.id}`)
    if (story && !story.seenAt) {
      openStory(story, nav)
    } else {
      nav()
    }
  }

  // All done screen
  if (allDone) {
    const nextPlaceIdx = currentSchedule.places.findIndex((p) => p.id === placeId) + 1
    const nextPlace = currentSchedule.places[nextPlaceIdx]

    return (
      <div className="h-full flex flex-col items-center justify-center gap-8 px-8 animate-scale">
        <div style={{ fontSize: 100 }}>✅</div>
        <p className="text-3xl font-bold text-center" style={{ color: '#3D3D3D' }}>
          {place.label} おわったよ！
        </p>
        {nextPlace ? (
          <div className="flex flex-col items-center gap-4 w-full">
            <p className="text-xl" style={{ color: '#888' }}>つぎは</p>
            <div onClick={() => navigate(`/view/${scheduleId}/${nextPlace.id}`)}
              className="flex flex-col items-center gap-3 p-6 rounded-3xl w-full tap-card"
              style={{ background: `${COLOR_HEX[nextPlace.color] ?? '#4A9EDB'}22`, border: `3px solid ${COLOR_HEX[nextPlace.color] ?? '#4A9EDB'}` }}>
              <CardImage cardImageId={nextPlace.cardImageId} customImageKey={nextPlace.customImageKey}
                label={nextPlace.label} size="lg" />
              <p className="text-2xl font-bold" style={{ color: '#3D3D3D' }}>{nextPlace.label}</p>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-2xl font-bold" style={{ color: '#5CB85C' }}>きょうのよていは ぜんぶおわり！</p>
            <div style={{ fontSize: 60 }} className="mt-4">🌙</div>
          </div>
        )}
        <button onClick={() => navigate(-1)}
          className="mt-4 px-8 py-4 rounded-2xl font-bold tap-card"
          style={{ background: '#F0EDE6', color: '#3D3D3D', fontSize: 18 }}>
          ← もどる
        </button>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col animate-slide-right">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 pt-6 pb-4 flex-shrink-0">
        <button onClick={() => navigate(-1)}
          className="w-14 h-14 rounded-2xl flex items-center justify-center tap-card flex-shrink-0"
          style={{ background: '#FFF', fontSize: 24, border: '2px solid #E0DBD3' }}>
          ←
        </button>
        <CardImage cardImageId={place.cardImageId} customImageKey={place.customImageKey}
          label={place.label} size="sm" />
        <div>
          <h1 className="text-2xl font-bold" style={{ color: '#3D3D3D' }}>{place.label}</h1>
          <p className="text-sm" style={{ color: '#888' }}>
            あと {place.blocks.length - completedIds.filter((id) => place.blocks.some((b) => b.id === id)).length}つ
          </p>
          {activeTemplateName && (
            <span className="text-xs px-2 py-0.5 rounded-full"
              style={{ background: '#9B59B622', color: '#9B59B6', border: '1px solid #9B59B6' }}>
              {activeTemplateName}
            </span>
          )}
        </div>
      </div>

      {/* Current block timer */}
      {timerEnabled && currentBlock?.durationMinutes && (
        <div className="px-6 pb-4 flex-shrink-0">
          <div className="p-4 rounded-2xl" style={{ background: '#FFF', border: `2px solid ${color}` }}>
            <div className="flex justify-between items-center mb-2">
              <p className="text-base font-semibold" style={{ color: '#3D3D3D' }}>
                つぎの よていまで
              </p>
              <p className="text-xl font-bold" style={{ color }}>
                {countdown.remainingMinutes}ふん
              </p>
            </div>
            <ProgressBar percent={countdown.percent} />

            {/* Next activity peek when <20% remaining */}
            {countdown.percent < 20 && place.blocks[currentBlockIndex + 1] && (
              <div className="mt-3 flex items-center gap-3 pt-3" style={{ borderTop: '1px solid #E0DBD3' }}>
                <span className="text-sm" style={{ color: '#888' }}>つぎは:</span>
                <CardImage
                  cardImageId={place.blocks[currentBlockIndex + 1].cardImageId}
                  customImageKey={place.blocks[currentBlockIndex + 1].customImageKey}
                  label={place.blocks[currentBlockIndex + 1].label}
                  size="sm" />
                <span className="text-base font-semibold" style={{ color: '#3D3D3D' }}>
                  {place.blocks[currentBlockIndex + 1].label}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Block timeline */}
      <div className="flex-1 overflow-y-auto px-6 pb-8 space-y-4 scroll-area">
        {/* SubLocation sections */}
        {sortedSubLocations.map((sl) => {
          const slBlocks = place.blocks
            .filter((b) => b.subLocationId === sl.id)
            .sort((a, b) => a.order - b.order)
          return (
            <div key={sl.id}>
              <div className="flex items-center gap-3 mb-2 px-1">
                <CardImage cardImageId={sl.cardImageId} customImageKey={sl.customImageKey}
                  label={sl.label} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold" style={{ color: '#3D3D3D' }}>{sl.label}</p>
                  {sl.hints && sl.hints.length > 0 && (
                    <div className="flex items-center gap-2 mt-1">
                      {sl.hints.map((hint, i) => (
                        <div key={i} className="flex flex-col items-center gap-0.5">
                          <CardImage
                            cardImageId={hint.cardImageId}
                            customImageKey={hint.customImageKey}
                            label={hint.label}
                            size="sm" />
                          <span className="text-xs font-semibold text-center" style={{ color: '#555', maxWidth: 64, lineHeight: 1.2 }}>
                            {hint.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 pl-2" style={{ borderLeft: `3px solid ${color}44` }}>
                {slBlocks.length > 0 ? (
                  slBlocks.map((block) => {
                    const isDone = completedIds.includes(block.id)
                    const isCurrent = block.id === currentBlock?.id
                    const ref = isCurrent ? currentRef : undefined
                    return (
                      <div key={block.id} ref={ref}>
                        <BlockCard block={block} isDone={isDone} isCurrent={isCurrent}
                          accentColor={color} onTap={() => handleBlockTap(block)}
                          onComplete={() => completeBlock(block.id)} />
                      </div>
                    )
                  })
                ) : (
                  <p className="text-sm pl-2" style={{ color: '#AAA' }}>まだかつどうがないよ</p>
                )}
              </div>
            </div>
          )
        })}

        {/* Unassigned blocks */}
        {place.blocks
          .filter((b) => {
            const subLocs = place.subLocations ?? []
            return !b.subLocationId || !subLocs.some((sl) => sl.id === b.subLocationId)
          })
          .sort((a, b) => a.order - b.order)
          .map((block) => {
            const isDone = completedIds.includes(block.id)
            const isCurrent = block.id === currentBlock?.id
            const ref = isCurrent ? currentRef : undefined
            return (
              <div key={block.id} ref={ref}>
                <BlockCard block={block} isDone={isDone} isCurrent={isCurrent}
                  accentColor={color} onTap={() => handleBlockTap(block)}
                  onComplete={() => completeBlock(block.id)} />
              </div>
            )
          })}
      </div>
    </div>
  )
}

function BlockCard({ block, isDone, isCurrent, accentColor, onTap, onComplete }: {
  block: Block
  isDone: boolean
  isCurrent: boolean
  accentColor: string
  onTap: () => void
  onComplete: () => void
}) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl"
      style={{
        background: isDone ? '#F0EDE6' : '#FFF',
        border: isCurrent ? `3px solid ${accentColor}` : '2px solid #E8E4DC',
        opacity: isDone ? 0.7 : 1,
        minHeight: 80,
      }}>

      {/* Left accent bar for current */}
      {isCurrent && (
        <div className="w-1.5 h-full rounded-full flex-shrink-0"
          style={{ background: accentColor, minHeight: 70 }} />
      )}

      <div onClick={onTap} className="flex items-center gap-4 flex-1 tap-card">
        <div className="relative">
          <CardImage cardImageId={block.cardImageId} customImageKey={block.customImageKey}
            label={block.label} size="sm" />
          {isDone && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl"
              style={{ background: 'rgba(168,197,160,0.7)', fontSize: 36 }}>✓</div>
          )}
        </div>
        <p className="text-xl font-bold flex-1" style={{ color: isDone ? '#AAA' : '#3D3D3D' }}>
          {block.label}
        </p>
      </div>

      {/* Complete button */}
      {!isDone && (
        <button onClick={(e) => { e.stopPropagation(); onComplete() }}
          className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 tap-card"
          style={{ background: isCurrent ? accentColor : '#F0EDE6', fontSize: 28 }}>
          ✓
        </button>
      )}
    </div>
  )
}
