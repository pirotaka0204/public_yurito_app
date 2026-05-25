import { useNavigate } from 'react-router-dom'
import { useSettingsStore } from '@/store/settingsStore'

// Hidden admin access - triple tap on top-left corner
export default function AdminAccessButton() {
  const navigate = useNavigate()
  const { setAdminUnlocked } = useSettingsStore()

  let tapCount = 0
  let tapTimer: ReturnType<typeof setTimeout>

  function handleTap() {
    tapCount++
    clearTimeout(tapTimer)
    tapTimer = setTimeout(() => { tapCount = 0 }, 1500)
    if (tapCount >= 5) {
      tapCount = 0
      setAdminUnlocked(false) // require PIN re-entry
      navigate('/admin')
    }
  }

  return (
    <div onClick={handleTap}
      style={{ position: 'absolute', top: 0, left: 0, width: 60, height: 60, zIndex: 10 }} />
  )
}
