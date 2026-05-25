import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsStore {
  adminPin: string | null
  isAdminUnlocked: boolean
  fontScale: number
  timerEnabled: boolean
  setAdminPin: (pin: string) => void
  setAdminUnlocked: (v: boolean) => void
  setFontScale: (scale: number) => void
  setTimerEnabled: (v: boolean) => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      adminPin: null,
      isAdminUnlocked: false,
      fontScale: 1,
      timerEnabled: true,
      setAdminPin: (pin) => set({ adminPin: pin }),
      setAdminUnlocked: (v) => set({ isAdminUnlocked: v }),
      setFontScale: (scale) => set({ fontScale: scale }),
      setTimerEnabled: (v) => set({ timerEnabled: v }),
    }),
    { name: 'yurito-settings' }
  )
)
