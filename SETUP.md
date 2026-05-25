# セットアップガイド

**日本語** | [English](./SETUP.en.md)

このプロジェクトを自分の環境で実行するための手順です。

## 前提条件

- Node.js 18+ と npm/yarn がインストールされていること
- Firebase プロジェクトを作成していること
- Google Gemini API キーを取得していること

## 1. 環境変数の設定

### `yurito/.env.local` を作成

```bash
cd yurito

# .env.local をプロジェクト root に作成
cat > .env.local << 'EOF'
VITE_FIREBASE_API_KEY=your_firebase_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_ALLOWED_EMAILS=your_email@example.com,another_email@example.com
EOF
```

### 各値の取得方法

1. **Firebase コンソール** （https://console.firebase.google.com）
   - プロジェクトを選択
   - プロジェクト設定 → アプリ設定
   - `firebaseConfig` オブジェクトから以下を取得：
     - `apiKey` → `VITE_FIREBASE_API_KEY`
     - `authDomain` → `VITE_FIREBASE_AUTH_DOMAIN`
     - `projectId` → `VITE_FIREBASE_PROJECT_ID`
     - `storageBucket` → `VITE_FIREBASE_STORAGE_BUCKET`
     - `messagingSenderId` → `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `appId` → `VITE_FIREBASE_APP_ID`

2. **管理画面にアクセスできるメールアドレス**
   - `VITE_ALLOWED_EMAILS` にカンマ区切りで複数指定可能

### Firebase Functions の設定

```bash
cd functions

# .env.local を作成（Firebase Secrets Manager を使う場合は不要）
cat > .env.local << 'EOF'
GEMMA_API_KEY=your_gemma_api_key_here
EOF
```

**本番環境の場合:**
```bash
firebase functions:config:set gemma.api_key="your_gemma_api_key_here"
firebase deploy --only functions
```

## 2. 依存関係のインストール

```bash
cd yurito
npm install

# Firebase Functions 側の依存関係
cd functions
npm install
```

## 3. 開発サーバーの起動

```bash
cd yurito
npm run dev
```

ブラウザで `http://localhost:5173` を開いてください。

## 4. Firebase のセットアップ

### 必要なコレクション構造

Firestore に以下のコレクション構造を作成してください：

```
users/
├── {uid}/
    ├── schedules/
    ├── dailyProgress/
    ├── images/
    ├── userCards/
    ├── copingCards/
    ├── subLocationPresets/
    ├── visualStories/
    ├── storyJobs/
    └── importJobs/
```

### Cloud Storage ルール

`storage.rules` ファイルが含まれています。Firebase コンソールから適用してください。

### Firestore セキュリティルール

デフォルトルール（認証ユーザーのみアクセス可）を使用しています。
環境に応じて調整してください。

## 5. Firebase Functions のデプロイ

```bash
cd functions
npm run build
firebase deploy --only functions
```

## トラブルシューティング

### "VITE_FIREBASE_* is not set" エラー
→ `.env.local` が正しく作成されているか確認してください。

### "GEMMA_API_KEY is not set" エラー
→ Firebase Functions の環境変数を確認してください。

### Firebase 認証エラー
→ Firestore セキュリティルールが正しく設定されているか確認してください。

## 本番環境へのデプロイ

### Vercel へのデプロイ

```bash
# Vercel CLI をインストール
npm i -g vercel

# プロジェクトをリンク
vercel link

# 環境変数を設定
vercel env add VITE_FIREBASE_API_KEY
vercel env add VITE_FIREBASE_AUTH_DOMAIN
# ... 他の変数も同様

# デプロイ
vercel deploy --prod
```

### Firebase Functions のデプロイ

```bash
cd functions
firebase deploy --only functions
```

## セキュリティに関する注意

- `.env.local` は Git で追跡しないこと（`.gitignore` に含まれます）
- メールホワイトリスト（`VITE_ALLOWED_EMAILS`）は適切に管理してください
- Firebase のセキュリティルールを本番環境に合わせて調整してください
- API キーは定期的にローテーションしてください

---

詳細は `README.md` と `SPEC.md` を参照してください。
