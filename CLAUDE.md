# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

תפילות: a personal, offline-only iPhone PWA for logging each day's prayers (במניין / ביחידות / ק״ש בלבד), Torah learning, תפילין and טלית, with streaks and stats. Hebrew, RTL. There is no account, and the log has no server: all data lives in IndexedDB on the device, and a JSON backup file can be exported and imported. Two things leave the phone: the opt-in evening reminder (spec decision 89), for which a Cloudflare Worker in `worker/` holds the push subscription and sends the push, and usage events to PostHog (spec decision 103).

## Commands

- `npm run dev`: Vite dev server at `http://localhost:5173/prayer-log/`.
  - The app uses a hash router, so deep links look like `/prayer-log/#/tabs/calendar`.
- `npm test`: the whole Vitest suite (jsdom, `--maxWorkers=25%`).
  - One file: `npx vitest run test/unit/repo.test.ts`
  - One test by name: `npx vitest run test/ui/today.test.tsx -t "marks a prayer"`
- `npm run lint`: oxlint.
- `npm run build`: `tsc -b && vite build`. This is the type check; there is no separate `tsc` script.
  - `vite.config.ts` stamps the `package.json` version and the build time into `__APP_VERSION__` / `__APP_BUILT_AT__`, which הגדרות shows.

Every PR that ships raises `version` in `package.json`: the minor number for features, the patch number for fixes (spec decision 22). The same PR adds a release to `src/appUpdate/changelog.ts`: short Hebrew lines for what the user will notice, under `features` and `fixes`. The phone shows them once after updating (spec decision 25). PRs that change only CI, docs, tests or dependencies (Dependabot's), or that restructure code without changing what it does, keep the version and add no release.

CI (`.github/workflows/ci.yml`) runs lint, test and build on PRs. `deploy.yml` deploys to GitHub Pages on every push to `main`, with base path `/prayer-log/`. `ios-screenshot.yml`, run by hand from the Actions tab or by PRs that edit it, screenshots the picked branch in Safari on the iOS simulator (spec decision 55). `worker.yml` runs the tests and the Worker's type check (`tsconfig.worker.json`), then deploys the reminder Worker to Cloudflare on pushes to `main` that touch it, using the `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `VAPID_PRIVATE_KEY` secrets. `dependabot.yml` opens weekly grouped update PRs for npm and the actions (spec decision 94).

## Sources of truth

- `docs/specs/2026-10-28-prayer-log-design.md`: numbered product decisions and assumptions.
  - New behaviour is added there as a new numbered decision: "(added YYYY-MM-DD, extends/clarifies N)".
  - Check it before changing any status, streak, count or navigation rule.
- `DESIGN.md` and `.impeccable/` (`design.json`, `surfaces/`): the visual system, "The Beit Midrash Shelf". When a visual change alters what they describe, update them too.
- `PRODUCT.md`: product principles. Logging a prayer is one tap, and the app follows native iOS conventions.

## Architecture

The code is split into layers, and imports go downward only: `pages` → `data` / `domain` → `copy`. `Tabs`, `pages/settings` and `recovery` also import `appUpdate`, which keeps its own release logic and seen-version storage and imports only `copy` and `sheets`. `appUpdate`, `pages/today` and `pages/settings` import `sheets`, which holds what more than one feature's `IonModal` needs and imports only `copy`: the half-sheet props, and `nameSheet`, which every `IonModal` passes as `onWillPresent` so VoiceOver gets the sheet's name and a Hebrew grabber label (spec decision 95). `Tabs` and `pages/settings` also import `reminder`, which keeps the reminder setting and push subscription and imports `data`, `domain`, `copy` and `hooks`.

- **`src/domain/`**: pure functions over `DayRecord[]`, with no React and no Dexie.
  - Types live in `types.ts`.
  - Streaks, totals, shelves, backfill, places and Hebrew-calendar logic each live in their own module.
  - Holidays come from `@hebcal/core` with the Israel schedule (`hebrewCalendar.ts`).
- **`src/domain/logicalDay.ts`**: day boundaries.
  - A logical day rolls over at 03:00, so ערבית at 00:30 belongs to the previous date.
  - Dates are `'YYYY-MM-DD'` strings everywhere. Convert to `Date` only through `parseIsoDate` / `toIsoDate`, which pin the time to noon so DST can't shift the date.
- **`src/data/`**: the Dexie database `prayer-log`, with a single table `days` keyed by `date`.
  - Every write goes through `updateDay` in `repo.ts`. It normalises the record (places are kept only for prayers marked `minyan`) and deletes the row when `isEmptyDay` says it's empty.
  - Absent keys mean "not marked": optional fields are stored only when they have a value.
  - Pages read through `useAllDays()` (`useLiveQuery`) and derive everything else in render.
- **`src/data/backup.ts`**: a valibot schema for the backup file.
  - The backup format stays `version: 1`. New `DayRecord` fields must be optional so old backups still import; `test/unit/backup.test.ts` has a test for this.
- **`src/pages/<feature>/`**: one folder per tab (today, calendar, stats, settings). Each has its own `copy.ts` and CSS.
  - `DayView` serves both the היום tab and days opened from לוח.
  - Navigating into the future is blocked everywhere (spec decision 7).
- **`src/copy/`** and each page's `copy.ts`: every user-visible string is an `as const` copy constant. Strings with values are functions. Don't inline Hebrew text in components.
- **UI**: Ionic React in iOS mode.
  - Overlays use the hooks (`useIonActionSheet`, `useIonAlert`, `useIonToast`).
  - Styling is plain CSS with tokens in `theme.css`. On marks, gold means only done (a prayer במניין, a day of learning or a checked round check; `DESIGN.md`, The Gold Means Minyan Rule). The shell and the accents listed under Colors in `DESIGN.md`, such as the backfill banner and holiday dates in לוח, use it too.
  - The page `body` is leather, and `index.html` has a static `.status-bar-strip` (styled in `leather-header.css`). iOS 26 colours the installed app's status bar from these, not from `theme-color` (spec decision 20), so keep both. Don't give the strip `pointer-events: none`: Safari then skips it and hazes the top of the header.
- **`src/navigation/`**: path helpers, and two guards that `main.tsx` installs (spec decision 84). `edgeSwipe.ts` blocks iOS's own edge swipe within 20px of either edge unless the touch starts on a control; `tapGuard.ts` ignores taps while an Ionic page transition animates, for at most 1s.
- **`src/reminder/`**, **`src/sw.ts`** and **`worker/`**: the evening reminder (spec decision 89).
  - The service worker is built with `injectManifest` from `src/sw.ts`. It keeps the prompt update flow and adds the `push` and `notificationclick` handlers. Its text comes from `src/sw/notification.ts`, and the tap opens היום through `src/sw/openToday.ts`.
  - `useReminderSync` (in `Tabs`) sends the Worker one record whenever the subscription, time or today's completeness changes. A failed sync is kept in `syncFailure.ts` (localStorage). הגדרות and the דיווח sheet show it (spec decision 102).
  - `worker/` is a Cloudflare Worker (cron every 15 minutes, KV `SUBS`) that shares `src/reminder/record.ts` and `src/domain/logicalDay.ts`. `worker/.dev.vars` holds the VAPID private key and is gitignored.
- **`src/usage/`**: usage tracking with PostHog (spec decision 103), started from `main.tsx` and off unless the build has `VITE_POSTHOG_TOKEN` (set only by `deploy.yml`). `scrubEvent.ts` removes digits and all but a short list of attributes from every event, and `controlNames.ts` names the Ionic controls PostHog can't read. Pages and `components/Shelf` import `NO_CAPTURE_CLASS` from it: a new place that shows typed text, learning or a summary of a day's marks needs it, since Hebrew-letter numbers survive the scrub and PostHog also reports taps and swipes on plain elements.
- **`src/recovery/`**: an error boundary above `IonApp`, and a plain screen with no Ionic and no router that can still export and import a backup and apply a waiting update (spec decisions 32, 42, 43).
- **`src/appUpdate/`**: the update bar, the "מה חדש" sheet and `changelog.ts`, rendered by `Tabs.tsx` and הגדרות (spec decisions 24, 25). `useAppUpdate` is shared with the recovery screen.
  - `registerType: 'prompt'`, so a new service worker waits until the user taps "עדכון" (`UpdateBar`, through `useRegisterSW`).
  - `updateChecks.ts` calls `registration.update()` when the app becomes visible and every hour. iOS doesn't check on its own when a Home Screen app resumes.
  - The last seen version is kept in `localStorage`, outside the backup. `test/setup.ts` marks the running version as seen before each test, so the sheet stays out of unrelated tests.

## Tests

- Tests live in `test/unit` (domain and data) and `test/ui` (pages rendered with `renderAt(path)`).
- Storage isn't mocked: `fake-indexeddb` backs the real Dexie db. Call `resetDb` in `beforeEach`, and assert against `db.days` / `allDays()`.
- Use `freezeDate` (in `test/helpers/clock.ts`) to pin "today". It fakes only `Date`.
- `test/helpers/overlays.ts` drives Ionic action sheets and alerts, and `test/helpers/dayRows.ts` finds and marks prayer rows.
- jsdom has no layout, so check CSS changes in a browser.
