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

CI (`.github/workflows/ci.yml`) runs lint, test and build on PRs. `deploy.yml` deploys to GitHub Pages on every push to `main`, with base path `/prayer-log/`. `worker.yml` runs the tests and the Worker's type check (`tsconfig.worker.json`), then deploys the reminder Worker to Cloudflare on pushes to `main` that touch it, using the `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `VAPID_PRIVATE_KEY` secrets. The Worker also deploys on `package.json` and lock changes, so a dependency bump can't ship it untested. All three run Vitest directly with `--maxWorkers=3`, because the 25% in `npm test` is for the laptop and leaves one worker on GitHub's 4-core machine.

- `ios-screenshot.yml` screenshots the picked branch in Safari, light and dark, on an iPhone SE (2nd generation) simulator in Hebrew, Israel region and time. Run it by hand from the Actions tab (a branch cut before the workflow needs main merged in), or by a PR that edits it. It needs the `xcode-27` runner, the only one with iOS 27 simulators. It marks the branch's version as seen first, so מה חדש doesn't cover היום. The shots show a Safari tab, not the Home Screen app, so compare them with Safari on the phone.
- `dependabot.yml` opens weekly PRs, only for versions out at least 7 days: npm minors and patches grouped, each npm major alone, and all actions together. It ignores majors of `react-router` and `react-router-dom`, because Ionic React 9.1's router accepts only 6 and 7 (the app is on 7 since #120, for a trivy CVE), and of `@types/node`, which follows CI's Node 26. The config matches the sibling apps'.
- `overrides` in `package.json` lifts `domutils` to 4 for a trivy CVE. It comes in through Ionic React's `@stencil/react-output-target`, whose `html-react-parser` 5 still asks for 3; none of it is in the app's bundle. Drop the override once `npm ls domutils` shows 4.1 or later without it.
  - Two more lift build tools for Dependabot alerts (#154). `glob` goes to 15 because `workbox-build` 7.4 asks for 11: drop it once Workbox asks for 15.0.14 or later. `ws` goes to 8.23.4 because `miniflare` pins an older one: drop it once `wrangler` brings 8.23.4 or later.
  - Never override `minimatch` on its own. Version 11 under `glob` 11 empties the offline file list while the build still passes (Workbox #3594). `test/unit/precache.test.ts` fails when that happens.

## Sources of truth

- `docs/specs/2026-10-28-prayer-log-design.md`: numbered product decisions and assumptions.
  - New behaviour is added there as a new numbered decision: "(added YYYY-MM-DD)". A change to an existing decision rewrites that item in place (same number, updated "why").
  - Check it before changing any status, streak, count or navigation rule.
- `PRODUCT.md`: product principles. Logging a prayer is one tap, and the app follows native iOS conventions.
- `design-system/prayer-log/MASTER.md`: the look (Soft UI, light and dark), with its colours and fonts in `tokens.css` and `tokens-dark.css` beside it.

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
  - Every write to one day goes through `updateDay` in `repo.ts`; `renamePlace`, which rewrites every day in one transaction, passes each through `normalizeDay` instead. `updateDay` normalises the record (places are kept only for prayers marked `minyan`) and deletes the row when `isEmptyDay` says it's empty.
  - Absent keys mean "not marked": optional fields are stored only when they have a value.
  - Pages read through `useAllDays()` (`useLiveQuery`) and derive everything else in render.
- **`src/data/backup.ts`**: a valibot schema for the backup file.
  - The backup format stays `version: 1`. New `DayRecord` fields must be optional so old backups still import; `test/unit/backup.test.ts` has a test for this.
- **`src/data/parallels/`**: the Talmud parallels (spec decisions 126 to 128), generated by `tools/parallels/` (its README has the steps); don't edit the JSON by hand. `loadParallels.ts` fetches the tractate files instead of importing them, because browsers remember a failed `import()` and a retry would fail too. The service worker precaches them, which is why `json` is in `globPatterns`.
- **`src/pages/<feature>/`**: one folder per tab (today, calendar, stats, settings). Each has its own `copy.ts` and CSS.
  - `DayView` serves both the היום tab and days opened from לוח.
  - Navigating into the future is blocked everywhere (spec decision 7).
- **`src/copy/`** and each page's `copy.ts`: every user-visible string is an `as const` copy constant. Strings with values are functions. Don't inline Hebrew text in components.
- **UI**: Ionic React in iOS mode.
  - Overlays use the hooks (`useIonActionSheet`, `useIonAlert`, `useIonToast`).
  - Styling is plain CSS. `main.tsx` imports the design system's tokens, then `ionic-colors.css` (Ionic's colour sets, with shades and steps mixed from the tokens) and `theme.css`, which maps the tokens to the app's variables.
  - Dark mode is the `ion-palette-dark` class on `<html>`, so every dark rule goes under `.ion-palette-dark`, never a `prefers-color-scheme` query. `src/appearance/` sets the class from the מראה choice in הגדרות or the phone (spec decision 123). It is imported by `main.tsx` and `pages/settings`, and imports only `hooks`. An inline script in `index.html` sets the class before the first paint, and `test/unit/appearance.test.ts` checks that it agrees with the module.
  - `public/favicon.svg` is the app icon. `icon-512.png`, `icon-192.png` and `apple-touch-icon.png` are rendered from it with `rsvg-convert -w <size> -h <size> -b '#0b1218'`, so they stay opaque.
  - The page `body` has the background colour, and `index.html` has a static `.status-bar-strip` (styled in `page-header.css`). iOS 26 colours the installed app's status bar from these, not from `theme-color` (spec decision 20), so keep both. Don't give the strip `pointer-events: none`: Safari then skips it and hazes the top of the header.
- **`src/navigation/`**: path helpers, and two guards that `main.tsx` installs (spec decision 84). `edgeSwipe.ts` blocks iOS's own edge swipe within 20px of either edge unless the touch starts on a control; `tapGuard.ts` ignores taps while an Ionic page transition animates, for at most 1s.
- **`src/reminder/`**, **`src/sw.ts`** and **`worker/`**: the evening reminder (spec decision 89).
  - The service worker is built with `injectManifest` from `src/sw.ts`. It keeps the prompt update flow and adds the `push` and `notificationclick` handlers. Its text comes from `src/sw/notification.ts`, and the tap opens היום through `src/sw/openToday.ts`.
  - `useReminderSync` (in `Tabs`) sends the Worker one record whenever the subscription, time or today's completeness changes. A failed sync is kept in `syncFailure.ts` (localStorage). הגדרות and the דיווח sheet show it (spec decision 102).
  - `worker/` is a Cloudflare Worker (cron every 15 minutes, KV `SUBS`) that shares `src/reminder/record.ts` and `src/domain/logicalDay.ts`. `worker/.dev.vars` holds the VAPID private key and is gitignored.
- **`src/usage/`**: usage tracking with PostHog (spec decision 103), started from `main.tsx` and off unless the build has `VITE_POSTHOG_TOKEN` (set only by `deploy.yml`). `scrubEvent.ts` removes digits and all but a short list of attributes from every event, and `controlNames.ts` names the Ionic controls PostHog can't read. Pages and `components/MarkBars` import `NO_CAPTURE_CLASS` from it: a new place that shows typed text, learning or a summary of a day's marks needs it, since Hebrew-letter numbers survive the scrub and PostHog also reports taps and swipes on plain elements.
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
