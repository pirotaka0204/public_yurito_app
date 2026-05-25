import Dexie, { type Table } from 'dexie'
import { collection, doc, getDoc, getDocs, setDoc, deleteDoc, orderBy, query } from 'firebase/firestore'
import { ref, deleteObject } from 'firebase/storage'
import { auth, firestoreDb, storage } from '@/lib/firebase'
import type { StoredImage } from '@/types/schedule'

// Dexie スキーマ（後方互換保持・アクティブ利用なし）
class YuritoDB extends Dexie {
  images!: Table<StoredImage>

  constructor() {
    super('YuritoDB')
    this.version(1).stores({
      schedules: 'id, date, isTemplate, updatedAt',
      dailyProgress: 'id, scheduleId, date',
      images: 'key, createdAt',
    })
    this.version(2).stores({
      copingCards: 'id, order',
    })
    this.version(3).stores({
      userCards: 'id, createdAt',
    })
    this.version(4).stores({
      subLocationPresets: 'id, createdAt',
    })
  }
}

new YuritoDB()

function getUid(): string {
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Not authenticated')
  return uid
}

// imageRepo は Firestore + Storage で実装
export const imageRepo = {
  get: async (key: string): Promise<StoredImage | undefined> => {
    const uid = getUid()
    const snap = await getDoc(doc(firestoreDb, 'users', uid, 'images', key))
    return snap.exists() ? (snap.data() as StoredImage) : undefined
  },

  save: async (img: StoredImage): Promise<void> => {
    const uid = getUid()
    await setDoc(doc(collection(firestoreDb, 'users', uid, 'images'), img.key), img)
  },

  delete: async (key: string): Promise<void> => {
    const uid = getUid()
    await deleteDoc(doc(firestoreDb, 'users', uid, 'images', key))
    await Promise.allSettled([
      deleteObject(ref(storage, `images/${uid}/${key}`)),
      deleteObject(ref(storage, `images/${uid}/${key}_thumb`)),
    ])
  },

  getAll: async (): Promise<StoredImage[]> => {
    const uid = getUid()
    const q = query(collection(firestoreDb, 'users', uid, 'images'), orderBy('createdAt'))
    const snap = await getDocs(q)
    return snap.docs.map((d) => d.data() as StoredImage)
  },

  estimateUsage: async () => {
    if ('storage' in navigator) {
      return navigator.storage.estimate()
    }
    return { usage: 0, quota: 0 }
  },
}

// Firestore リポジトリを re-export
export {
  scheduleRepo,
  progressRepo,
  userCardRepo,
  copingCardRepo,
  subLocationPresetRepo,
  visualStoryRepo,
  storyJobRepo,
} from '@/db/firestore'
