# Yurito App

[日本語](./README.md) | **English**

> **About this repository**
> This repository is published for the **[dev.to Google Gemma 4 Challenge 2026](https://dev.to/challenges/google-gemma-2026-05-06)** submission. This is a personal project — **Issues and Pull Requests are not accepted**. For feedback, please comment on the dev.to post.

A visual schedule management app for children with Autism Spectrum Disorder (ASD). Parents and teachers create schedules and show them to children. The design is visual and hierarchical so that children who have difficulty with language comprehension can understand intuitively.

## Purpose

Help children who become anxious when they cannot understand schedule changes gain a sense of "what comes next." By showing them a "change notice" in advance, the app helps prevent meltdowns and supports calmer behavior.

## Key Features

- **Hierarchical schedule management**: Schedule → Place → SubLocation (intermediate place) → Block (activity) → Step
- **Visual notifications**: When sudden changes occur, Before→After is shown step by step to preserve a sense of predictability
- **Change Comics (AI)**: When a schedule changes unexpectedly, Gemma 4 generates a 2–4 panel picture card + symbol strip explaining the reason visually (linked to a specific activity)
- **Timetable Import (AI)**: Gemma 4 automatically generates a schedule from a photo of the school timetable
- **Timer**: Countdown timer (in minutes) and "Reward Timer" to make time visible
- **Coping Board**: When in distress, presents options "Which one do you need?" (combining personal cards and admin-registered cards)
- **My Cards**: Register custom place and activity cards (with Google Maps URL and supplementary notes)
- **Hint Cards**: Multiple cards for belongings and supplementary info per SubLocation
- **SubLocation Presets**: Pre-register frequently used place + belongings sets (e.g., gym + gym clothes) for reuse
- **Picture Card Library**: Category-based cards (label auto-filled on selection)
- **Calendar View**: Weekly/monthly toggle, color-coded weekends and public holidays
- **PWA Support**: Offline operation, usable on smartphones and tablets
- **Security**: PIN lock to prevent accidental access to the admin panel

## Tech Stack

- **Frontend**: React 19 + Vite 8 + TypeScript (strict mode)
- **Styling**: Tailwind CSS v4 (@tailwindcss/vite)
- **Cloud DB**: Firebase Firestore (offline support via persistentLocalCache)
- **Image Storage**: Firebase Storage (Cloud Storage for Firebase)
- **Local DB**: Dexie.js v4 (IndexedDB — retained for backward-compatible schema only)
- **State Management**: Zustand v5
- **Routing**: React Router v7
- **PWA**: vite-plugin-pwa (Workbox)
- **Auth**: Firebase Auth (Google Sign-In + email allowlist)
- **AI Generation**: Gemma 4 (@google/genai) — async timetable import and change comics via Firebase Functions v2 (asia-northeast1)
- **Deploy**: Vercel (automatic CI/CD)

## Directory Structure

```
yurito_app/
├── yurito/               # Main implementation directory
├── SPEC.md              # Detailed specification (Japanese)
├── SPEC.en.md           # Detailed specification (English)
├── AI_ROADMAP.md        # AI feature roadmap
└── README.md            # This file (Japanese)
└── README.en.md         # This file (English)
```

## Phase 1 (Implemented)

### Auth & Deployment
- Firebase Auth integration (Google Sign-In)
- AuthGate component (email allowlist)
- Production deployment to Vercel
- PWA installation support

### Admin Panel Features
- Schedule list, creation, and editing
- Hierarchical management of places and SubLocations (e.g., School → Gym → Changing / PE)
- SubLocation preset registration (frequently used places + hint card sets)
- Picture card selection and My Card registration (UserCardManager)
- Photo upload
- Block and step editing

### Child View Features
- Day View: full-day schedule
- Place View: list of blocks within a place
- Activity Detail: step display, timer, and coping board

### UX & Accessibility
- Design spec supervised by specialists (background color #F5F0E8, UD fonts)
- Minimum tap target 120×120dp
- Scale feedback (0.95 scale + opacity)
- No second-by-second countdown (prevents behavioral fixation)
- Scroll bounce disabled

## Phase 2 (Implemented / Ongoing)

### Phase 2a Complete (Firestore Migration)
- Cloud sync for schedules, progress, cards, and presets via Firebase Firestore
- Multi-device support (parent smartphone, school tablet, day-service iPad with real-time sharing)

### Phase 2b Complete (Firebase Storage Migration)
- Photo cloud storage via Firebase Storage (images shared across devices)
- Photo data freed from device IndexedDB, saving device storage

### Phase 2c Complete (Templates & AI Features / Gemma 4)
- Template creation, management, and bulk schedule generation by week or date range
- **Timetable Import**: AI auto-generates schedules from school timetable photos
- **Change Comics (Visual Stories)**: AI generates 2–4 panel picture card + symbol strips for schedule change reasons, displayed full-screen in the child view
- Both features use Firebase Functions v2 (asia-northeast1) with document-triggered async processing (`importJobs` / `storyJobs` collections)

## Phase 3 (Not Yet Implemented)

- Photo diary / reflection feature
- Multiple profile support

## Cloud Support (Implemented)

Firebase (GCP) adopted; cloud support completed in Phase 2a/2b.

**Stack:**
- Firebase Auth (Google Sign-In, email allowlist)
- Firebase Firestore (offline support via persistentLocalCache)
- Firebase Storage (photo storage)
- Vercel (frontend hosting, automatic CI/CD)

**Multi-device support:**
Sign in with the same account on a parent smartphone, school tablet, or day-service iPad to share schedules and photos in real time.

**Offline behavior:**
Firestore uses persistentLocalCache, so data is accessible offline. Photos depend on the browser cache after initial load.

## Development Notes

### Dexie Schema Backward Compatibility
From Phase 2b onward, data is stored in Firestore / Firebase Storage. Dexie (IndexedDB) schema definitions (versions 1–4) are retained in `db/index.ts` to prevent IndexedDB downgrade errors for existing users. No new data is written to them.

### Component Structure
- **CopingBoard**: Combines all UserCards + CopingCards (admin-registered) into a unified display (type discriminated via `'imageKey' in card`)
- **RewardTimer**: 4-phase UI (select-card → select-time → running → done), PIE timer uses SVG arc path, apple grid fades via opacity + grayscale
- **PlaceView**: Blocks grouped and displayed by SubLocation. On SubLocation deletion, blocks are moved to `subLocationId: null` (data preservation)

## License

Personal project
