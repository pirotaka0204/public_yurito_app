# Yurito App

**日本語** | [English](./README.en.md)

> **このリポジトリについて**
> このリポジトリは **[dev.to Google Gemma 4 Challenge 2026](https://dev.to/challenges/google-gemma-2026-05-06)** への応募を目的としたソースコード公開用です。個人プロジェクトのため、**Issue・Pull Request は受け付けていません**。フィードバックは [dev.to の投稿](https://dev.to/challenges/google-gemma-2026-05-06) へのコメントでお願いします。

自閉症スペクトラム（ASD）の子ども向け視覚スケジュール管理アプリ。親・先生がスケジュールを作成し、子どもに見せて使う形式です。言語理解が困難な子どもでも直感的に理解できるよう、視覚的で階層的なデザインを採用しています。

## 目的

予定の変更が理解できず不安になる子どもたちが「先の見通し」を持てるよう、スケジュールを視覚的に提示します。事前に「変更」を知らせることでパニックを防ぎ、より落ち着いて行動できるようにサポートします。

## 主な特徴

- **階層的なスケジュール管理**：スケジュール → 場所 → 中間の場所（SubLocation）→ ブロック(活動) → ステップ
- **視覚的な通知**：急な変更の際は見通しを損なわないよう、Before→After を段階的に表示
- **変更まんが（AI）**：急な予定変更の理由を、AI（Gemma 4）が絵カード＋記号の2〜4コマで生成し、子どもに視覚的に説明（特定の活動に紐づけ）
- **時間割インポート（AI）**：学校の時間割写真から、AI（Gemma 4）がスケジュールを自動生成
- **タイマー機能**：カウントダウンタイマー（分単位）と「ごほうびタイマー」で時間を可視化
- **よりそいカード**：困ったときに「どれがほしい？」と選択肢を提示（マイカード＋管理者登録カードを統合表示）
- **マイカード機能**：場所・活動の自作カード登録（Google Maps URL や補足メモ付き）
- **ヒントカード**：中間の場所に持ち物・補足情報を複数枚設定可能
- **SubLocationプリセット**：体育館+体育着など、よく使う場所と持ち物のセットを事前登録して再利用
- **絵カードライブラリ**：カテゴリ別カード（選択時に自動ラベル補完）
- **カレンダー表示**：週間・月間の切り替え、土日・祝日の色分け
- **PWA対応**：オフライン動作、スマートフォン・タブレットで使用可能
- **セキュリティ**：管理画面への誤操作防止のためPINロック

## 技術スタック

- **フロントエンド**：React 19 + Vite 8 + TypeScript（strict mode）
- **スタイリング**：Tailwind CSS v4（@tailwindcss/vite）
- **クラウドDB**：Firebase Firestore（persistentLocalCache でオフライン対応）
- **画像ストレージ**：Firebase Storage（Cloud Storage for Firebase）
- **ローカルDB**：Dexie.js v4（IndexedDB・後方互換スキーマ保持のみ）
- **状態管理**：Zustand v5
- **ルーティング**：React Router v7
- **PWA**：vite-plugin-pwa（Workbox）
- **認証**：Firebase Auth（Google Sign-In + メールホワイトリスト）
- **AI生成**：Gemma 4（@google/genai）— Firebase Functions v2（asia-northeast1）経由で時間割インポート・変更まんがを非同期生成
- **デプロイ**：Vercel（自動CI/CD）

## ディレクトリ構成

```
yurito_app/
├── yurito/               # メイン実装ディレクトリ
├── SPEC.md              # 詳細仕様書
├── AI_ROADMAP.md        # AI活用ロードマップ
└── README.md            # このファイル
```

## Phase 1（実装済み）

### 認証・デプロイ
- Firebase Auth 統合（Google Sign-In）
- AuthGate コンポーネント（メールホワイトリスト）
- Vercel への本番環境デプロイ
- PWA インストール機能

### 管理画面の機能
- スケジュール一覧・作成・編集
- 場所・中間の場所（SubLocation）の階層管理（例: 学校 → 体育館 → 着替え・体育）
- SubLocationプリセット登録（よく使う場所＋ヒントカードのセット）
- 絵カード選択・マイカード登録（UserCardManager）
- 写真アップロード
- ブロック・ステップの編集

### 子ども画面の機能
- デイビュー：その日のスケジュール全体
- プレイスビュー：場所内のブロック一覧
- アクティビティ詳細：各ステップの表示・タイマー・よりそいカード

### UX・アクセシビリティ
- 専門家監修のデザイン仕様（背景色#F5F0E8、UDフォント）
- タップ領域最小120×120dp
- スケールフィードバック（0.95 scale + opacity）
- 秒カウントダウン禁止（行動の固着防止）
- スクロールバウンス無効化

## Phase 2（実装済み・進行中）

### Phase 2a 完了（Firestore 移行）
- Firebase Firestore によるスケジュール・進捗・カード・プリセットのクラウド同期
- マルチデバイス対応（親スマホ・学校タブレット・デイの iPad でリアルタイム共有）

### Phase 2b 完了（Firebase Storage 移行）
- Firebase Storage による写真のクラウド保存（端末をまたいで画像共有可能）
- 写真データが端末 IndexedDB から解放され、デバイスストレージを節約

### Phase 2c 完了（テンプレート・AI 機能 / Gemma 4）
- テンプレートの作成・管理・週指定/期間指定での複数日スケジュール一括生成
- **時間割インポート**：学校の時間割写真から AI がスケジュールを自動生成
- **変更まんが（ビジュアルストーリー）**：予定変更の理由を絵カード＋記号の2〜4コマで AI が自動生成し、子ども画面で全画面表示
- いずれも Firebase Functions v2（asia-northeast1）のドキュメントトリガー方式で非同期処理（`importJobs` / `storyJobs` コレクション）

## Phase 3（未実装）

- 写真日記・振り返り機能
- 複数プロフィール対応

## クラウド対応（実装済み）

Firebase（GCP）を採用し、クラウド対応を Phase 2a/2b で完了しました。

**採用スタック：**
- Firebase Auth（Google Sign-In・メールホワイトリスト制）
- Firebase Firestore（persistentLocalCache でオフライン対応）
- Firebase Storage（写真の実体保存）
- Vercel（フロントエンドホスティング・自動 CI/CD）

**マルチデバイス対応：**
親スマホ・学校タブレット・デイの iPad で同一アカウントにサインインすることで、スケジュール・写真をリアルタイムで共有できます。

**オフライン挙動：**
Firestore は persistentLocalCache により、オフライン時もデータを参照可能です。写真は一度読み込んだ後はブラウザキャッシュに依存します。

## 開発上の注意点

### Dexie スキーマの後方互換保持
Phase 2b 以降、データは Firestore / Firebase Storage に保存されます。Dexie (IndexedDB) のスキーマ定義（version 1〜4）は、既存ユーザーの IndexedDB 降格エラーを防ぐため `db/index.ts` に残存させています。新規データの書き込みは行われません。

### コンポーネント構成
- **CopingBoard**：UserCard全件 + CopingCard（管理者登録）を統合表示（`'imageKey' in card` で型判別）
- **RewardTimer**：4フェーズ UI（select-card → select-time → running → done）、PIEタイマーはSVG arc path、りんごグリッドはopacity + grayscale フェード
- **PlaceView**：SubLocationごとにブロックをグループ化して表示。SubLocation削除時はブロックを `subLocationId: null` に移動（データ保全）

## ライセンス

個人プロジェクト
