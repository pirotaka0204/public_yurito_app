import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, storage, firestoreDb } from '@/lib/firebase'
import { collection, setDoc, doc } from 'firebase/firestore'
import { imageRepo } from '@/db'
import type { StoredImage } from '@/types/schedule'

const MAX_DIMENSION = 1024
const THUMB_DIMENSION = 256
const QUALITY = 0.75

async function resizeBlob(blob: Blob, maxDim: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(blob)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1)
      const w = Math.round(img.width * ratio)
      const h = Math.round(img.height * ratio)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Canvas toBlob failed'))),
        'image/webp',
        QUALITY
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Image load failed'))
    }
    img.src = url
  })
}

function getUid(): string {
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Not authenticated')
  return uid
}

export async function storeImage(file: File): Promise<string> {
  const key = crypto.randomUUID()
  const uid = getUid()

  const [blob, thumbnailBlob] = await Promise.all([
    resizeBlob(file, MAX_DIMENSION),
    resizeBlob(file, THUMB_DIMENSION),
  ])

  const mainRef = ref(storage, `images/${uid}/${key}`)
  const thumbRef = ref(storage, `images/${uid}/${key}_thumb`)

  const [mainSnap, thumbSnap] = await Promise.all([
    uploadBytes(mainRef, blob, { contentType: 'image/webp' }),
    uploadBytes(thumbRef, thumbnailBlob, { contentType: 'image/webp' }),
  ])

  const [url, thumbnailUrl] = await Promise.all([
    getDownloadURL(mainSnap.ref),
    getDownloadURL(thumbSnap.ref),
  ])

  const stored: StoredImage = { key, url, thumbnailUrl, originalName: file.name, createdAt: Date.now() }
  const colRef = collection(firestoreDb, 'users', uid, 'images')
  await setDoc(doc(colRef, key), stored)

  return key
}

export async function getImageURL(key: string): Promise<string | null> {
  const stored = await imageRepo.get(key)
  if (!stored) return null
  return stored.url
}

export async function getThumbnailURL(key: string): Promise<string | null> {
  const stored = await imageRepo.get(key)
  if (!stored) return null
  return stored.thumbnailUrl
}
