# Yurito App — Specification

[日本語](./SPEC.md) | **English**

> A visual schedule app for children with Autism Spectrum Disorder (ASD)

---

## 1. Purpose

- Present schedules visually so children can have a sense of "what the day looks like"
- When plans change, show a "change notice" in advance to prevent meltdowns
- When distressed or dysregulated, show cards so children can communicate what they need

**Primary Users:**
- **Administrators (parents / teachers):** Create and edit schedules
- **Children:** View visual schedules and work through activities

---

## 2. Tech Stack

| Item | Technology |
|------|-----------|
| Framework | React 19 + Vite 8 + TypeScript (strict) |
| Styling | Tailwind CSS v4 (@tailwindcss/vite) |
| Cloud DB | Firebase Firestore (offline support via persistentLocalCache) |
| Image Storage | Firebase Storage (Cloud Storage for Firebase) |
| Local DB | Dexie.js v4 (IndexedDB — retained for backward-compatible schema only) |
| State Management | Zustand v5 (settings persisted to localStorage) |
| Routing | React Router v7 |
| PWA | vite-plugin-pwa (Workbox) |
| Auth | Firebase Auth (Google Sign-In + email allowlist) |
| Path Alias | `@/` → `src/` (vite.config.ts + tsconfig) |

---

## 3. Data Model

### Firestore Collection Structure

```
users/{uid}/
  schedules/{id}           Schedule document (JSON)
  dailyProgress/{id}       DailyProgress document
  images/{key}             StoredImage metadata (URL reference)
  userCards/{id}           UserCard document
  copingCards/{id}         CopingCard document
  subLocationPresets/{id}  SubLocationPreset document
  visualStories/{id}       VisualStory document (Change Comics)
  storyJobs/{id}           StoryJob document (AI generation job — Functions trigger)
  importJobs/{id}          Timetable import job (Functions trigger)

Firebase Storage path
  images/{uid}/{key}       Image body (WebP, ≤1024px)
  images/{uid}/{key}_thumb Thumbnail (WebP, ≤256px)
```

> `storyJobs` / `importJobs` are async-job collections: document creation triggers Firebase Functions (asia-northeast1), which generates results using Gemma 4 and writes them back. The client monitors completion via `onSnapshot`.

### Dexie Schema (backward-compatible, not actively used)

```
version(1)–(4): existing schema definitions retained (prevents IndexedDB downgrade errors)
images table: no writes from Phase 2b onward
```

### Type Definitions

```
Schedule
  ├─ id, title, date(YYYY-MM-DD), isTemplate, createdAt, updatedAt
  ├─ templateBindings?: TemplateBinding[]   ← applied template history
  └─ places: Place[]
       ├─ id, scheduleId, order, label, color(PlaceColor)
       ├─ cardImageId | customImageKey, estimatedStart, estimatedEnd
       ├─ subLocations: SubLocation[]    ← intermediate places (optional)
       │    └─ id, placeId, order, label, cardImageId | customImageKey
       │         hints: Hint[]           ← belongings/supplementary cards (multiple)
       │              └─ cardImageId | customImageKey, label
       └─ blocks: Block[]
            ├─ id, placeId, order, label, durationMinutes, note
            ├─ cardImageId | customImageKey
            ├─ subLocationId: string | null   ← owning SubLocation
            └─ steps: Step[]
                 └─ id, blockId, order, label, cardImageId | customImageKey

TemplateBinding
  └─ templateId: string
     recurrence:
       type: 'weekly' | 'dateRange'
       daysOfWeek?: number[]    ← 0=Sun, 1=Mon ... 6=Sat
       startDate?: string       ← dateRange only (YYYY-MM-DD)
       endDate?: string         ← dateRange only (YYYY-MM-DD)

DailyProgress
  └─ id(`${scheduleId}-${date}`), scheduleId, date
     completedBlockIds[], changedBlocks{}, seenChangeIds[]

ChangedBlock
  └─ originalLabel/CardImageId, newLabel/CardImageId/CustomImageKey
     changeNote, changeReasonCardId, changedAt, acknowledged

StoredImage (Firestore: users/{uid}/images/{key})
  └─ key, url, thumbnailUrl, originalName, createdAt
     * Body stored in Firebase Storage (Firestore holds reference only)

CopingCard
  └─ id, label, cardImageId | customImageKey, order

UserCard (My Card)
  └─ id, label, imageKey(StoredImage ref), category('place'|'activity')
     url(for place cards, optional), note(supplementary memo, optional), createdAt

SubLocationPreset (intermediate place preset)
  └─ id, label, cardImageId | customImageKey
     hints: Hint[], createdAt

VisualStory (Change Comics — linked to a specific Block)
  └─ id, blockId, placeId, sourceText
     panels: VisualPanel[] (2–4 panels)
     createdAt, seenAt(number | null)   ← timestamp when child tapped "Got it!"
       VisualPanel
         └─ order, cardImageId | customImageKey, label
            symbol: VisualSymbol | null
       VisualSymbol
         └─ 'cross' | 'check' | 'arrow' | 'rain' | 'sun' | 'cloud' | 'question'

StoryJob (Change Comics AI generation job — Functions trigger)
  └─ id, sourceText, blockLabel, blockId, placeId
     cardList: { id, label }[]   ← CARD_LIBRARY snapshot (referenced by Functions)
     status: 'pending' | 'processing' | 'done' | 'error'
     panels?: VisualPanel[] (written by Functions when status='done')
     error?, createdAt, updatedAt
```

