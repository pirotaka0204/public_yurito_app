import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useScheduleStore } from '@/store/scheduleStore'
import { useUIStore } from '@/store/uiStore'
import { progressRepo, visualStoryRepo } from '@/db'
import type { VisualStory } from '@/types/visualStory'
import CardImage from '@/components/media/CardImage'
import RewardTimer from '@/pages/viewer/RewardTimer'

export default function ActivityDetail() {
  const { placeId, blockId } = useParams()
  const navigate = useNavigate()
  const { currentSchedule, currentProgress, setCurrentProgress } = useScheduleStore()
  const { openStory } = useUIStore()
  const [story, setStory] = useState<VisualStory | null>(null)
  const [rewardOpen, setRewardOpen] = useState(false)

  const place = currentSchedule?.places.find((p) => p.id === placeId)
  const block = place?.blocks.find((b) => b.id === blockId)

  if (!block || !place) {
    return <div className="h-full flex items-center justify-center" style={{ color: '#888' }}>みつかりません</div>
  }

  const isDone = currentProgress?.completedBlockIds.includes(block.id) ?? false

  useEffect(() => {
    if (!blockId) return
    visualStoryRepo.getByBlockId(blockId).then((s) => {
      setStory(s ?? null)
    })
  }, [blockId])

  async function handleComplete() {
    if (!currentProgress || isDone) return
    const updated = {
      ...currentProgress,
      completedBlockIds: [...currentProgress.completedBlockIds, block!.id],
    }
    await progressRepo.save(updated)
    setCurrentProgress(updated)
    navigate(-1)
  }

  return (
    <div className="h-full flex flex-col animate-slide-right">
      {/* Back button */}
      <div className="px-6 pt-6 pb-4 flex-shrink-0">
        <button onClick={() => navigate(-1)}
          className="w-14 h-14 rounded-2xl flex items-center justify-center tap-card"
          style={{ background: '#FFF', fontSize: 24, border: '2px solid #E0DBD3' }}>
          ←
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto px-6 pb-8 scroll-area">
        <div className="flex flex-col items-center gap-6">
          {/* Large image */}
          <div className="relative">
            <CardImage
              cardImageId={block.cardImageId}
              customImageKey={block.customImageKey}
              label={block.label}
              size="xl"
              thumbnail={false}
            />
            {isDone && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl"
                style={{ background: 'rgba(168,197,160,0.6)', fontSize: 80 }}>✓</div>
            )}
          </div>

          {/* Label with story button */}
          <div className="flex items-center gap-2 justify-center">
            <h1 className="text-4xl font-bold text-center" style={{ color: '#3D3D3D' }}>
              {block.label}
            </h1>
            {story && (
              <button onClick={() => openStory(story)}
                className="tap-card flex items-center gap-1 flex-shrink-0"
                style={{
                  background: '#FFF',
                  border: '2px solid #2B5EA7',
                  borderRadius: 20,
                  padding: '6px 12px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                }}>
                <span style={{ fontSize: 18 }}>📖</span>
                <span className="text-sm font-bold" style={{ color: '#2B5EA7' }}>へんこうりゆう</span>
              </button>
            )}
          </div>

          {/* Steps if any */}
          {block.steps.length > 0 && (
            <div className="w-full space-y-3">
              <p className="text-lg font-semibold" style={{ color: '#888' }}>てじゅん</p>
              {block.steps.map((step, i) => (
                <div key={step.id} className="flex items-center gap-4 p-4 rounded-2xl"
                  style={{ background: '#FFF', border: '2px solid #E8E4DC' }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-lg font-bold"
                    style={{ background: '#F0EDE6', color: '#3D3D3D' }}>
                    {i + 1}
                  </div>
                  <CardImage cardImageId={step.cardImageId} customImageKey={step.customImageKey}
                    label={step.label} size="sm" />
                  <p className="text-xl font-semibold" style={{ color: '#3D3D3D' }}>{step.label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Duration */}
          {block.durationMinutes && (
            <p className="text-xl" style={{ color: '#888' }}>
              やく {block.durationMinutes}ふん
            </p>
          )}

          {/* Complete button */}
          {!isDone ? (
            <button onClick={handleComplete}
              className="w-full h-20 rounded-3xl text-2xl font-bold tap-card mt-4"
              style={{ background: '#5CB85C', color: '#FFF' }}>
              おわった！ ✓
            </button>
          ) : (
            <div className="w-full h-20 rounded-3xl flex items-center justify-center mt-4"
              style={{ background: '#E8F5E9', border: '2px solid #5CB85C' }}>
              <span className="text-2xl font-bold" style={{ color: '#5CB85C' }}>✓ おわった！</span>
            </div>
          )}

          {/* ごほうびタイマー */}
          <button onClick={() => setRewardOpen(true)}
            className="w-full py-5 rounded-3xl tap-card flex flex-col items-center gap-1"
            style={{ background: '#FFF', border: '2.5px solid #5CB85C' }}>
            <span style={{ fontSize: 28 }}>⏱️</span>
            <span className="text-base font-bold" style={{ color: '#5CB85C' }}>ごほうびタイマー</span>
            <span className="text-xs" style={{ color: '#AAA' }}>よくできたら、すきなじかんをえらんでね</span>
          </button>
        </div>
      </div>

      {rewardOpen && <RewardTimer onClose={() => setRewardOpen(false)} placeLabel={place.label} />}
    </div>
  )
}
