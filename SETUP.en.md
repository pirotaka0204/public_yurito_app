# Setup Guide

[日本語](./SETUP.md) | **English**

Steps to run this project in your own environment.

## Prerequisites

- Node.js 18+ and npm/yarn installed
- A Firebase project created
- A Google Gemini API key obtained

## 1. Configure Environment Variables

### Create `yurito/.env.local`

```bash
cd yurito

# Create .env.local in the project root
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

### How to Get Each Value

1. **Firebase Console** (https://console.firebase.google.com)
   - Select your project
   - Project Settings → App Settings
   - Copy the following from the `firebaseConfig` object:
     - `apiKey` → `VITE_FIREBASE_API_KEY`
     - `authDomain` → `VITE_FIREBASE_AUTH_DOMAIN`
     - `projectId` → `VITE_FIREBASE_PROJECT_ID`
     - `storageBucket` → `VITE_FIREBASE_STORAGE_BUCKET`
     - `messagingSenderId` → `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `appId` → `VITE_FIREBASE_APP_ID`

2. **Email addresses allowed to access the admin panel**
   - Multiple addresses can be specified comma-separated in `VITE_ALLOWED_EMAILS`

### Firebase Functions Configuration

```bash
cd functions

# Create .env.local (not needed if using Firebase Secrets Manager)
cat > .env.local << 'EOF'
GEMMA_API_KEY=your_gemma_api_key_here
EOF
```

**For production:**
```bash
firebase functions:config:set gemma.api_key="your_gemma_api_key_here"
firebase deploy --only functions
```

## 2. Install Dependencies

```bash
cd yurito
npm install

# Firebase Functions dependencies
cd functions
npm install
```

## 3. Start the Development Server

```bash
cd yurito
npm run dev
```

Open `http://localhost:5173` in your browser.

## 4. Firebase Setup

### Required Collection Structure

Create the following collection structure in Firestore:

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

### Cloud Storage Rules

A `storage.rules` file is included. Apply it from the Firebase Console.

### Firestore Security Rules

Uses default rules (authenticated users only). Adjust as needed for your environment.

## 5. Deploy Firebase Functions

```bash
cd functions
npm run build
firebase deploy --only functions
```

## Troubleshooting

### "VITE_FIREBASE_* is not set" error
→ Check that `.env.local` has been created correctly.

### "GEMMA_API_KEY is not set" error
→ Check the Firebase Functions environment variables.

### Firebase authentication error
→ Check that Firestore security rules are configured correctly.

## Deploy to Production

### Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Link the project
vercel link

# Set environment variables
vercel env add VITE_FIREBASE_API_KEY
vercel env add VITE_FIREBASE_AUTH_DOMAIN
# ... repeat for other variables

# Deploy
vercel deploy --prod
```

### Deploy Firebase Functions

```bash
cd functions
firebase deploy --only functions
```

## Security Notes

- Do not track `.env.local` in Git (it is included in `.gitignore`)
- Manage the email allowlist (`VITE_ALLOWED_EMAILS`) appropriately
- Adjust Firebase security rules to match your production environment
- Rotate API keys periodically

---

See `README.md` and `SPEC.md` for further details.