**Design Points:**
- `DailyProgress` separated from `Schedule` → templates remain clean; resets per date
- Repository pattern → abstraction for future API replacement
- `isTemplate` determined via `.filter()` (avoids Dexie boolean index bug)
- Place/Block stored as JSON blob → adding TypeScript type fields requires no DB schema change (backward compatibility handled with `?? null` guard)
- On SubLocation deletion, blocks are moved to `subLocationId: null` rather than deleted (data preservation)

---

## 4. Screen Structure & Routing

```
/                   → redirect to /view

/view               → ViewerLayout (child view)
  /view             → DayView (calendar + today's schedule)
  /view/:sid/:pid   → PlaceView (activity list within a place)
  /view/:sid/:pid/:bid → ActivityDetail (activity detail + timer)

/admin              → PinGate (PIN auth) → AdminLayout
  /admin            → ScheduleList (calendar + schedule management)
  /admin/schedule/:id → ScheduleEditor (schedule editing)
  /admin/coping     → CopingCardEditor (coping card management)
  /admin/settings   → Settings
```

---

## 5. Implemented Features

### Child View (/view)

#### DayView
- Weekly calendar (Mon–Sun) and monthly view toggle
- Week navigation (previous/next week)
- Color coding for today, past, selected, and public holidays (Japan holiday support)
- Countdown to the weekend ("X more days until a day off")
- Dot indicator on days with a schedule
- Date selection managed via URL parameter (`/view?date=YYYY-MM-DD`) → date preserved on back navigation
- "I need help" button (fixed bottom-right) → opens Coping Board

#### ViewerLayout
- "I need help" floating button (accessible from any screen)
- 5-tap top-left to enter admin panel (AdminAccessButton)
- ChangeAlert (change notification modal) display
- StoryViewer (Change Comics modal) display

#### CopingBoard
- All registered cards displayed in a 2-column full-screen grid
- Tap to display one card enlarged (large enough for the child to point at)
- Guidance message shown when no cards are registered

#### PlaceView
- Activity list within a place (grouped by SubLocation)
- SubLocation header (icon + name) with hint cards directly below (image + label)
- Activity completion checkmark (tap to check, auto-scroll to next incomplete)
- Timer bar (shown on currently active block)
- "← Back" navigates with navigate(-1) → DayView's selected date preserved
- **Auto Change Comics display:** On mount, preloads stories via `visualStoryRepo.getByPlaceId()`. On block tap, if there is an unread story (`seenAt === null`), displays StoryViewer full-screen before navigating to activity detail

#### ActivityDetail
- Activity detail and step display
- Timer (date-based countdown, updates every 60 seconds to prevent fixation)
- Tab visibility re-sync via Page Visibility API
- Reward Timer (RewardTimer) directly below the complete button
- **Change Comics re-display:** If a story is linked to the activity, a "📖 Change Reason" button appears next to the activity name label. Tap to re-open StoryViewer (`seenAt` not updated — viewable any number of times)

#### RewardTimer
- 4-phase UI: select-card → select-time → running → done
- PIE timer: SVG arc path (sector shape)
- Apple grid: fades via opacity + grayscale
- TIME_PRESETS: 5, 10, 15, 20, 30 minutes

### Admin Panel (/admin)

