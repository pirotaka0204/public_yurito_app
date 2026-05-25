import { useState, type ReactNode } from 'react'
import { useSettingsStore } from '@/store/settingsStore'

interface Props { children: ReactNode }

export default function PinGate({ children }: Props) {
  const { adminPin, isAdminUnlocked, setAdminUnlocked, setAdminPin } = useSettingsStore()
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  // step 1: enter new PIN, step 2: confirm new PIN
  const [step, setStep] = useState<1 | 2>(1)
  const [firstPin, setFirstPin] = useState('')
  const isSettingPin = !adminPin

  if (isAdminUnlocked) return <>{children}</>

  function handleDigit(d: string) {
    if (input.length < 4) setInput((prev) => prev + d)
  }

  function handleDelete() {
    setInput((prev) => prev.slice(0, -1))
  }

  function handleConfirm() {
    if (isSettingPin) {
      if (step === 1) {
        // Store first PIN and move to confirm step
        setFirstPin(input)
        setInput('')
        setStep(2)
      } else {
        // Compare second input with first PIN
        if (input === firstPin) {
          setAdminPin(input)
          setAdminUnlocked(true)
        } else {
          setError(true)
          setInput('')
          setFirstPin('')
          setStep(1)
          setTimeout(() => setError(false), 800)
        }
      }
    } else {
      // Unlock with existing PIN
      if (input === adminPin) {
        setAdminUnlocked(true)
      } else {
        setError(true)
        setInput('')
        setTimeout(() => setError(false), 800)
      }
    }
  }

  const title = isSettingPin
    ? (step === 1 ? 'あたらしい PIN をきめてね' : 'もういちど にゅうりょく')
    : 'かんりしゃ PIN'

  const buttonLabel = isSettingPin ? (step === 1 ? 'つぎへ' : 'かくにん') : 'はいる'

  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="flex flex-col items-center gap-6 p-8 max-w-xs w-full">
        <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          {title}
        </div>

        {/* PIN dots */}
        <div className="flex gap-4" style={{ opacity: error ? 0.4 : 1, transition: 'opacity 0.2s' }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-5 h-5 rounded-full border-2"
              style={{
                borderColor: 'var(--accent)',
                background: i < input.length ? 'var(--accent)' : 'transparent',
              }} />
          ))}
        </div>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((k) => (
            <button key={k}
              onClick={() => k === '⌫' ? handleDelete() : k ? handleDigit(k) : undefined}
              disabled={!k}
              className="h-16 rounded-2xl text-2xl font-semibold tap-card"
              style={{
                background: k ? '#FFFFFF' : 'transparent',
                color: k === '⌫' ? '#888' : 'var(--text-primary)',
                boxShadow: k ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
              }}>
              {k}
            </button>
          ))}
        </div>

        <button onClick={handleConfirm}
          disabled={input.length < 4}
          className="w-full h-14 rounded-2xl text-xl font-bold tap-card"
          style={{
            background: input.length >= 4 ? 'var(--accent)' : '#DDD',
            color: input.length >= 4 ? '#FFF' : '#999',
          }}>
          {buttonLabel}
        </button>
      </div>
    </div>
  )
}
