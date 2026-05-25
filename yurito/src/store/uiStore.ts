import { create } from 'zustand'
import type { ChangedBlock } from '@/types/schedule'
import type { VisualStory } from '@/types/visualStory'

interface PendingChange {
  blockId: string
  blockLabel: string
  change: ChangedBlock
}

interface UIStore {
  pendingChanges: PendingChange[]
  isChangeAlertOpen: boolean
  currentChangeIndex: number
  addPendingChanges: (changes: PendingChange[]) => void
  acknowledgeCurrentChange: () => void
  clearChanges: () => void
  pendingStory: VisualStory | null
  isStoryViewerOpen: boolean
  pendingNavigation: (() => void) | null
  openStory: (story: VisualStory, afterNav?: () => void) => void
  closeStory: () => void
}

export const useUIStore = create<UIStore>((set, get) => ({
  pendingChanges: [],
  isChangeAlertOpen: false,
  currentChangeIndex: 0,
  addPendingChanges: (changes) => set({
    pendingChanges: changes,
    isChangeAlertOpen: changes.length > 0,
    currentChangeIndex: 0,
  }),
  acknowledgeCurrentChange: () => {
    const { currentChangeIndex, pendingChanges } = get()
    const next = currentChangeIndex + 1
    if (next >= pendingChanges.length) {
      set({ isChangeAlertOpen: false, pendingChanges: [], currentChangeIndex: 0 })
    } else {
      set({ currentChangeIndex: next })
    }
  },
  clearChanges: () => set({ pendingChanges: [], isChangeAlertOpen: false, currentChangeIndex: 0 }),
  pendingStory: null,
  isStoryViewerOpen: false,
  pendingNavigation: null,
  openStory: (story, afterNav) => set({
    pendingStory: story,
    isStoryViewerOpen: true,
    pendingNavigation: afterNav ?? null,
  }),
  closeStory: () => {
    const { pendingNavigation } = get()
    set({ pendingStory: null, isStoryViewerOpen: false, pendingNavigation: null })
    pendingNavigation?.()
  },
}))
