---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/pages"]
---

Scope: the whole app shell (היום, לוח, סטטיסטיקה). Visitor mode: Operate. Native iOS (Ionic iOS mode) structure; HIG wins conflicts.

Job: mark each prayer במניין/ביחידות in one tap right after it, tick למדתי תורה, see the week; fill past days (שבת) from לוח or the banner; read per-prayer patterns in סטטיסטיקה.

## Direction contract

THESIS: Every day is a spine on the beit midrash shelf, and a prayer במניין earns its gold stamp. Refuses the habit-tracker default of green checkmarks, a flame and a heat grid.

OWN-WORLD: Flat leather hues, one per prayer and fixed on every tab: שחרית bottle green, מוסף plum, מנחה oxblood, ערבית navy, תורה brown. Gold leaf is the done state (darker gold in light mode for contrast). Shell is one solid dark leather block (toolbar with its title + date line, no transition flash, no scroll fade) with gold title type. Since spec decision 85 (the title page): titles, the row names on היום and the בקצרה answers on סטטיסטיקה are Frank Ruhl Libre bold, and everything else is SF; content sits on iOS grey-white (#f2f2f7) with white cells in light mode (since #78, which dropped the warm paper as too yellow), and on black with warm dark cells (#1d1a17) in dark mode; groups have 14px corners. No grain, gradient or texture.

STORY: The owner opens היום, sees today's date in Hebrew and Gregorian, taps במניין under שחרית, and watches that prayer's shelf gain a gold spine and its streak count tick up.

FIRST VIEWPORT: Leather band with the gold title היום centred in the toolbar, the settings gear at its end, and the date line centred under it (weekday · Hebrew date · the week's פרשה · Gregorian, holiday name). Below, an inset group with one row per applicable prayer: name (followed by the בית כנסת in secondary text while במניין), streak line (empty at a streak of 0, keeping its height), 7-day mini shelf at the trailing edge, and a full-width row of separate rounded buttons במניין | ביחידות (plus ק״ש בלבד on שחרית and ערבית), each 40px tall in a 44px tap area and outlined in the prayer's leather; the picked one fills with that leather, with gold lettering for במניין and white for the others; under שחרית, round תפילין and טלית checks (תפילין hidden on שבת, יום טוב and חול המועד). Then the Torah row (check, saved learning entries, grey ring hints from the last day with entries, and the הערה note line ending in a "+" that opens the learning sheet), then the השבוע ruled table. A horizontal swipe on the content steps the day; there is no הקודם / הבא bar (previous and next show only while focused, for VoiceOver and the keyboard).

FORM: Beit Midrash Shelf, candidate 5 of 7 (siddur, wall calendar, zmanim board, tallit, sefarim shelf, Jerusalem stone, parochet). seed:7bcf1fddce3b850e. Raises: flat colour only (zoo map); hue per prayer as data series (acetate manual); state as a mark in a fixed slot: gold spine / bare leather / short bare spine for ק״ש בלבד / empty dashed slot (timetable rack); stats as dense hairline-ruled tables with no card stack (high-density; streaks stay a separate table because they are all-time while the per-prayer table follows the השבוע/החודש/כל הזמנים switch, and Torah days get their own row so they never sit under במניין), led by a short facts panel, בקצרה (2026-12-14, spec decision 104: one inset group of two to four lines under the period switch, a footnote label, the answer in the title face and a footnote count; no gold, no card stack; the composition to match is `.impeccable/mocks/decision/insights-top.html`), then one trend chart of columns in the shelf's own materials (dashed outline for what was due, gold for במניין, bare leather for the rest); stamps in place, nothing reflows (ticket wallet); rows never move (split-flap). Signature move: the shelf, repeated as the 7-day mini shelf on היום, the per-day spine slots in לוח cells (with small תפילין and טלית marks under them, which are not shelf slots), and full-period shelves per prayer in סטטיסטיקה (השבוע and החודש only). No coloured row-edge borders. The title page (2026-11-15, seed:4582661ffd7c0989) is the owner's pick of three structures for היום inside this world; the composition to match is `.impeccable/mocks/decision/today-title-page.html`, with `title-page-today-dark.html`, `title-page-calendar.html` and `title-page-stats.html` for the other screens.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
