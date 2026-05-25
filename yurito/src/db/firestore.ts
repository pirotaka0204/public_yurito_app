import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  writeBatch,
  onSnapshot,
  type Unsubscribe,
} from 'firebase/firestore'
import { auth, firestoreDb } from '@/lib/firebase'
import type { Schedule, DailyProgress, SubLocationPreset, TemplateBinding } from '@/types/schedule'
import { generateId } from '@/utils/id'
import { getApplicableDates } from '@/utils/weekDates'
import type { CopingCard } from '@/types/coping'
import type { UserCard } from '@/types/userCard'
import type { ImportJob } from '@/types/importJob'
import type { VisualStory, StoryJob } from '@/types/visualStory'

function getUid(): string {
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Not authenticated')
  return uid
}

const userCol = (sub: string) => collection(firestoreDb, 'users', getUid(), sub)

export const scheduleRepo = {
  getAll: async (): Promise<Schedule[]> => {
    const q = query(userCol('schedules'), orderBy('updatedAt', 'desc'))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as Schedule)
  },

  getByDate: async (date: string): Promise<Schedule | undefined> => {
    const q = query(userCol('schedules'), where('date', '==', date))
    const snap = await getDocs(q)
    return snap.docs[0]?.data() as Schedule | undefined
  },

  getTemplates: async (): Promise<Schedule[]> => {
    const q = query(userCol('schedules'), where('isTemplate', '==', true))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as Schedule)
  },

  getById: async (id: string): Promise<Schedule | undefined> => {
    const snap = await getDoc(doc(userCol('schedules'), id))
    return snap.exists() ? (snap.data() as Schedule) : undefined
  },

  save: (s: Schedule): Promise<void> => setDoc(doc(userCol('schedules'), s.id), s),

  delete: async (id: string): Promise<void> => {
    // クエリで関連する dailyProgress を先に取得
    const progressQ = query(userCol('dailyProgress'), where('scheduleId', '==', id))
    const progressSnap = await getDocs(progressQ)

    // WriteBatch で一括削除
    const batch = writeBatch(firestoreDb)
    batch.delete(doc(userCol('schedules'), id))
    progressSnap.docs.forEach((d) => batch.delete(d.ref))
    await batch.commit()
  },

  applyTemplate: async (
    scheduleId: string,
    templateId: string,
    recurrence: TemplateBinding['recurrence']
  ): Promise<void> => {
    const [template, allSchedules] = await Promise.all([
      scheduleRepo.getById(templateId),
      scheduleRepo.getAll(),
    ])
    if (!template) throw new Error('Template not found')

    const originSchedule = allSchedules.find((s) => s.id === scheduleId)
    if (!originSchedule) throw new Error('Schedule not found')

    // binding が当たる全日付を計算
    const dates = getApplicableDates(recurrence)
    // 起点スケジュールの日付が含まれていなければ先頭に追加
    if (!dates.includes(originSchedule.date)) dates.unshift(originSchedule.date)

    // 既存スケジュールを日付でインデックス（上書き対象を把握）
    const existingByDate = new Map(
      allSchedules.filter((s) => !s.isTemplate).map((s) => [s.date, s])
    )

    function makePlaces(sid: string) {
      return template!.places.map((p) => {
        const newPlaceId = generateId()
        return {
          ...p,
          id: newPlaceId,
          scheduleId: sid,
          blocks: p.blocks.map((b) => ({ ...b, id: generateId(), placeId: newPlaceId })),
          subLocations: p.subLocations.map((sl) => ({ ...sl, id: generateId(), placeId: newPlaceId })),
        }
      })
    }

    const batch = writeBatch(firestoreDb)

    for (const date of dates) {
      const existing = existingByDate.get(date)
      const isOrigin = date === originSchedule.date

      // 起点以外に既存スケジュールがある日はスキップ
      if (existing && !isOrigin) continue

      const sid = existing?.id ?? generateId()
      const newSchedule: Schedule = {
        id: sid,
        title: existing?.title ?? `${date} のよてい`,
        date,
        isTemplate: false,
        places: makePlaces(sid),
        createdAt: existing?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
        metadata: existing?.metadata ?? {},
        templateBindings: [...(existing?.templateBindings ?? []), { templateId, recurrence }],
      }
      batch.set(doc(userCol('schedules'), sid), newSchedule)
    }

    await batch.commit()
  },
}

