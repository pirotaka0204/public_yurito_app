import type { CardLibraryItem } from '@/types/schedule'

// Built-in card library - extend this list with actual webp assets
export const CARD_LIBRARY: CardLibraryItem[] = [
  // Places
  { id: 'place-home', category: 'places', label: 'いえ', filename: '/card-library/places/home.svg', tags: ['いえ', 'うち'] },
  { id: 'place-school', category: 'places', label: 'がっこう', filename: '/card-library/places/school.svg', tags: ['がっこう'] },
  { id: 'place-dayservice', category: 'places', label: 'デイ', filename: '/card-library/places/dayservice.svg', tags: ['デイ', 'デイサービス'] },
  { id: 'place-park', category: 'places', label: 'こうえん', filename: '/card-library/places/park.svg', tags: ['こうえん'] },
  // Daily activities
  { id: 'daily-wake', category: 'daily', label: 'おきる', filename: '/card-library/daily/wake.svg', tags: ['おきる', 'きしょう'] },
  { id: 'daily-breakfast', category: 'daily', label: 'あさごはん', filename: '/card-library/daily/breakfast.svg', tags: ['あさごはん', 'しょくじ'] },
  { id: 'daily-lunch', category: 'daily', label: 'ひるごはん', filename: '/card-library/daily/lunch.svg', tags: ['ひるごはん'] },
  { id: 'daily-dinner', category: 'daily', label: 'ばんごはん', filename: '/card-library/daily/dinner.svg', tags: ['ばんごはん'] },
  { id: 'daily-dress', category: 'daily', label: 'きがえ', filename: '/card-library/daily/dress.svg', tags: ['きがえ'] },
  { id: 'daily-toilet', category: 'daily', label: 'トイレ', filename: '/card-library/daily/toilet.svg', tags: ['トイレ'] },
  { id: 'daily-teeth', category: 'daily', label: 'はみがき', filename: '/card-library/daily/teeth.svg', tags: ['はみがき'] },
  { id: 'daily-bath', category: 'daily', label: 'おふろ', filename: '/card-library/daily/bath.svg', tags: ['おふろ'] },
  { id: 'daily-sleep', category: 'daily', label: 'ねる', filename: '/card-library/daily/sleep.svg', tags: ['ねる', 'しゅうしん'] },
  { id: 'daily-study', category: 'daily', label: 'べんきょう', filename: '/card-library/daily/study.svg', tags: ['べんきょう'] },
  { id: 'daily-gym', category: 'daily', label: 'たいいく', filename: '/card-library/daily/gym.svg', tags: ['たいいく', 'うんどう'] },
  { id: 'daily-music', category: 'daily', label: 'おんがく', filename: '/card-library/daily/music.svg', tags: ['おんがく'] },
  { id: 'daily-play', category: 'daily', label: 'あそぶ', filename: '/card-library/daily/play.svg', tags: ['あそぶ'] },
  { id: 'daily-outside', category: 'daily', label: 'そとあそび', filename: '/card-library/daily/outside.svg', tags: ['そとあそび'] },
  // Emotions / reasons for change
  { id: 'emotion-rain', category: 'emotions', label: 'あめ', filename: '/card-library/emotions/rain.svg', tags: ['あめ', 'てんき'] },
  { id: 'emotion-sick', category: 'emotions', label: 'びょうき', filename: '/card-library/emotions/sick.svg', tags: ['びょうき'] },
  { id: 'emotion-nosensei', category: 'emotions', label: 'せんせいいない', filename: '/card-library/emotions/nosensei.svg', tags: ['せんせい'] },
  { id: 'emotion-construction', category: 'emotions', label: 'こうじちゅう', filename: '/card-library/emotions/construction.svg', tags: ['こうじ'] },
  { id: 'emotion-cancel', category: 'emotions', label: 'おやすみ', filename: '/card-library/emotions/cancel.svg', tags: ['おやすみ', 'キャンセル'] },
]

export function getCardById(id: string): CardLibraryItem | undefined {
  return CARD_LIBRARY.find((c) => c.id === id)
}

export function searchCards(query: string, category?: CardLibraryItem['category']): CardLibraryItem[] {
  const q = query.toLowerCase()
  return CARD_LIBRARY.filter((c) => {
    const matchCat = category ? c.category === category : true
    const matchQuery = q === '' || c.label.includes(q) || c.tags.some((t) => t.includes(q))
    return matchCat && matchQuery
  })
}
