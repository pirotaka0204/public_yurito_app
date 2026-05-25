import type { Place, Block } from '@/types/schedule'
import type { ParsedSchedule, ParsedBlock } from '@/types/importJob'
import { generateId } from '@/utils/id'

const COLORS = ['blue', 'green', 'orange', 'purple', 'teal'] as const
const GAKKOU_LIKE = ['授業', '行事', 'がっこう', '学校']
const JINJI_LIKE = ['行事']
const GEKOU_LIKE = ['下校']

function isGakkouLike(label: string) { return GAKKOU_LIKE.some((k) => label.includes(k)) }
function isJinjiLike(label: string) { return JINJI_LIKE.some((k) => label.includes(k)) }
function isGekouLike(label: string) { return GEKOU_LIKE.some((k) => label.trim() === k) }
function isNumericLabel(label: string) { return /^\d[\d,，、\s]*$/.test(label.trim()) }

function makeBlock(label: string, placeId: string, order: number, durationMinutes?: number | null): Block {
  return {
    id: generateId(),
    placeId,
    order,
    label,
    cardImageId: null,
    customImageKey: null,
    durationMinutes: durationMinutes ?? null,
    note: '',
    subLocationId: null,
    steps: [],
  }
}

function makePlace(id: string, label: string, blocks: Block[], scheduleId: string, order: number): Place {
  return {
    id,
    scheduleId,
    order,
    label,
    cardImageId: null,
    customImageKey: null,
    estimatedStart: null,
    estimatedEnd: null,
    subLocations: [],
    blocks,
    color: COLORS[order % COLORS.length],
  }
}

export function buildPlaces(ps: ParsedSchedule, scheduleId: string): Place[] {
  const jinjiPlaces = ps.places.filter((p) => isJinjiLike(p.label))
  const jugyoPlaces = ps.places.filter((p) =>
    isGakkouLike(p.label) && !isJinjiLike(p.label) && !isGekouLike(p.label)
  )
  const numericPlaces = ps.places.filter((p) => isNumericLabel(p.label))
  const otherPlaces = ps.places.filter((p) =>
    !isGakkouLike(p.label) && !isNumericLabel(p.label) && !isGekouLike(p.label)
  )

  const gakkouRawBlocks: ParsedBlock[] = [
    ...jinjiPlaces.flatMap((p) => p.blocks),
    ...jugyoPlaces.flatMap((p) => p.blocks),
    ...numericPlaces.flatMap((p) => p.blocks),
  ].filter((b) => b.label != null && b.label !== '')

  const resultPlaces: Place[] = []
  if (gakkouRawBlocks.length > 0) {
    const placeId = generateId()
    const blocks = gakkouRawBlocks.map((b, i) =>
      makeBlock(b.label!, placeId, i, b.durationMinutes)
    )
    resultPlaces.push(makePlace(placeId, 'がっこう', blocks, scheduleId, 0))
  }

  for (const p of otherPlaces) {
    const placeId = generateId()
    const blocks = p.blocks
      .filter((b) => b.label != null && b.label !== '')
      .map((b, i) => makeBlock(b.label!, placeId, i, b.durationMinutes))
    if (blocks.length === 0) continue
    resultPlaces.push(makePlace(placeId, p.label, blocks, scheduleId, resultPlaces.length))
  }

  return resultPlaces.map((p, i) => ({ ...p, order: i, color: COLORS[i % COLORS.length] }))
}
