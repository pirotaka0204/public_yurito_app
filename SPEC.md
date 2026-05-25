# ゆりとアプリ 仕様書

**日本語** | [English](./SPEC.en.md)

> 自閉症スペクトラム障害（ASD）の子ども向け視覚スケジュールアプリ

---

## 1. アプリの目的

- 子どもが一日の見通しを持てるよう、視覚的にスケジュールを提示する
- 予定の変更があったとき、事前に「変更通知」を見せてパニックを防ぐ
- 困ったとき・崩れたときに、何がほしいか・何を求めているかをカードで確認できる

**主なユーザー:**
- **管理者（親・先生）:** スケジュールを作成・編集する
- **子ども:** 視覚スケジュールを見て、活動をこなしていく

---

## 2. 技術スタック

| 項目 | 技術 |
|------|------|
| フレームワーク | React 19 + Vite 8 + TypeScript（strict） |
| スタイリング | Tailwind CSS v4（@tailwindcss/vite） |
| クラウドDB | Firebase Firestore（persistentLocalCache でオフライン対応） |
| 画像ストレージ | Firebase Storage（Cloud Storage for Firebase） |
| ローカルDB | Dexie.js v4（IndexedDB・後方互換スキーマ保持のみ） |
| 状態管理 | Zustand v5（設定はlocalStorage永続化） |
| ルーティング | React Router v7 |
| PWA | vite-plugin-pwa（Workbox） |
| 認証 | Firebase Auth（Google Sign-In + メールホワイトリスト） |
| パスエイリアス | `@/` → `src/`（vite.config.ts + tsconfig） |

---

## 3. データモデル

### Firestore コレクション構成

```
users/{uid}/
  schedules/{id}           Schedule ドキュメント（JSON）
  dailyProgress/{id}       DailyProgress ドキュメント
  images/{key}             StoredImage メタデータ（URL参照）
  userCards/{id}           UserCard ドキュメント
  copingCards/{id}         CopingCard ドキュメント
  subLocationPresets/{id}  SubLocationPreset ドキュメント
  visualStories/{id}       VisualStory ドキュメント（変更まんが）
  storyJobs/{id}           StoryJob ドキュメント（AI生成ジョブ・Functionsトリガー）
  importJobs/{id}          時間割インポートジョブ（Functionsトリガー）

Firebase Storage パス
  images/{uid}/{key}       画像実体（WebP, ≤1024px）
  images/{uid}/{key}_thumb サムネイル（WebP, ≤256px）
```

> `storyJobs` / `importJobs` はドキュメント作成をトリガーに Firebase Functions（asia-northeast1）が起動し、Gemma 4 で生成結果を書き戻す非同期ジョブ用コレクション。クライアントは `onSnapshot` で完了を監視する。

### Dexie スキーマ（後方互換保持・アクティブ利用なし）

```
version(1)〜(4): 既存スキーマ定義を残存（IndexedDB 降格エラー防止）
images テーブルは Phase 2b 以降は書き込まれない
```

### 型定義

