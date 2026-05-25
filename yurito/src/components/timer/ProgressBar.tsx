interface Props {
  percent: number  // 0-100
  className?: string
}

// Color shifts green → yellow → orange → red as time runs out
function barColor(pct: number): string {
  if (pct > 60) return '#6BCC6B'
  if (pct > 30) return '#FFD166'
  if (pct > 10) return '#FF9A3C'
  return '#FF6B6B'
}

export default function ProgressBar({ percent, className = '' }: Props) {
  const clamped = Math.max(0, Math.min(100, percent))
  return (
    <div className={`rounded-full overflow-hidden ${className}`}
      style={{ height: 12, background: '#E8E4DC' }}>
      <div style={{
        height: '100%',
        width: `${clamped}%`,
        background: barColor(clamped),
        borderRadius: 'inherit',
        transition: 'width 60s linear, background 1s ease',
      }} />
    </div>
  )
}
