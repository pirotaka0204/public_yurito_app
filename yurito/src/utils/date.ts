export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formatTime(hhmm: string): string {
  return hhmm
}

export function minutesToMs(minutes: number): number {
  return minutes * 60 * 1000
}
