# Pencilcase 2.0

A hand-drawn, local-first home for tasks, plans & pennies — a cross-platform app for Windows, macOS, Linux and Android built with Tauri 2, React 19 and Rust.

No accounts, no cloud, no funny business: everything lives in one readable JSON file on your device.

## What's new in 2.0

- **Per-sheet currencies** — every ledger sheet has its own currency, chosen when the sheet is created or edited. The old single global currency is migrated onto existing sheets.
- **Currency conversions** — record money moving from one sheet to another at a dated exchange rate. Pencilcase creates the matching expense and income transfer rows and keeps a conversion log with the rate and rate date on both sheets.
- **Live dated rates + manual fallback** — fetch a rate for the chosen day from Frankfurter (ECB reference data), or type one manually if you're offline or the pair isn't published.
- **Calendar search** — search events by title from the calendar view and jump straight to the matching date.
- **Recurring events** — repeat events daily, weekly, monthly or yearly; month-end dates clamp to the last day of shorter months. Reminders follow every occurrence.
- **Friendly fresh start** — new installs open empty and ready for your own content instead of seeded demo data. Upgrades keep existing data, and Settings still has an explicit “Erase all content” action.
- **Installer releases** — Windows NSIS installer, macOS universal `.dmg`, Linux `.deb`/`.rpm` packages, and signed Android `.apk`/`.aab` builds. Upgrading an installed app keeps its local data.

## Features

- **Desk** — a daily overview with what's due today, upcoming (including recurring) events, a quick-add for tasks, a pencil tip, and a glance at the active sheet's monthly money.
- **Lists** — multiple to-do lists with emoji, colour and accent styling. Tasks support notes, due dates, priorities (low / medium / high), completion, and filtering by all / active / done.
- **Calendar** — an offline month calendar with events, start/end times, colour accents, title search, optional recurrence, and reminders (at start time, 10 minutes before, up to 7 days before). On desktop a background scheduler keeps ticking while the window is tucked into the tray; on Android it runs while the app process is alive.
- **Ledger** — spreadsheet-style income & expense tracking across multiple sheets, each with its own currency. Supports categories, per-sheet styling, totals, a savings/spending breakdown, and dated currency conversions between sheets.
- **Settings** — display name, notification toggle + test notification, data file location, and wipe-data.
- **Tray (desktop)** — closing the window hides Pencilcase instead of quitting so reminders keep firing. The tray menu offers “Open Pencilcase” and “Quit Pencilcase”, and clicking the tray icon restores the window. If a tray is unavailable, closing simply exits cleanly.
- **Responsive mobile layout** — on phones the sidebar becomes a compact top navigation bar, modals go full-width, and safe-area insets are respected.
- **Browser preview fallback** — when run outside Tauri (`npm run dev` in a browser), state starts empty and is kept in `localStorage`, with automatic migration of older browser preview data. Notification commands are disabled in the browser.

## Tech Stack

| Layer | Tech |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, lucide-react icons |
| Fonts | Caveat, Outfit, Space Mono (Fontsource) |
| Styling | Hand-written CSS in `src/styles/` (hand-drawn pencil theme) |
| App shell | Tauri 2 (Rust) — desktop + Android |
| Backend | Rust — JSON persistence, notification scheduler, desktop tray icon |
| Notifications | `tauri-plugin-notification`, `chrono` for local-time scheduling |
| Exchange rates | Frankfurter (`api.frankfurter.dev`) through `tauri-plugin-http`, with manual rate entry |

## Installers

Release builds are published outside the source tree:

- **Windows** — NSIS setup executable (`.exe`), installs per-user without requiring administrator rights.
- **macOS** — universal `.dmg` (Apple Silicon + Intel), drag `Pencilcase.app` into Applications.
- **Linux** — Debian/Ubuntu `.deb` and Fedora/RHEL `.rpm` packages.
- **Android** — signed universal `.apk` for direct installation and `.aab` for Google Play; supports Android 7.0+ (API 24) on `arm64-v8a`, `armeabi-v7a`, `x86` and `x86_64`.

Installing a newer version over an existing installation preserves the local data file. By default, uninstalling leaves your local data untouched; on Windows the uninstaller also shows an unchecked, opt-in “Delete app data” box. Explicit erasure is always available inside Settings.

The macOS build is ad-hoc signed, not notarized: the first launch may need right-click → **Open**, or allowing it under **System Settings → Privacy & Security**. The Android build is signed with a local release key; keep `android-signing/` (outside the release folder) private and backed up so future updates can be installed over this one.

## Getting Started

### Prerequisites

