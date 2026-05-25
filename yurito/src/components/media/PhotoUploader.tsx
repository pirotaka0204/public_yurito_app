import { useRef } from 'react'
import { storeImage } from '@/services/imageService'

interface Props {
  onUploaded: (key: string) => void
  capture?: boolean
  children?: React.ReactNode
}

export default function PhotoUploader({ onUploaded, capture = false, children }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const key = await storeImage(file)
    onUploaded(key)
    e.target.value = ''
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*"
        {...(capture ? { capture: 'environment' } : {})}
        onChange={handleChange} className="hidden" />
      <div onClick={() => inputRef.current?.click()}>{children}</div>
    </>
  )
}
