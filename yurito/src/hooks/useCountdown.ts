import { useState, useEffect, useRef } from 'react'

interface CountdownResult {
  remainingMs: number
  remainingMinutes: number
  percent: number  // 100 = full time left, 0 = expired
  isExpired: boolean
}

// Uses Date-based calculation (not interval counting) for accuracy
// Updates every 60s to avoid fixation on changing numbers
export function useCountdown(durationMinutes: number | null): CountdownResult {
  const endTimeRef = useRef<number | null>(null)
  const [remainingMs, setRemainingMs] = useState<number>(0)

  const totalMs = durationMinutes ? durationMinutes * 60 * 1000 : 0

  useEffect(() => {
    if (!durationMinutes) { setRemainingMs(0); return }
    endTimeRef.current = Date.now() + totalMs
    setRemainingMs(totalMs)

    const tick = () => {
      if (!endTimeRef.current) return
      setRemainingMs(Math.max(0, endTimeRef.current - Date.now()))
    }

    // 60s interval (minute-level update to avoid fixation)
    const interval = setInterval(tick, 60_000)

    // Re-sync when tab becomes visible again
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [durationMinutes, totalMs])

  const percent = totalMs > 0 ? Math.round((remainingMs / totalMs) * 100) : 100
  const remainingMinutes = Math.ceil(remainingMs / 60_000)

  return {
    remainingMs,
    remainingMinutes,
    percent,
    isExpired: remainingMs <= 0 && totalMs > 0,
  }
}
