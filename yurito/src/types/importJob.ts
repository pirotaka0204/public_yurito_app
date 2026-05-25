export interface ImportJob {
  id: string
  status: 'pending' | 'processing' | 'done' | 'error'
  imagePath: string   // Firebase Storage パス: importImages/{uid}/{jobId}.jpg
  date: string        // YYYY-MM-DD（基準日）
  createdAt: number
  updatedAt: number
  schedules?: ParsedSchedule[]
  error?: string
}

export interface ParsedBlock {
  label: string | null
  durationMinutes?: number | null
}

export interface ParsedPlace {
  label: string
  blocks: ParsedBlock[]
}

export interface ParsedSchedule {
  date: string
  title: string
  places: ParsedPlace[]
}