#### ScheduleList
- Weekly/monthly calendar view
- Tap a date → view, edit, or delete that day's schedule
- "Create a schedule for this day" to create a new one

#### ScheduleEditor
- "← Back" button (returns to ScheduleList without saving)
- Schedule title and date editing
- Place addition, deletion, and **▲▼ button reordering**
  - Image set via picture card or photo
  - Label auto-filled on card selection ("New Place" → selected card name)
  - Start/end time setting
  - Color selection (blue/green/orange/purple/teal)
- SubLocation addition and deletion
  - Select from preset or create new
  - Multiple hint cards (belongings/supplementary info)
  - **Temporary inline hint editing for this schedule only** (does not affect the preset itself)
    - + button to add hint, ✕ to remove
    - Tap card image to change to picture card / my card
    - Inline label editing
- Block (activity) addition, deletion, and **▲▼ button reordering** (within SubLocation group)
  - SubLocation assignment (within a SubLocation or directly under a Place)
  - Image set via picture card or photo
  - Label auto-filled on card selection
  - Duration (minutes) setting
  - **📖 button to create/edit Change Comics (Visual Story)** (opens StoryBuilderModal)
- "Save" to save
- **Template application** (shown only for `!isTemplate` schedules)
  - "Apply a template" button → opens TemplateBindingModal
  - Choose weekly (all time) or date range + day-of-week specification
  - Bulk generates Firestore documents for all matching dates (writeBatch)
  - Skips dates with existing schedules (only the origin schedule is overwritten)
  - Applied template name shown as a badge in the header (purple)

#### UserCardManager (My Card management)
- Register custom cards (photo + label + category)
- Place cards: with optional supplementary notes such as Google Maps URLs
- Displayed in the Coping Board alongside Coping Cards

#### Settings
- PIN change
- Timer enable/disable
- SubLocation preset registration (place name + hint card set)
  - Changes auto-saved ("Saved ✓" displayed temporarily)
- **Template management**
  - List, create, and delete templates
  - After creation, navigates to ScheduleEditor to edit content

#### CopingCardEditor
- Select from card library or add via photo
- Label editing
- "Save" to save all at once (DB: clear → bulkPut)

#### PinGate
- New PIN setup (enter twice to confirm)
- PIN authentication
- Managed with step(1|2) + firstPin state (confirmation phase bug fixed)