- Node.js (for Vite / npm)
- Rust toolchain (stable) with Tauri 2 prerequisites for your target platform
- Platform webview/build dependencies:
  - **Windows** — WebView2 (included with current Windows) and NSIS for the installer.
  - **Linux** — WebKitGTK, GTK 3, librsvg, appindicator/ayatana and `rpmbuild` for `.rpm` output. On Debian/Ubuntu: `sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev rpm`.
  - **macOS** — Xcode Command Line Tools; macOS 11.0+.
  - **Android** — JDK 17, Android SDK Platform 37 + Build-Tools, NDK `27.0.12077973`, and Rust Android targets (`rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`).

### Scripts

```bash
npm install          # install frontend dependencies
npm run dev          # Vite dev server only (browser preview on :1420)
npm run tauri dev    # run the full desktop app
npm run build        # typecheck + production frontend build -> dist/
npm run tauri build  # build desktop bundles for the current platform
npm run typecheck    # tsc --noEmit
npx tauri android init --ci   # generate/refresh the Android Studio project
npx tauri android build --apk --aab  # build release Android artifacts
cargo test --manifest-path src-tauri/Cargo.toml
```

### Cross-building installers from macOS

**Windows NSIS** (uses `cargo-xwin` and LLVM's `clang-cl`; install NSIS with `brew install nsis`). Keep the rustup shim ahead of Homebrew's `rustc` in `PATH`:

```bash
PATH="$HOME/.cargo/bin:/opt/homebrew/opt/llvm/bin:/opt/homebrew/bin:$PATH" \
  npx tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc
```

**macOS universal `.dmg`** (needs both `aarch64-apple-darwin` and `x86_64-apple-darwin` Rust targets):

```bash
npx tauri build --target universal-apple-darwin --bundles app,dmg
```

The CLI output is ad-hoc signed at the binary level; to ad-hoc sign the whole
`.app` bundle before replacing it in the `.dmg`:

```bash
codesign --force --deep --sign - --timestamp=none path/to/Pencilcase.app
```

**Android `.apk` + `.aab`** (from macOS; set `JAVA_HOME`, `ANDROID_HOME` and `NDK_HOME` first):

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME="$HOME/Library/Android/sdk"
export NDK_HOME="$ANDROID_HOME/ndk/27.0.12077973"
export PATH="$HOME/.cargo/bin:$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
npx tauri android build --apk --aab
```

Release signing is read from `src-tauri/gen/android/keystore.properties` when
present (format: `password`, `keyAlias`, `storeFile`); the file and keystore are
gitignored. Without it, the Gradle project builds an unsigned release.

**Linux `.deb`/`.rpm`** — either build on Linux with the dependencies above, or use a Linux container with the Tauri dependencies and Node/Rust toolchains installed, copy the project without `node_modules`, `src-tauri/target`, `.git` or `dist`, and run:

```bash
npm ci
npm run tauri build -- --bundles deb,rpm
```

The configured bundle targets are filtered per target OS: NSIS on Windows, `.deb` + `.rpm` on Linux, and `.app` + `.dmg` on macOS.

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
    CalendarView.tsx     Month calendar, search and recurrence-aware day panel
    LedgerView.tsx       Income & expense sheets, conversion log
    ConversionModal.tsx  Dated currency conversion form
    *Modal.tsx           Task, event, list/sheet, conversion, settings, confirm modals
    PencilDoodles.tsx    Hand-drawn SVG decorations & empty states
  lib/
    backend.ts           Tauri `invoke` bridge + browser localStorage fallback
    accents.ts           Shared accent colour palette
    dates.ts             Date keys, formatting, recurrence & calendar math
    format.ts            Currency/rate formatting & helpers
    id.ts                ID generation
    rates.ts             Frankfurter exchange-rate lookup
  styles/                CSS split by area (base, shell, desk, lists, ...)

src-tauri/               Rust / Tauri backend
  src/main.rs            Binary entry point
  src/lib.rs             Tauri setup, commands, tray, window handling
  src/model.rs           Serde data model + v2 migration & `normalize`
  src/store.rs           Atomic JSON persistence (tmp file + rename)
  src/scheduler.rs       Reminder matching (including recurrence) & notifications
  gen/android/           Generated Android Studio/Gradle project
  tauri.conf.json        App window, bundle & identifier config
  capabilities/          Tauri 2 ACL permissions (desktop-schema + mobile-schema)
  icons/                 App, tray, Android & iOS icons
```

## Architecture Notes

- **State flow**: the frontend holds the entire `AppState` in React state. Edits are debounced and sent to the Rust backend via `save_state`; initial data comes from `load_state`. Saving is debounced, with save-status shown in the UI.
- **Persistence**: written atomically to the platform app-data folder: `~/Library/Application Support/com.pencilcase.app/pencilcase.json` on macOS, `%APPDATA%\com.pencilcase.app\pencilcase.json` on Windows, `~/.local/share/com.pencilcase.app/pencilcase.json` on Linux (paths may vary by desktop environment), and app-private storage on Android (the exact path is shown in Settings). A corrupt file is moved aside rather than deleted and the app starts fresh. New installs start empty; wipe data is handled in Settings.
- **Migration**: v1 files (with a single `settings.currency`) are upgraded on load to version 2: that currency is copied onto existing sheets and removed from settings. Missing v2 fields receive safe defaults (`USD` sheet currency, no recurrence, no conversions). The store is normalized on both load and save.
- **Reminders**: `scheduler.rs` polls every 10 seconds and expands recurring events over a local-date window (2 days behind through 8 days ahead), covering the maximum 7-day reminder lead time. It computes the local-time epoch for each occurrence minus its lead time and sends a notification when due. A signature of `eventId|occurrenceDate|startTime|minutes` is stored in `notified_keys` so each occurrence fires once; reminders older than a 10-minute grace window are silently retired, and keys for deleted/edited events or past occurrences are pruned. The set is kept Rust-side so the frontend can't accidentally re-arm reminders. On Android, notification permission is requested at launch (when reminders are enabled) and from Settings; Android may suspend background work, so reminders are most reliable while the app is open or recently active.
- **Normalization**: `model::normalize` sets schema version 2, migrates the legacy currency, uppercase/normalizes sheet and conversion currencies, clamps reminder lead times (0 to 7 days), finite-checks amounts and conversion rates (capped at 1e12), clears empty conversion IDs/end times, and fills the default display name (`friend`).
- **Foreign exchange rates**: in the Tauri app (desktop and Android), rate requests go through `tauri-plugin-http` from Rust so they are not blocked by webview CORS; the capability scope allows only `https://api.frankfurter.dev/*`. Browser preview uses regular `fetch` and falls back to manual rate entry if CORS or the network blocks it.
- **Conversions**: recording a conversion creates a `Conversion` record plus two `Entry` rows in one state update: an expense on the source sheet and an income on the destination sheet, both categorised `Transfer` and linked by `conversionId`. Deleting a conversion removes both linked rows.
- **Window behavior (desktop)**: the close button hides the window instead of quitting when a tray is available (so reminders keep ticking); the tray icon/menu reopens it or quits. On macOS, clicking the Dock icon (“reopen”) also restores the window. On Android, the system back button and app switcher behave normally.
- **Browser preview**: when `__TAURI_INTERNALS__` is absent, `backend.ts` serves an empty state (migrating legacy `pencilcase.browser.state.v1` data when present) and persists to `pencilcase.browser.state.v1`. Notification commands are disabled and return a friendly error. In the Tauri app, notification permission is checked/requested through `@tauri-apps/plugin-notification` before sending reminders.

## Data Model (summary)

- `TodoList` — id, name, emoji, colour, createdAt
- `Task` — listId, title, notes, done, dueDate, priority, createdAt, completedAt
- `CalendarEvent` — title, date (`YYYY-MM-DD`), startTime (`HH:MM`), endTime, notes, colour, reminderMinutes, recurrence (`none` / `daily` / `weekly` / `monthly` / `yearly`), createdAt
- `Sheet` — id, name, emoji, colour, currency, createdAt
- `Entry` — sheetId, date, description, category, kind (`income` / `expense`), amount, conversionId (optional), createdAt
- `Conversion` — id, date, fromSheetId, toSheetId, fromCurrency, toCurrency, fromAmount, toAmount, rate, rateDate, note, createdAt
- `Settings` — displayName, notificationsEnabled (v1 `currency` is read only for migration and never written back)
- `AppState` — version (`2`) + lists, tasks, events, sheets, entries, conversions, settings

## Tauri Commands

| Command | Purpose |
| --- | --- |
| `load_state` | Return the current persisted state |
| `save_state` | Normalize, store and persist new state |
| `test_notification` | Send a test notification (if enabled) |
| `get_data_path` | Return the JSON data file path |
| `open_notification_settings` | Open the platform's notification settings |

## Permissions

`src-tauri/capabilities/default.json` grants the main window `core:default`, `notification:default`, and `http:default` scoped to `https://api.frankfurter.dev/*`. Tauri generates desktop and mobile schema variants under `src-tauri/gen/schemas/`.

## License

Pencilcase is open source under the [MIT License](LICENSE).

Made locally with Rust and graphite by Naddy.