```
Schedule
  ├─ id, title, date(YYYY-MM-DD), isTemplate, createdAt, updatedAt
  ├─ templateBindings?: TemplateBinding[]   ← 適用済みテンプレート履歴
  └─ places: Place[]
       ├─ id, scheduleId, order, label, color(PlaceColor)
       ├─ cardImageId | customImageKey, estimatedStart, estimatedEnd
       ├─ subLocations: SubLocation[]    ← 中間の場所（任意）
       │    └─ id, placeId, order, label, cardImageId | customImageKey
       │         hints: Hint[]           ← 持ち物・補足カード（複数枚）
       │              └─ cardImageId | customImageKey, label
       └─ blocks: Block[]
            ├─ id, placeId, order, label, durationMinutes, note
            ├─ cardImageId | customImageKey
            ├─ subLocationId: string | null   ← 所属するSubLocation
            └─ steps: Step[]
                 └─ id, blockId, order, label, cardImageId | customImageKey

TemplateBinding
  └─ templateId: string
     recurrence:
       type: 'weekly' | 'dateRange'
       daysOfWeek?: number[]    ← 0=日, 1=月 ... 6=土
       startDate?: string       ← dateRange のみ（YYYY-MM-DD）
       endDate?: string         ← dateRange のみ（YYYY-MM-DD）

DailyProgress
  └─ id(`${scheduleId}-${date}`), scheduleId, date
     completedBlockIds[], changedBlocks{}, seenChangeIds[]

ChangedBlock
  └─ originalLabel/CardImageId, newLabel/CardImageId/CustomImageKey
     changeNote, changeReasonCardId, changedAt, acknowledged

StoredImage（Firestore: users/{uid}/images/{key}）
  └─ key, url, thumbnailUrl, originalName, createdAt
     ※ 実体は Firebase Storage に格納（イメージへのリンク参照のみ）

CopingCard
  └─ id, label, cardImageId | customImageKey, order

UserCard（マイカード）
  └─ id, label, imageKey(StoredImage参照), category('place'|'activity')
     url(ばしょカード用・任意), note(補足メモ・任意), createdAt

SubLocationPreset（中間の場所プリセット）
  └─ id, label, cardImageId | customImageKey
     hints: Hint[], createdAt

VisualStory（変更まんが・特定 Block に紐づく）
  └─ id, blockId, placeId, sourceText
     panels: VisualPanel[]（2〜4コマ）
     createdAt, seenAt(number | null)   ← 子どもが「わかった！」した時刻
       VisualPanel
         └─ order, cardImageId | customImageKey, label
            symbol: VisualSymbol | null
       VisualSymbol
         └─ 'cross' | 'check' | 'arrow' | 'rain' | 'sun' | 'cloud' | 'question'

StoryJob（変更まんが AI生成ジョブ・Functionsトリガー）
  └─ id, sourceText, blockLabel, blockId, placeId
     cardList: { id, label }[]   ← CARD_LIBRARY スナップショット（Functions側で参照）
     status: 'pending' | 'processing' | 'done' | 'error'
     panels?: VisualPanel[]（status='done' 時に Functions が書き込む）
     error?, createdAt, updatedAt
```

**設計ポイント:**
- `DailyProgress` を `Schedule` から分離 → テンプレートを汚さず、日付ごとにリセット可能
- リポジトリパターン採用 → 将来のAPI差し替えを見据えた抽象化
- `isTemplate` は `.filter()` で判定（Dexie の boolean インデックスバグ回避）
- Place/Block は JSON blob 内に保存 → TypeScript 型にフィールド追加してもDBスキーマ変更不要（後方互換は `?? null` ガードで対応）
- SubLocation 削除時はブロックを消さず `subLocationId: null` に移動（データ保全）

---

## 4. 画面構成・ルーティング

```
/                   → /view へリダイレクト

/view               → ViewerLayout（子ども画面）
  /view             → DayView（カレンダー＋当日スケジュール）
  /view/:sid/:pid   → PlaceView（場所の活動一覧）
  /view/:sid/:pid/:bid → ActivityDetail（活動詳細・タイマー）

/admin              → PinGate（PIN認証）→ AdminLayout
  /admin            → ScheduleList（カレンダー＋スケジュール管理）
  /admin/schedule/:id → ScheduleEditor（スケジュール編集）
  /admin/coping     → CopingCardEditor（よりそいカード管理）
  /admin/settings   → Settings（設定）
```

---

## 5. 実装済み機能

### 子ども画面（/view）

#### DayView
- 週間カレンダー（月〜日）と月表示の切り替え
- 週ナビゲーション（前週・次週への移動）
- 今日・過去・選択日・祝日の色分け（日本の祝日対応）
- 土日までのカウントダウン表示（「あと○日でおやすみ」）
- スケジュールがある日にドット表示
- 日付選択を URL パラメータで管理（`/view?date=YYYY-MM-DD`）→ 戻るで日付が保持される
- 「こまったとき」ボタン（右下固定）→ よりそいカードボード起動

#### ViewerLayout
- 「こまったとき」フローティングボタン（全画面でどこからでも呼び出し可能）
- 左上5回タップで管理画面へ（AdminAccessButton）
- ChangeAlert（変更通知モーダル）の表示
- StoryViewer（変更まんがモーダル）の表示

