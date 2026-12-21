# Works Without Signal

An offline-first React Native app built for field agents visiting small shops in low-connectivity areas. Agents can log, edit, delete, search, and filter shop visits with zero signal, persist everything locally in SQLite across app restarts, and automatically or manually sync pending visits when connectivity returns.

> **Important:** Sync is **MOCKED** in-app (`src/services/syncService.js`). There is no real backend server.

**Screen Recording:** [Add screen recording link here]

---

## Features

- **Today's Visits Dashboard ([`TodayVisitsScreen.jsx`](src/screens/TodayVisitsScreen.jsx))**
  - Custom brand header with circular logo (`AppLogo.jsx`), app title, local date, live **Online / Offline** NetInfo pill, and quick-action **Field Menu**.
  - Top **Search** bar (shop name, outcome, or notes) paired with a fixed-width **Sync** pill button (`Sync`, `Sync (N)`, smooth `Syncing...`, and semantic status banners).
  - **4 Borderless Status Circles** (**Total**, **Synced**, **Pending**, **Failed**) acting as live KPI counters and one-tap status filters.
  - Responsive 1-column phone layout and 2-column landscape/tablet grid with expandable notes, priority sort (**Newest** / **Needs Sync First**), inline **Edit**, centered **Delete** confirmation modal (`DeleteConfirmModal.jsx`), pull-to-refresh shimmer skeletons (`VisitCardSkeleton.jsx`), and inline **Retry** on failed visits.
- **Add / Edit Shop Visit ([`AddVisitScreen.jsx`](src/screens/AddVisitScreen.jsx))**
  - Live **Online / Offline** status pill and context-aware save CTA (**Save & Sync Visit** when online, **Save Visit Offline** when offline).
  - Required **Shop Name**, radio-button **Visit Outcome** (`Interested`, `Not Interested`, `Order Placed`, `Shop Closed`, `Follow-up Required`), and optional multiline **Notes** with character counter (`500` max).
  - Inline validation errors, graceful local persistence handling, and edit/delete support (editing resets `syncStatus` to `'pending'` so updated details sync cleanly).
- **Global Theme & Responsive Design System**
  - Centralized color palette in `src/constants/colors.js`, bundled typography in `src/constants/fonts.js` (**Cormorant Garamond** headings, **Outfit** body, **JetBrains Mono** accents/counters), and device-adaptive spacing/breakpoints in `src/utils/responsive.js` + `src/hooks/useResponsiveLayout.js` (320px compact phones through 7"–10" tablets in portrait and landscape).
- **Reliable Local SQLite Persistence & Sync**
  - Visits survive app kills and device restarts; initial launch seeds 1 sample visit per status (`synced`, `pending`, `failed`) when the database is empty (`src/database/seedData.js`).
  - Auto-syncs on startup (if online), on returning to the dashboard after adding/editing online, and when connectivity transitions offline → online.
  - In-memory lock prevents duplicate concurrent sync runs or double-uploading the same visit.
  - Automatic retries are capped at **3** attempts; manual **Sync** resets the retry budget on capped failed visits.

---

## Project Structure

```text
App.jsx                           # Root NavigationContainer, header theme & SafeAreaProvider
index.js                          # React Native app entry registration
src/
  assets/                         # Bundled TTF fonts & app-logo.png
  components/                     # Reusable UI components (.jsx)
    AppLogo.jsx
    DeleteConfirmModal.jsx
    EmptyState.jsx
    SyncStatusBadge.jsx
    VisitCard.jsx
    VisitCardSkeleton.jsx
  constants/                      # Single-source global theme tokens (.js)
    colors.js
    fonts.js
  database/                       # op-sqlite schema, seed data & parameterized repository (.js)
    database.js
    seedData.js
    visitRepository.js
  hooks/                          # Network, visits state & responsive layout hooks (.js)
    useNetworkStatus.js
    useResponsiveLayout.js
    useVisits.js
  screens/                        # Primary screens (.jsx)
    AddVisitScreen.jsx
    TodayVisitsScreen.jsx
  services/                       # Validation, visit CRUD & mock sync/retry engine (.js)
    syncService.js
    visitService.js
  utils/                          # Date bounds/formatting & responsive layout math (.js)
    dateUtils.js
    responsive.js
__tests__/                        # Jest unit & responsive component tests (.test.js / .test.jsx)
```

---

## Tech Stack

- **React Native (`0.89.1`)** via `@react-native-community/cli` (`21.1.2`) — **JavaScript + JSX (`.js` / `.jsx`)**
- **Navigation:** `@react-navigation/native` (`7.5.4`), `@react-navigation/native-stack` (`7.21.3`), `react-native-screens` (`4.31.0`), `react-native-safe-area-context` (`5.11.1`)
- **Local Database:** `@op-engineering/op-sqlite` (`19.0.8`)
  - Chosen over legacyBridge-based SQLite packages for JSI / TurboModules compatibility in React Native New Architecture (Bridgeless mode) and clean parameterized async queries.
