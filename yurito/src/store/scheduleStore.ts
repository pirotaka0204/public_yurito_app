import { create } from 'zustand'
import type { Schedule, DailyProgress } from '@/types/schedule'

interface ScheduleStore {
  currentSchedule: Schedule | null
  currentProgress: DailyProgress | null
  selectedPlaceId: string | null
  selectedBlockId: string | null
  setCurrentSchedule: (s: Schedule | null) => void
  setCurrentProgress: (p: DailyProgress | null) => void
  setSelectedPlaceId: (id: string | null) => void
  setSelectedBlockId: (id: string | null) => void
}

export const useScheduleStore = create<ScheduleStore>((set) => ({
  currentSchedule: null,
  currentProgress: null,
  selectedPlaceId: null,
  selectedBlockId: null,
  setCurrentSchedule: (s) => set({ currentSchedule: s }),
  setCurrentProgress: (p) => set({ currentProgress: p }),
  setSelectedPlaceId: (id) => set({ selectedPlaceId: id }),
  setSelectedBlockId: (id) => set({ selectedBlockId: id }),
}))