#### CopingBoard（よりそいカードボード）
- 登録されたカードを2列グリッドで全画面表示
- タップで1枚大きく表示（子どもが指差し確認できるサイズ）
- 未登録時はガイドメッセージ表示

#### PlaceView
- 場所の活動一覧（SubLocation でグループ表示）
- SubLocation ヘッダー（アイコン + 名前）の直下にヒントカード（画像 + ラベル）を表示
- 活動完了のチェック（タップでチェック、次の未完了に自動スクロール）
- タイマーバー（現在進行中のブロックに表示）
- 「← もどる」で navigate(-1) → DayView の選択日が保持される
- **変更まんが自動表示:** マウント時に `visualStoryRepo.getByPlaceId()` でストーリーをプリロード。ブロックタップ時、未読（`seenAt === null`）のストーリーがあれば StoryViewer を全画面表示してから活動詳細へ遷移

#### ActivityDetail
- 活動詳細・ステップ表示
- タイマー（日付ベースカウントダウン、60秒更新でFixation防止）
- Page Visibility APIでタブ切替時の再同期
- 完了ボタン直下にごほうびタイマー（RewardTimer）
- **変更まんが再表示:** ストーリーが紐づく場合、活動名ラベルの隣に「📖 へんこうりゆう」ボタンを表示。タップで StoryViewer を再表示（`seenAt` は更新しない＝何度でも見られる）

#### RewardTimer（ごほうびタイマー）
- 4フェーズ UI: select-card → select-time → running → done
- PIEタイマー: SVG arc path（扇型）
- りんごグリッド: opacity + grayscale でフェード
- TIME_PRESETS: 5・10・15・20・30分

### 管理画面（/admin）

#### ScheduleList
- 週間/月間カレンダー表示
- 日付タップ → その日のスケジュール表示・編集・削除
- 「この日によていをつくる」で新規作成

#### ScheduleEditor
- 「← もどる」ボタン（保存せずに ScheduleList へ戻る）
- スケジュールタイトル・日付編集
- 場所（Place）の追加・削除・**▲▼ボタンで順序変更**
  - 絵カードまたは写真で画像設定
  - カード選択時にラベルを自動補完（「あたらしいばしょ」→ 選んだカード名）
  - 開始・終了時刻設定
  - 色選択（blue/green/orange/purple/teal）
- 中間の場所（SubLocation）の追加・削除
  - プリセットから選択 or 新規作成
  - ヒントカード（持ち物・補足）を複数枚設定可能
  - **そのスケジュール限定でヒントを一時編集可能**（プリセット本体には影響しない）
    - ＋ボタンでヒント追加・✕ボタンで削除
    - カード画像タップで絵カード/マイカードに変更
    - ラベルをインライン編集
- 活動（Block）の追加・削除・**▲▼ボタンで順序変更**（SubLocationグループ内）
  - SubLocation への割り当て（SubLocation内 or Place直下）
  - 絵カードまたは写真で画像設定
  - カード選択時にラベルを自動補完
  - 所要時間（分）設定
  - **📖 ボタンで変更まんが（ビジュアルストーリー）の作成・編集**（StoryBuilderModal 起動）
- 「ほぞんする」で保存
- **テンプレート適用**（`!isTemplate` のスケジュールのみ表示）
  - 「テンプレートをてきようする」ボタン → TemplateBindingModal を起動
  - 週指定（全期間）または期間＋曜日指定を選択
  - 選択条件に合う日付すべてに Firestore ドキュメントを一括生成（writeBatch）
  - 既存スケジュールがある日はスキップ（起点スケジュールのみ上書き）
  - 適用済みテンプレート名をヘッダーにバッジ表示（紫色）

#### UserCardManager（マイカード管理）
- 自作カードの登録（写真 + ラベル + カテゴリ）
- ばしょカード：Google Maps URL などの補足メモ付き
- よりそいカードボードに統合表示される

#### Settings（設定）
- PIN変更
- タイマー有効/無効
- SubLocationプリセット登録（場所名 + ヒントカードセット）
  - 変更は自動保存（「保存しました ✓」を一時表示）
