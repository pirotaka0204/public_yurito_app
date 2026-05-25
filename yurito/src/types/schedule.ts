export interface TemplateBinding {
  templateId: string
  recurrence: {
    type: 'weekly' | 'interval' | 'dateRange'
    daysOfWeek?: number[]   // 0=Sun, 1=Mon ... 6=Sat
    startDate?: string      // "YYYY-MM-DD"
    endDate?: string        // "YYYY-MM-DD"
    intervalDays?: number
  }
}

export interface Schedule {
  id: string
  title: string
  date: string            // "YYYY-MM-DD"
  isTemplate: boolean
  places: Place[]
  createdAt: number
  updatedAt: number
  metadata: Record<string, unknown>
  templateBindings?: TemplateBinding[]
}

export interface Hint {
  cardImageId: string | null
  customImageKey: string | null
  label: string
}

export interface SubLocation {
  id: string
  placeId: string
  order: number
  label: string
  cardImageId: string | null
  customImageKey: string | null
  hints: Hint[]
}

export interface Place {
  id: string
  scheduleId: string
  order: number
  label: string
  cardImageId: string | null
  customImageKey: string | null
  estimatedStart: string | null  // "HH:MM"
  estimatedEnd: string | null
  subLocations: SubLocation[]   // 中間の場所（任意）
  blocks: Block[]
  color: PlaceColor
}

export type PlaceColor = 'blue' | 'green' | 'orange' | 'purple' | 'teal'

export interface Block {
  id: string
  placeId: string
  order: number
  label: string
  cardImageId: string | null
  customImageKey: string | null
  durationMinutes: number | null
  note: string
  subLocationId: string | null
  steps: Step[]
}

export interface Step {
  id: string
  blockId: string
  order: number
  label: string
  cardImageId: string | null
  customImageKey: string | null
}

// Daily progress - separate from Schedule so templates stay clean
export interface DailyProgress {
  id: string                  // `${scheduleId}-${date}`
  scheduleId: string
  date: string                // "YYYY-MM-DD"
  completedBlockIds: string[]
  changedBlocks: Record<string, ChangedBlock>
  seenChangeIds: string[]     // change notifications already shown to child
}

export interface ChangedBlock {
  originalLabel: string
  originalCardImageId: string | null
  newLabel: string
  newCardImageId: string | null
  newCustomImageKey: string | null
  changeNote: string
  changeReasonCardId: string | null  // picture card for "why"
  changedAt: number
  acknowledged: boolean
}

export interface StoredImage {
  key: string
  url: string
  thumbnailUrl: string
  originalName: string
  createdAt: number
}

export interface CardLibraryItem {
  id: string
  category: 'daily' | 'places' | 'emotions' | 'people' | 'food'
  label: string
  filename: string            // "/card-library/daily/toilet.webp"
  tags: string[]
}

export interface SubLocationPreset {
  id: string
  label: string
  cardImageId: string | null
  customImageKey: string | null
  hints: Hint[]
  createdAt: number
}