### Change Notification (ChangeAlert)
- Notifies children of schedule changes in advance
- Shows Before (❌) → After (✅) one item at a time in order (full screen)
- Multiple changes managed with progress dots
- Blue background (#2B5EA7)

### Change Comics (Visual Stories)
A feature that visually communicates the "reason" for a sudden schedule change to a child using picture cards + symbols. Saved linked to a specific Block, displayed full-screen with a blue background (#2B5EA7) one panel at a time — the same style as ChangeAlert.

**Generation (admin panel · StoryBuilderModal / 3 steps):**
- `input`: Enter the situation as text (e.g., "It's raining, so PE is cancelled. We'll go to the library.") → "Ask AI" or "Create myself"
- `generating`: Create a storyJob in Firestore → Functions generates panel array with Gemma 4 → monitor completion via `onJobUpdate`
- `preview`: Edit generated 2–4 panels (change symbol, swap card, edit label, add/remove panels) → "Save"
- Existing stories can also be edited or deleted

**Symbols (VisualSymbol):** ❌ cannot / ✅ OK / → next / 🌧️ rain / ☀️ sunny / ⛅ cloudy / ❓ question

**Display (child view · StoryViewer):**
- First time: On PlaceView when a block is tapped, auto-displays full-screen if unread (meltdown prevention)
- Each panel: card image + symbol overlay + label, managed with progress dots
- "Got it!" on the last panel records `seenAt` → no longer auto-displayed
- Re-view: Available any time via the "📖 Change Reason" button in ActivityDetail (`seenAt` unchanged)

---

## 6. Picture Card Library

Defined by category in `src/utils/cardLibrary.ts`:

| Category | Example Cards |
|----------|--------------|
| places | home, school, day-service, park |
| daily | wake up, breakfast–sleep, brush teeth, toilet, etc. |
| emotions | rain, sick, teacher absent, day off, etc. |

SVG files located in `/public/card-library/` (PWA cache targets)

---

## 7. Date & Timezone Handling

**Problem:** `new Date("YYYY-MM-DD")` is parsed as UTC midnight → in Japan time (UTC+9), this becomes the previous day

**Solution:** Use `parseLocalDate()` (`src/utils/weekDates.ts`)

```typescript
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)  // created as local time
}
```

Used throughout `getWeekDates()`, `shiftWeek()`, and day-of-week calculations in WeekStrip.

---

## 8. File Structure

```
src/
├── App.tsx                          # Routing definition
├── main.tsx
├── types/
│   ├── schedule.ts                  # Primary data types (Schedule/Place/SubLocation/Block/Step/Hint/SubLocationPreset)
│   ├── coping.ts                    # CopingCard type
│   ├── userCard.ts                  # UserCard type (My Card)
│   └── visualStory.ts               # VisualStory/VisualPanel/StoryJob types (Change Comics)
├── lib/
│   └── firebase.ts                  # Firebase initialization (Auth/Firestore/Storage)
├── db/
│   ├── index.ts                     # imageRepo (Firestore + Storage) + Dexie schema retention, re-exports each repo
│   └── firestore.ts                 # scheduleRepo / progressRepo / userCardRepo / copingCardRepo / subLocationPresetRepo / visualStoryRepo / storyJobRepo
├── store/
│   ├── scheduleStore.ts             # Current schedule/progress (Zustand)
│   ├── settingsStore.ts             # PIN and settings (Zustand + localStorage)
│   └── uiStore.ts                   # UI state for ChangeAlert, StoryViewer, etc.
├── utils/
│   ├── weekDates.ts                 # Week/month calculation, local date parsing
│   ├── japaneseHolidays.ts          # Holiday and weekend detection
│   ├── cardLibrary.ts               # Picture card library definition
│   ├── date.ts                      # today()
│   └── id.ts                        # generateId()
├── services/
│   └── imageService.ts              # Firebase Storage upload and URL retrieval
├── hooks/
│   └── useCountdown.ts              # Timer (date-based)
├── pages/
│   ├── admin/
│   │   ├── AdminLayout.tsx          # Header and tab navigation
│   │   ├── ScheduleList.tsx         # Calendar + list
│   │   ├── ScheduleEditor.tsx       # Schedule editing (SubLocation + Preset support)
│   │   ├── CopingCardEditor.tsx     # Coping card management
│   │   ├── UserCardManager.tsx      # My Card management
│   │   └── Settings.tsx             # Settings (timer, SubLocation presets)
│   └── viewer/
│       ├── ViewerLayout.tsx         # "I need help" button + ChangeAlert
│       ├── DayView.tsx              # Calendar + today
│       ├── PlaceView.tsx            # Place detail (SubLocation group display)
│       ├── ActivityDetail.tsx       # Activity detail
│       └── RewardTimer.tsx          # Reward Timer (4-phase, SVG PIE)
└── components/
    ├── media/
    │   ├── CardImage.tsx            # Picture card/photo display (sm/md/lg/xl)
    │   └── PhotoUploader.tsx        # Camera/file capture
    ├── schedule/
    │   ├── WeekStrip.tsx            # Weekly calendar strip
    │   └── MonthCalendar.tsx        # Monthly calendar
    ├── change/
    │   └── ChangeAlert.tsx          # Change notification modal
    ├── timer/
    │   └── ProgressBar.tsx          # Timer progress bar
    ├── viewer/
    │   ├── CopingBoard.tsx          # Coping board (UserCard + CopingCard unified display)
    │   └── StoryViewer.tsx          # Change Comics full-screen display (one panel at a time, blue bg)
    └── ui/
        ├── PinGate.tsx              # PIN authentication gate
        ├── AdminAccessButton.tsx    # Hidden admin button (5 taps)
        ├── CardLibraryPicker.tsx    # Picture card selection modal
        ├── TemplateBindingModal.tsx # Template application modal (3 steps)
        └── StoryBuilderModal.tsx    # Change Comics creation/editing modal (input/generating/preview)

functions/src/                       # Firebase Functions (asia-northeast1)
├── index.ts                         # Exports parseScheduleJob / generateStoryJob
├── parseSchedule.ts                 # Timetable image → schedule generation (importJobs trigger)
├── generateStory.ts                 # Situation text → Change Comics generation (storyJobs trigger · Gemma 4)
└── utils.ts                         # Shared utilities such as extractJson
```

---

## 9. UX Design Principles (for Children with Autism)

- **Large tap targets:** Minimum 64px; major buttons 100px or more
- **Predictable transitions:** Avoid sudden changes; always notify in advance
- **Avoid number fixation:** Timer updates every 60 seconds (prevents per-second fixation)
- **Simple color coding:** Past = gray, today = orange, weekends/holidays = red
- **Hiragana first:** Labels for children use hiragana (Japanese phonetic script)
- **Visual cards:** Picture cards and photos always paired with text

---

## 10. PWA & Offline Support

- Workbox pre-caches HTML/CSS/JS/SVG
- `/card-library/` uses CacheFirst for image caching
- Schedules and progress saved in Firestore (persistentLocalCache) → accessible offline
- Photos stored in Firebase Storage (Firestore metadata is offline-cache target)
- Note: Direct Storage URL access is unavailable offline; previously loaded images depend on browser cache
- `registerType: 'prompt'` — updates after user confirmation

---

## 11. Implemented (Phase) & Future Work

### Implemented
- [x] Cloud sync for schedules, progress, cards, and presets via Firebase Firestore (Phase 2a)
- [x] Photo cloud storage via Firebase Storage (Phase 2b)
- [x] Async auto-generation of school schedules from timetable images using Gemma 4 (@google/genai) via Firebase Functions v2 / asia-northeast1 / importJobs collection (Phase 2c)
- [x] Timetable import improvements (completed 2026-05-24):
  - Remove "home time" block (no longer outputs unnecessary departure times)
  - Auto-link My Cards (matches block label with My Card label via trim())
  - Append school Place to existing schedules (coexists with "Day Service" / "Park")
  - Unified UI wording ("Timetable Import" throughout)
  - Defensive filter (number-based place names "1,2,3,4" → merged as "School")
  - ImportConfirmModal preview improvement (shows buildPlaces-processed data)
  - Gemma prompt enhancement (explicitly instructs merging morning assembly etc. into one place)
- [x] Template creation, management, and bulk schedule generation by week or date range (Phase 2c)
- [x] "← Back" button added to ScheduleEditor
- [x] Place and activity reordering via ▲▼ buttons
- [x] Visual Stories (Change Comics) feature (completed 2026-05-25):
  - Visually communicates reasons for sudden schedule changes via picture cards + symbols (linked to a specific Block)
  - Gemma 4 (@google/genai) auto-generation of 2–4 panels via Firebase Functions v2 / asia-northeast1 / storyJobs collection
  - Admin panel StoryBuilderModal (input → AI generation → preview editing)
  - Child view: first time auto-displays full-screen on block tap in PlaceView; after `seenAt` recorded, re-viewable via "📖 Change Reason" button in ActivityDetail
  - Same full-screen blue background (#2B5EA7) as ChangeAlert

### Not Yet Implemented (High Priority)

#### B. Task Card Display Before Reward Timer
- **Background:** An activity name like "Japanese" alone doesn't tell the child what to do. Show concrete tasks (worksheet, origami, coloring, etc.) visually, then start the Reward Timer after completing them.
- **Requirements:**
  - Add `taskCards: TaskCard[]` field to Block (optional, works with 0 items)
    - `TaskCard`: `{ cardImageId? / customImageKey?, label: string }`
  - In ActivityDetail, display task cards above the Reward Timer button
    - If task cards exist: card list (horizontal scroll or grid) → complete button → Reward Timer
    - If no task cards: Reward Timer directly below the complete button as before
  - UI in ScheduleEditor activity editing screen to add/remove task cards
- **Affected files:** `types/schedule.ts`, `pages/admin/ScheduleEditor.tsx`, `pages/viewer/ActivityDetail.tsx`

### Not Yet Implemented (Medium Priority)
- [ ] Simple schedule duplication (copy an existing schedule to a different date 1:1)
- [ ] Coping card reordering
- [ ] Animation adjustments in child view

### Not Yet Implemented (Low Priority)
- [ ] Push notifications (schedule start alerts)
- [ ] Multiple user support (siblings, etc.)

### Known Issues
- [ ] **Admin panel scroll bug (iOS Safari)**: Touch scrolling sometimes doesn't work in place cards and SubLocation sections in ScheduleEditor. Likely caused by a combination of `body { position: fixed }` and `overflow: auto` containers. AdminLayout changed to `fixed inset-0` pattern with `-webkit-overflow-scrolling: touch` added, but not yet resolved.