- **テンプレート管理**
  - テンプレート一覧表示・新規作成・削除
  - 作成後は ScheduleEditor へ遷移して内容を編集

#### CopingCardEditor（よりそいカード管理）
- カードライブラリから選択、または写真で追加
- ラベル編集
- 「ほぞんする」でまとめて保存（DB は clear → bulkPut）

#### PinGate
- 新規PIN設定（2回入力で確認）
- PIN認証
- step(1|2) + firstPin の状態で管理（確認フェーズのバグ修正済み）

### 変更通知（ChangeAlert）
- スケジュール変更を子どもに事前通知
- Before（❌）→ After（✅）の順番に1件ずつ順番表示（全画面）
- 複数変更は進捗ドットで管理
- 青背景（#2B5EA7）

### 変更まんが（ビジュアルストーリー）
急な予定変更の「理由」を絵カード＋記号の組み合わせで子どもに視覚的に伝える機能。特定の Block に紐づけて保存し、ChangeAlert と同じ全画面・青背景（#2B5EA7）で1コマずつ表示する。

**生成（管理画面・StoryBuilderModal / 3ステップ）:**
- `input`: 状況をテキスト入力（例「あめで たいいくができません。としょかんにいきます。」）→「AIにたのむ」or「じぶんでつくる」
- `generating`: storyJob を Firestore に作成 → Functions が Gemma 4 でコマ配列を生成 → `onJobUpdate` で完了監視
- `preview`: 生成された 2〜4 コマを編集（記号変更・カード差し替え・ラベル編集・コマ追加削除）→「ほぞんする」
- 既存ストーリーは編集・削除も可能

**記号（VisualSymbol）:** ❌できない / ✅OK / →つぎ / 🌧️あめ / ☀️はれ / ⛅くもり / ❓はてな

**表示（子ども画面・StoryViewer）:**
- 初回: PlaceView でブロックタップ時、未読なら全画面で自動表示（パニック防止）
- 各コマ: カード画像＋記号オーバーレイ＋ラベル、進捗ドットで管理
- 最終コマの「わかった！」で `seenAt` を記録 → 以後は自動表示しない
- 再確認: ActivityDetail の「📖 へんこうりゆう」ボタンからいつでも再表示（`seenAt` は据え置き）

---

## 6. 絵カードライブラリ

カテゴリ別に定義済み（`src/utils/cardLibrary.ts`）：

| カテゴリ | カード例 |
|----------|---------|
| places | いえ、がっこう、デイ、こうえん |
| daily | おきる、あさごはん〜ねる、はみがき、トイレ等 |
| emotions | あめ、びょうき、せんせいいない、おやすみ等 |

SVGファイルは `/public/card-library/` に配置（PWAキャッシュ対象）

---

## 7. 日付・タイムゾーン処理

**問題:** `new Date("YYYY-MM-DD")` はUTC午前0時として解析 → 日本時間(UTC+9)では前日になる

**解決:** `parseLocalDate()` を使用（`src/utils/weekDates.ts`）

```typescript
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)  // ローカル時刻として生成
}
```

`getWeekDates()`, `shiftWeek()`, WeekStrip 内の曜日計算すべてこれを使用。

---

## 8. ファイル構成

