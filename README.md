# Pencilcase

A hand-drawn, local-first home for tasks, plans & pennies — a macOS desktop app built with Tauri 2, React 19 and Rust.

No accounts, no cloud, no funny business: everything lives in a single JSON file on your Mac.

## Features

- **Desk** — a daily overview with what's due today, upcoming events, a quick-add for tasks, a tip from the pencil, and a glance at your ledger.
- **Lists** — multiple to-do lists with emoji, colour and accent styling. Tasks support notes, due dates, priorities (low / medium / high), completion, and filtering by all / active / done.
- **Calendar** — an offline month calendar with events, start/end times, colour accents, and optional desktop reminders (e.g. at start time, 10 min before, up to 1 day before). A background scheduler ticks while the app is tucked into the menu bar.
- **Ledger** — spreadsheet-style income & expense tracking across multiple sheets, with categories, per-sheet styling, totals and a savings/spending breakdown.
- **Settings** — display name, currency, notification toggle + test notification, data file location, reset-to-demo, and wipe-data.
- **Menu bar tray** — closing the window hides Pencilcase into the Dock/tray instead of quitting so reminders keep firing. The tray menu offers "Open Pencilcase" and "Quit Pencilcase", and clicking the tray icon restores the window.
- **Browser preview fallback** — when run outside Tauri (`npm run dev` in a browser), state is kept in `localStorage` with demo data so the UI can be developed without the Rust side.

## Tech Stack

| Layer | Tech |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, lucide-react icons |
| Fonts | Caveat, Outfit, Space Mono (Fontsource) |
| Styling | Hand-written CSS in `src/styles/` (hand-drawn pencil theme) |
| Desktop shell | Tauri 2 (Rust) |
| Backend | Rust — JSON persistence, notification scheduler, tray icon |
| Notifications | `tauri-plugin-notification`, `chrono` for local-time scheduling |

## Getting Started

### Prerequisites

- Node.js (for Vite / npm)
- Rust toolchain (stable) with Tauri 2 prerequisites for macOS
- macOS 11.0+

### Scripts

```bash
npm install          # install frontend dependencies
npm run dev          # Vite dev server only (browser preview on :1420)
npm run tauri dev    # run the full macOS desktop app
npm run build        # typecheck + production frontend build -> dist/
npm run tauri build  # build the macOS .app / .dmg bundle
npm run typecheck    # tsc --noEmit
```

## Project Structure

```
src/                     React frontend
  App.tsx                Root component, state, actions, shortcuts
  types.ts               Shared data model types
  main.tsx               React entry point
  components/
    Sidebar.tsx          Navigation between Desk / Lists / Calendar / Ledger
    DeskView.tsx         Daily overview
    ListsView.tsx        To-do lists & tasks
    CalendarView.tsx     Month calendar
    LedgerView.tsx       Income & expense sheets
    *Modal.tsx           Task, event, list/sheet, settings, confirm modals
    PencilDoodles.tsx    Hand-drawn SVG decorations & empty states
  lib/
    backend.ts           Tauri `invoke` bridge + browser localStorage fallback
    accents.ts           Shared accent colour palette
    dates.ts             Date keys, formatting, calendar math
    format.ts            Currency formatting & helpers
    id.ts                ID generation
  styles/                CSS split by area (base, shell, desk, lists, ...)

src-tauri/               Rust / Tauri backend
  src/main.rs            Binary entry point
  src/lib.rs             Tauri setup, commands, tray, window handling
  src/model.rs           Serde data model + `normalize` sanitising
  src/store.rs           Atomic JSON persistence (tmp file + rename)
  src/scheduler.rs       Reminder matching & desktop notifications
  src/seed.rs            Starter demo data ("demo desk")
  tauri.conf.json        App window, bundle & identifier config
  capabilities/          Tauri 2 ACL permissions
  icons/                 App & tray icons
```

## Architecture Notes

- **State flow**: the frontend holds the entire `AppState` in React state. Edits are debounced and sent to the Rust backend via `save_state`; initial data comes from `load_state`. Saving is debounced, with save-status shown in the UI.
- **Persistence**: written atomically to `~/Library/Application Support/com.pencilcase.app/pencilcase.json` (via Tauri's app data dir). A corrupt file is moved aside rather than deleted, and a fresh demo state is seeded. `reset_demo` restores the starter desk; wipe data is handled via settings.
- **Reminders**: `scheduler.rs` polls every 10 seconds, computes the local-time epoch for each event minus its lead time, and sends a desktop notification when due. A signature of `eventId|date|startTime|minutes` is stored in `notified_keys` so each reminder fires once; reminders older than a 10-minute grace window are silently retired, and stale keys are pruned. The set is kept Rust-side so the frontend can't accidentally re-arm reminders.
- **Normalization**: on load and save, `model::normalize` clamps reminder lead times (0 to 7 days), finite-checks entry amounts (abs, capped at 1e12), trims empty end times, and fills default currency (`USD`) / display name (`friend`).
- **Window behavior**: the close button hides the window instead of quitting (so reminders keep ticking); the tray icon/menu reopens it or quits. macOS "reopen" (Dock click) also restores the window.
- **Browser preview**: when `__TAURI_INTERNALS__` is absent, `backend.ts` serves demo data and persists to `localStorage`. Notification commands are disabled and return a friendly error.

## Data Model (summary)

- `TodoList` — id, name, emoji, colour, createdAt
- `Task` — listId, title, notes, done, dueDate, priority, createdAt, completedAt
- `CalendarEvent` — title, date (`YYYY-MM-DD`), startTime (`HH:MM`), endTime, notes, colour, reminderMinutes, createdAt
- `Sheet` — id, name, emoji, colour, createdAt
- `Entry` — sheetId, date, description, category, kind (`income` / `expense`), amount, createdAt
- `Settings` — displayName, currency, notificationsEnabled
- `AppState` — version + lists, tasks, events, sheets, entries, settings

## Tauri Commands

| Command | Purpose |
| --- | --- |
| `load_state` | Return the current persisted state |
| `save_state` | Normalize, store and persist new state |
| `reset_demo` | Replace state with the seeded demo desk |
| `test_notification` | Send a test desktop notification (if enabled) |
| `get_data_path` | Return the JSON data file path |
| `open_notification_settings` | Open macOS notification settings |

## Permissions

`src-tauri/capabilities/default.json` grants the main window `core:default` and `notification:default`.

## License / Author

Made locally with Rust and graphite by Naddy.
