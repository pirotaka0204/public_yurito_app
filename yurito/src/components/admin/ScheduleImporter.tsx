import { useState, useRef, useEffect } from 'react'
import { ref, uploadBytes } from 'firebase/storage'
import { storage, auth } from '@/lib/firebase'
import { importJobRepo } from '@/db/firestore'
import { generateId } from '@/utils/id'

interface Props {
  date: string
  onCancel: () => void
}

type Step = 'select' | 'preview' | 'uploading' | 'submitted' | 'error'

export default function ScheduleImporter({ date, onCancel }: Props) {
  const [step, setStep] = useState<Step>('select')
  const [imageUrl, setImageUrl] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setImageUrl(reader.result as string)
      setStep('preview')
    }
    reader.readAsDataURL(file)
  }

  async function resizeToJpeg(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const MAX = 1024
        const scale = Math.min(1, MAX / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = () => reject(new Error('画像の読み込みに失敗しました'))
      img.src = url
    })
  }

  async function uploadImage(dataUrl: string, jobId: string): Promise<string> {
    const uid = auth.currentUser!.uid
    const path = `importImages/${uid}/${jobId}.jpg`
    const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '')
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const storageRef = ref(storage, path)
    await uploadBytes(storageRef, bytes, { contentType: 'image/jpeg' })
    return path
  }

  async function handleParse() {
    setStep('uploading')
    try {
      const resized = await resizeToJpeg(imageUrl)
      const jobId = generateId()
      const imagePath = await uploadImage(resized, jobId)
      await importJobRepo.create({
        id: jobId,
        status: 'pending',
        imagePath,
        date,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      setStep('submitted')
      setTimeout(() => onCancel(), 10000)
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '送信に失敗しました')
      setStep('error')
    }
  }

  // submitted 後の自動カウントダウン表示用
  const [countdown, setCountdown] = useState(10)
  useEffect(() => {
    if (step !== 'submitted') return
    setCountdown(10)
    const id = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(id); return 0 }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [step])

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#F5F0E8' }}>
      <div className="flex items-center gap-3 px-4 py-4 flex-shrink-0" style={{ borderBottom: '1px solid #E8E4DC' }}>
        <button
          onClick={onCancel}
          className="tap-card px-3 py-2 rounded-xl text-sm font-semibold"
          style={{ color: '#888', background: '#F0EDE6' }}
        >
          ← もどる
        </button>
        <h2 className="font-bold text-base" style={{ color: '#3D3D3D' }}>時間割インポート</h2>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-6 gap-6">
        {step === 'select' && (
          <>
            <p className="text-center text-sm" style={{ color: '#888' }}>
              学校の時間割や予定表の写真を選んでください
            </p>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFile}
            />
            <button
              onClick={() => inputRef.current?.click()}
              className="w-full h-32 rounded-3xl text-lg font-bold tap-card flex flex-col items-center justify-center gap-2"
              style={{ background: '#FFF', border: '2px dashed #E0DBD3', color: '#3D3D3D' }}
            >
              <span className="text-4xl">📷</span>
              <span>写真をえらぶ</span>
            </button>
          </>
        )}

        {step === 'preview' && (
          <>
            <img
              src={imageUrl}
              alt="選択した画像"
              className="max-w-full max-h-64 rounded-2xl object-contain"
              style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.1)' }}
            />
            <div className="w-full flex flex-col gap-3">
              <button
                onClick={handleParse}
                className="w-full h-14 rounded-2xl text-base font-bold tap-card"
                style={{ background: '#E87A2A', color: '#FFF' }}
              >
                よみこむ
              </button>
              <button
                onClick={() => setStep('select')}
                className="w-full h-12 rounded-2xl text-sm font-semibold tap-card"
                style={{ background: '#F0EDE6', color: '#3D3D3D' }}
              >
                写真を選びなおす
              </button>
            </div>
          </>
        )}

        {step === 'uploading' && (
          <div className="flex flex-col items-center gap-6 w-full">
            <div className="w-14 h-14 border-4 border-orange-300 border-t-orange-500 rounded-full animate-spin" />
            <div className="text-center space-y-2">
              <p className="text-base font-semibold" style={{ color: '#3D3D3D' }}>送信しています...</p>
              <p className="text-xs" style={{ color: '#AAA' }}>しばらくお待ちください</p>
            </div>
          </div>
        )}

        {step === 'submitted' && (
          <div className="flex flex-col items-center gap-6 text-center w-full">
            <span className="text-6xl">✅</span>
            <div className="space-y-2">
              <p className="text-lg font-bold" style={{ color: '#2D7A2D' }}>受け付けました</p>
              <p className="text-sm" style={{ color: '#555' }}>
                AIが解析中です。数分後に「よていリスト」に通知が届きます。
              </p>
            </div>
            <button
              onClick={onCancel}
              className="w-full h-14 rounded-2xl text-base font-bold tap-card"
              style={{ background: '#E87A2A', color: '#FFF' }}
            >
              よていリストにもどる（{countdown}秒）
            </button>
          </div>
        )}

        {step === 'error' && (
          <div className="flex flex-col items-center gap-6 text-center">
            <span className="text-5xl">😢</span>
            <p className="text-base font-semibold" style={{ color: '#CC4444' }}>{errorMsg}</p>
            <button
              onClick={() => setStep('select')}
              className="w-full h-14 rounded-2xl text-base font-bold tap-card"
              style={{ background: '#E87A2A', color: '#FFF' }}
            >
              もう一度試す
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