export const progressRepo = {
  getOrCreate: async (scheduleId: string, date: string): Promise<DailyProgress> => {
    const id = `${scheduleId}-${date}`
    const ref = doc(userCol('dailyProgress'), id)
    const snap = await getDoc(ref)
    if (snap.exists()) return snap.data() as DailyProgress

    const fresh: DailyProgress = {
      id,
      scheduleId,
      date,
      completedBlockIds: [],
      changedBlocks: {},
      seenChangeIds: [],
    }
    await setDoc(ref, fresh)
    return fresh
  },

  save: (p: DailyProgress): Promise<void> => setDoc(doc(userCol('dailyProgress'), p.id), p),
}

export const userCardRepo = {
  getAll: async (): Promise<UserCard[]> => {
    const q = query(userCol('userCards'), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as UserCard)
  },

  save: (card: UserCard): Promise<void> => setDoc(doc(userCol('userCards'), card.id), card),

  delete: (id: string): Promise<void> => deleteDoc(doc(userCol('userCards'), id)),
}

export const copingCardRepo = {
  getAll: async (): Promise<CopingCard[]> => {
    const q = query(userCol('copingCards'), orderBy('order'))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as CopingCard)
  },

  saveAll: async (cards: CopingCard[]): Promise<void> => {
    // 既存の全ドキュメント ID を取得
    const existing = await getDocs(userCol('copingCards'))

    // WriteBatch で旧データ削除 + 新データ書き込みを一括実行
    const batch = writeBatch(firestoreDb)

    // 旧データ全削除
    existing.docs.forEach((d) => batch.delete(d.ref))

    // 新データ書き込み
    cards.forEach((card) => {
      batch.set(doc(userCol('copingCards'), card.id), card)
    })

    await batch.commit()
  },
}

export const subLocationPresetRepo = {
  getAll: async (): Promise<SubLocationPreset[]> => {
    const q = query(userCol('subLocationPresets'), orderBy('createdAt'))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as SubLocationPreset)
  },

  save: (p: SubLocationPreset): Promise<void> =>
    setDoc(doc(userCol('subLocationPresets'), p.id), p),

  delete: (id: string): Promise<void> =>
    deleteDoc(doc(userCol('subLocationPresets'), id)),
}

export const importJobRepo = {
  create: (job: ImportJob): Promise<void> =>
    setDoc(doc(userCol('importJobs'), job.id), job),

  watchJobs: (cb: (jobs: ImportJob[]) => void): Unsubscribe => {
    const q = query(
      userCol('importJobs'),
      where('status', 'in', ['pending', 'processing', 'done'])
    )
    return onSnapshot(
      q,
      (snap) => { cb(snap.docs.map((d) => d.data() as ImportJob)) },
      (err) => { console.error('[watchJobs] onSnapshot error:', err.code, err.message) }
    )
  },

  onJobUpdate: (jobId: string, cb: (job: ImportJob | null) => void): Unsubscribe =>
    onSnapshot(doc(userCol('importJobs'), jobId), (snap) =>
      cb(snap.exists() ? (snap.data() as ImportJob) : null)
    ),

  delete: (id: string): Promise<void> => deleteDoc(doc(userCol('importJobs'), id)),
}

export const visualStoryRepo = {
  getByPlaceId: async (placeId: string): Promise<VisualStory[]> => {
    const q = query(userCol('visualStories'), where('placeId', '==', placeId))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as VisualStory)
  },

  getByBlockId: async (blockId: string): Promise<VisualStory | undefined> => {
    const q = query(userCol('visualStories'), where('blockId', '==', blockId))
    const snap = await getDocs(q)
    return snap.docs[0]?.data() as VisualStory | undefined
  },

  save: (s: VisualStory): Promise<void> =>
    setDoc(doc(userCol('visualStories'), s.id), s),

  markSeen: (id: string): Promise<void> =>
    setDoc(doc(userCol('visualStories'), id), { seenAt: Date.now() }, { merge: true }),

  delete: (id: string): Promise<void> =>
    deleteDoc(doc(userCol('visualStories'), id)),
}

export const storyJobRepo = {
  create: (job: StoryJob): Promise<void> =>
    setDoc(doc(userCol('storyJobs'), job.id), job),

  onJobUpdate: (jobId: string, cb: (job: StoryJob | null) => void): Unsubscribe =>
    onSnapshot(doc(userCol('storyJobs'), jobId), (snap) =>
      cb(snap.exists() ? (snap.data() as StoryJob) : null)
    ),

  delete: (id: string): Promise<void> =>
    deleteDoc(doc(userCol('storyJobs'), id)),
}
