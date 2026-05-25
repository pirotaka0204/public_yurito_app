import { useState, useEffect } from 'react'
import { getCardById } from '@/utils/cardLibrary'
import { getThumbnailURL, getImageURL } from '@/services/imageService'

interface Props {
  cardImageId?: string | null
  customImageKey?: string | null
  label?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  thumbnail?: boolean
  className?: string
}

const sizes = { sm: 64, md: 96, lg: 140, xl: 200 }

export default function CardImage({ cardImageId, customImageKey, label, size = 'md', thumbnail = true, className = '' }: Props) {
  const [customUrl, setCustomUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const px = sizes[size]

  useEffect(() => {
    if (!customImageKey) { setCustomUrl(null); return }
    setLoading(true)
    const fn = thumbnail ? getThumbnailURL : getImageURL
    fn(customImageKey).then((url) => {
      setCustomUrl(url)
      setLoading(false)
    })
  }, [customImageKey, thumbnail])

  if (loading) {
    return <div className={`skeleton ${className}`} style={{ width: px, height: px, borderRadius: 16 }} />
  }

  if (customUrl) {
    return (
      <img src={customUrl} alt={label ?? ''} loading="lazy"
        className={className}
        style={{ width: px, height: px, objectFit: 'cover', borderRadius: 16 }} />
    )
  }

  if (cardImageId) {
    const card = getCardById(cardImageId)
    if (card) {
      return (
        <img src={card.filename} alt={card.label}
          className={className}
          style={{ width: px, height: px, objectFit: 'contain', borderRadius: 16 }}
          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/card-library/placeholder.svg' }} />
      )
    }
  }

  // Fallback
  return (
    <div className={`skeleton ${className}`} style={{ width: px, height: px, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: px * 0.5 }}>📷</span>
    </div>
  )
}