```
src/
├── App.tsx                          # ルーティング定義
├── main.tsx
├── types/
│   ├── schedule.ts                  # 主要データ型（Schedule/Place/SubLocation/Block/Step/Hint/SubLocationPreset）
│   ├── coping.ts                    # CopingCard型
│   ├── userCard.ts                  # UserCard型（マイカード）
│   └── visualStory.ts               # VisualStory/VisualPanel/StoryJob型（変更まんが）
├── lib/
│   └── firebase.ts                  # Firebase 初期化（Auth/Firestore/Storage）
├── db/
│   ├── index.ts                     # imageRepo（Firestore + Storage）+ Dexie スキーマ保持・各 repo re-export
│   └── firestore.ts                 # scheduleRepo / progressRepo / userCardRepo / copingCardRepo / subLocationPresetRepo / visualStoryRepo / storyJobRepo
├── store/
│   ├── scheduleStore.ts             # 現在のスケジュール/進捗（Zustand）
│   ├── settingsStore.ts             # PIN・設定（Zustand + localStorage）
│   └── uiStore.ts                   # ChangeAlert・StoryViewer等のUI状態
├── utils/
│   ├── weekDates.ts                 # 週/月計算・ローカル日付解析
│   ├── japaneseHolidays.ts          # 祝日・土日判定
│   ├── cardLibrary.ts               # 絵カードライブラリ定義
│   ├── date.ts                      # today()
│   └── id.ts                        # generateId()
├── services/
│   └── imageService.ts              # Firebase Storage へのアップロード・URL取得
├── hooks/
│   └── useCountdown.ts              # タイマー（日付ベース）
├── pages/
│   ├── admin/
│   │   ├── AdminLayout.tsx          # ヘッダー・タブナビ
│   │   ├── ScheduleList.tsx         # カレンダー＋一覧
│   │   ├── ScheduleEditor.tsx       # スケジュール編集（SubLocation・Preset対応）
│   │   ├── CopingCardEditor.tsx     # よりそいカード管理
│   │   ├── UserCardManager.tsx      # マイカード管理
│   │   └── Settings.tsx             # 設定（タイマー有無・SubLocationプリセット）
│   └── viewer/
│       ├── ViewerLayout.tsx         # こまったときボタン・ChangeAlert
│       ├── DayView.tsx              # カレンダー＋当日
│       ├── PlaceView.tsx            # 場所詳細（SubLocationグループ表示）
│       ├── ActivityDetail.tsx       # 活動詳細
│       └── RewardTimer.tsx          # ごほうびタイマー（4フェーズ・SVG PIE）
└── components/
    ├── media/
    │   ├── CardImage.tsx            # 絵カード/写真表示（sm/md/lg/xl）
    │   └── PhotoUploader.tsx        # カメラ/ファイル撮影
    ├── schedule/
    │   ├── WeekStrip.tsx            # 週間カレンダーストリップ
    │   └── MonthCalendar.tsx        # 月間カレンダー
    ├── change/
    │   └── ChangeAlert.tsx          # 変更通知モーダル
    ├── timer/
    │   └── ProgressBar.tsx          # タイマープログレスバー
    ├── viewer/
    │   ├── CopingBoard.tsx          # よりそいカードボード（UserCard + CopingCard統合）
    │   └── StoryViewer.tsx          # 変更まんが全画面表示（1コマずつ・青背景）
    └── ui/
        ├── PinGate.tsx              # PIN認証ゲート
        ├── AdminAccessButton.tsx    # 隠し管理画面ボタン（5回タップ）
        ├── CardLibraryPicker.tsx    # 絵カード選択モーダル
        ├── TemplateBindingModal.tsx # テンプレート適用モーダル（3ステップ）
        └── StoryBuilderModal.tsx    # 変更まんが作成・編集モーダル（input/generating/preview）

functions/src/                       # Firebase Functions（asia-northeast1）
├── index.ts                         # parseScheduleJob / generateStoryJob を export
├── parseSchedule.ts                 # 時間割画像 → スケジュール生成（importJobs トリガー）
├── generateStory.ts                 # 状況テキスト → 変更まんが生成（storyJobs トリガー・Gemma 4）
└── utils.ts                         # extractJson 等の共通ユーティリティ
```

---

## 9. UXデザイン原則（自閉症児向け）

- **大きなタップターゲット:** 最小64px、主要ボタンは100px以上
- **予測可能な遷移:** 突然の変化を避け、必ず事前通知
- **数字の固定を避ける:** タイマーは60秒更新（毎秒カウントでの固執防止）
- **シンプルな色分け:** 過去=グレー、今日=オレンジ、土日/祝日=赤
- **ひらがな優先:** 子ども向けのラベルはひらがな
- **視覚カード:** テキストだけでなく絵カード・写真を常にセット

---

## 10. PWA・オフライン対応

