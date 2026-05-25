export type LocationType = 'school' | 'home' | 'day' | 'outside'

export interface UserCard {
  id: string
  label: string
  imageKey: string
  category?: 'place' | 'activity'   // 未設定の既存カードは 'activity' 扱い
  url?: string | null                // ばしょカード用（任意）
  note?: string | null               // 補足メモ（任意）
  availableAt?: LocationType[]        // undefined or [] = どこでも表示（後方互換）
  createdAt: number
}