- **Connectivity:** `@react-native-community/netinfo` (`12.1.2`)
- **Testing & Linting:** Jest (`29.6.3`), `react-test-renderer` (`19.3.0`), ESLint (`8.19.0`)

---

## Quick Start (One-Command Run)

### Prerequisites
- Node.js `>= 22.11.0`
- JDK 17
- Android Studio / Android SDK (Platform 35–37, Build Tools, NDK, CMake)
- An Android emulator (e.g. `Pixel_9_API_35`) or USB-debugging Android device

### Setup & Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start an Android emulator (or connect a physical Android device via ADB):
   ```bash
   emulator -avd Pixel_9_API_35
   ```
3. Build, install, and launch the app with one command (starts Metro automatically if needed):
   ```bash
   npm run android
   ```

---

## Database Schema

Initialized in `src/database/database.js` (`works_without_signal.db`):

```sql
CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY NOT NULL,
  shopName TEXT NOT NULL,
  outcome TEXT NOT NULL,
  notes TEXT,
  createdAt TEXT NOT NULL,
  syncStatus TEXT NOT NULL CHECK (syncStatus IN ('pending', 'synced', 'failed')),
  retryCount INTEGER NOT NULL DEFAULT 0,
  lastSyncAttempt TEXT
);
CREATE INDEX IF NOT EXISTS idx_visits_createdAt ON visits (createdAt DESC);
```

- `TodayVisitsScreen` queries **today's visits only** using local-midnight UTC ISO bounds (`[startIso, endIso)`) computed by `getTodayDateRange()` in `src/utils/dateUtils.js`.
- DB status values remain strictly `'pending' | 'synced' | 'failed'` (no `'syncing'` DB state), so crashes or restarts never strand visits in a stuck intermediate state.

---

## Offline Behavior, Sync Workflow & Retry Mechanism

1. **Offline & Online Saving:** `createVisit()` writes new visits directly to SQLite with `syncStatus = 'pending'` and `retryCount = 0`, regardless of signal strength, so connectivity drops during capture never lose data.
2. **Sync Triggers:**
   - **App start:** `useVisits` runs an automatic sync once NetInfo reports online.
   - **Dashboard focus return:** Returning to Today's Visits while online auto-syncs newly saved or edited `pending` visits.
   - **Reconnect:** When NetInfo transitions from `offline` → `online`, an automatic sync triggers.
   - **Manual:** Tapping **Sync** triggers sync immediately (with smooth loading feedback and semantic banner messages, or an offline notice if disconnected).
3. **Concurrency Lock:** `syncService.js` maintains an in-memory `isSyncRunning` flag and `activeVisitIds` set so overlapping triggers cannot run duplicate uploads.
4. **Single Attempt Per Run & Retry Cap:**
   - Only `'pending'` and `'failed'` visits are queried for sync (already `'synced'` visits are never re-uploaded).
   - Within a single sync run, each eligible visit gets **at most one attempt**.
   - On failure, `syncStatus` becomes `'failed'`, `retryCount` increments by `1`, and `lastSyncAttempt` is recorded.
   - Automatic syncs skip `'failed'` visits once `retryCount >= 3`. Tapping **Sync** (or **Retry** on a failed card) resets the retry budget (`0`) for capped visits.

### How to Trigger a Failed Sync
- In **Add / Edit Shop Visit**, type the word **`fail`** anywhere in **Notes** (case-insensitive, e.g. `"Testing fail case"`). `mockUploadVisit` deterministically rejects any visit whose notes contain `"fail"`.
- Otherwise, `mockUploadVisit` simulates a ~350ms network request with a **~30% random failure rate** to mimic flaky rural connectivity.

---

## Running Tests & Linting

Run all Jest suites (6 suites covering date ranges, seed data, validation/CRUD, sync/retry locks, `useVisits` online/offline sync flow, and responsive UI across 320px phones through 10" tablets):

```bash
npm test
```

Run ESLint across all `.js` and `.jsx` files:

```bash
npm run lint
```

---

## Known Limitations

- **Mocked backend only:** `mockUploadVisit` simulates upload latency and errors locally; no real HTTP API or server conflict resolution exists.
- **Today-only view:** The dashboard queries today's local visits only; older visits remain stored in SQLite (and unsynced ones still sync) without a historical date picker.
- **Single-device storage:** No user authentication or multi-agent account isolation.

---

## One Thing I'd Change With More Time

I would replace the mocked `syncService` upload with an idempotent REST API client backed by a persistent outbox/cursor, add an **All / Past Visits** history filter, support capturing a compressed shop-front photo with each visit, and add automated end-to-end Detox/Maestro tests verifying airplane-mode toggles and app-kill persistence on an emulator.