- Workbox で HTML/CSS/JS/SVG をプリキャッシュ
- `/card-library/` は CacheFirst で画像キャッシュ
- スケジュール・進捗は Firestore（persistentLocalCache）に保存 → オフライン参照可能
- 写真は Firebase Storage に保存（Firestore メタデータはオフラインキャッシュ対象）
- 注意: オフライン時は Storage URL への直接アクセスは不可。既表示画像はブラウザキャッシュに依存
- `registerType: 'prompt'` でユーザー確認後に更新

---

## 11. 実装済み（Phase）と今後の課題

### 実装済み
- [x] Firebase Firestore によるスケジュール・進捗・カード・プリセットのクラウド同期（Phase 2a）
- [x] Firebase Storage による写真のクラウド保存（Phase 2b）
- [x] Gemma 4（@google/genai）による学校時間割画像からのスケジュール非同期自動生成（Firebase Functions v2 / asia-northeast1 / importJobs コレクション経由）
- [x] 時間割インポート改善（2026-05-24 完了）:
  - 下校ブロック削除（不要な下校時刻を出力しない）
  - マイカードの自動紐づけ（ブロック label とマイカード label をtrim()照合）
  - 既存スケジュールへの学校Place追記（「デイ」「公園」との共存）
  - UI文言統一（「時間割インポート」に統一）
  - 防御フィルタ（数字系Place「1,2,3,4」→「がっこう」統合）
  - ImportConfirmModal プレビュー改善（buildPlaces処理済みデータ表示）
  - Gemma プロンプト強化（朝の会等を1つのplace に統合するよう明示）
- [x] テンプレートの作成・管理・週指定/期間指定での複数日スケジュール一括生成（Phase 2c）
- [x] ScheduleEditor に「← もどる」ボタン追加
- [x] 場所・活動の▲▼ボタンによる順序変更
- [x] ビジュアルストーリー（変更まんが）機能（2026-05-25 完了）:
  - 急な予定変更の理由を絵カード＋記号で視覚的に伝える（特定 Block に紐づけ）
  - Gemma 4（@google/genai）による2〜4コマの自動生成（Firebase Functions v2 / asia-northeast1 / storyJobs コレクション経由）
  - 管理画面 StoryBuilderModal（入力→AI生成→プレビュー編集）
  - 子ども画面：初回は PlaceView でブロックタップ時に全画面自動表示、`seenAt` 記録後は ActivityDetail の「📖 へんこうりゆう」ボタンから再表示
  - ChangeAlert と同じ全画面・青背景（#2B5EA7）で統一

### 未実装（優先度：高）

#### B. ごほうびタイマー前 課題（タスク）カード表示
- **背景:** 「国語」という活動名だけでは何をするか分からない。プリント・折り紙・ぬりえ等の具体的な課題を視覚的に示し、それが終わったらごほうびタイマーという流れにしたい。
- **要件:**
  - Block に `taskCards: TaskCard[]` フィールドを追加（任意・0件でも動作）
    - `TaskCard`: `{ cardImageId? / customImageKey?, label: string }`
  - ActivityDetail 画面で、ごほうびタイマーボタンの上に課題カードを表示
    - 課題カードがある場合：カード一覧（横スクロール or グリッド）→ 完了ボタン → ごほうびタイマー
    - 課題カードがない場合：従来どおり完了ボタン直下にごほうびタイマー
  - ScheduleEditor の活動編集画面で課題カードを追加・削除できるUI
- **影響ファイル:** `types/schedule.ts`, `pages/admin/ScheduleEditor.tsx`, `pages/viewer/ActivityDetail.tsx`

### 未実装（優先度：中）
- [ ] スケジュール単純複製（既存スケジュールを別日付に1対1でコピー）
- [ ] よりそいカードの並べ替え
- [ ] 子ども画面のアニメーション調整

### 未実装（優先度：低）
- [ ] プッシュ通知（スケジュール開始アラート）
- [ ] 複数ユーザー対応（兄弟等）

### 既知の課題
- [ ] **管理画面スクロール不具合（iOS Safari）**: ScheduleEditor の場所カード・SubLocation 内でタッチスクロールが効かないケースがある。`body { position: fixed }` と `overflow: auto` コンテナの組み合わせが原因と推定。AdminLayout を `fixed inset-0` パターンに変更・`-webkit-overflow-scrolling: touch` 追加済みだが未解決。
