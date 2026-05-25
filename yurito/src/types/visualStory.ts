export type VisualSymbol = 'cross' | 'check' | 'arrow' | 'rain' | 'sun' | 'cloud' | 'question'

export interface VisualPanel {
  order: number
  cardImageId: string | null
  customImageKey: string | null
  label: string
  symbol: VisualSymbol | null
}

export interface VisualStory {
  id: string
  blockId: string
  placeId: string
  sourceText: string
  panels: VisualPanel[]
  createdAt: number
  seenAt: number | null
}

export interface StoryJob {
  id: string
  sourceText: string
  blockLabel: string
  blockId: string
  placeId: string
  cardList: { id: string; label: string }[]
  status: 'pending' | 'processing' | 'done' | 'error'
  panels?: VisualPanel[]
  error?: string
  createdAt: number
  updatedAt: number
}
