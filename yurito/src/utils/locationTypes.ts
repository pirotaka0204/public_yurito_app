import type { LocationType } from '@/types/userCard'

export const LOCATION_LABELS: Record<LocationType, string> = {
  school: 'がっこう',
  home: 'いえ',
  day: 'デイ',
  outside: 'そと',
}

export function getLocationType(placeLabel: string): LocationType {
  const s = placeLabel
  if (s.includes('がっこう') || s.includes('学校')) return 'school'
  if (s.includes('デイ') || s.includes('でい')) return 'day'
  if (s.includes('こうえん') || s.includes('そと') || s.includes('外')) return 'outside'
  return 'home'
}

export function isCardAvailableAt(
  availableAt: LocationType[] | undefined,
  current: LocationType | null,
): boolean {
  if (!current || !availableAt || availableAt.length === 0) return true
  return availableAt.includes(current)
}
