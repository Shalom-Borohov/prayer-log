# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** prayer-log
**Generated:** 2026-12-16 15:13:33
**Category:** Diary & Journal App
**Token files:** `tokens.json` (W3C Design Tokens Community Group JSON).
**CSS variables:** `tokens.css` (`:root` custom properties).
Token files are master-level only; `--page` overrides do not emit tokens.

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Primary | `#0369A1` | `--color-primary` |
| On Primary | `#FFFFFF` | `--color-on-primary` |
| Secondary | `#38BDF8` | `--color-secondary` |
| On Secondary | `#0F172A` | `--color-on-secondary` |
| Accent/CTA | `#16A34A` | `--color-accent` |
| On Accent/CTA | `#000000` | `--color-on-accent` |
| Background | `#F0F9FF` | `--color-background` |
| Foreground | `#0F172A` | `--color-foreground` |
| Card | `#FFFFFF` | `--color-card` |
| Card Foreground | `#0F172A` | `--color-card-foreground` |
| Muted | `#E7EFF5` | `--color-muted` |
| Muted Foreground | `#475569` | `--color-muted-foreground` |
| Border | `#E0F2FE` | `--color-border` |
| Destructive | `#DC2626` | `--color-destructive` |
| On Destructive | `#FFFFFF` | `--color-on-destructive` |
| Ring | `#0369A1` | `--color-ring` |
| Highlight | `#FFE2B0` | `--color-highlight` |
| Highlight Line | `#B45309` | `--color-highlight-line` |

**Color Notes:** Calm sky blue + done green

### Typography

- **Heading Font:** Noto Sans Hebrew
- **Body Font:** Noto Sans Hebrew
- **Mood:** hebrew, modern, RTL, clean, professional, readable
- **Google Fonts:** [Noto Sans Hebrew + Noto Sans Hebrew](https://fonts.googleapis.com/css2?family=Noto+Sans+Hebrew:wght@300;400;500;700&display=swap)

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Hebrew:wght@300;400;500;700&display=swap');
```

### Spacing Variables

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.25rem` | Tight gaps |
| `--space-sm` | `8px` / `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `16px` / `1rem` | Standard padding |
| `--space-lg` | `24px` / `1.5rem` | Section padding |
| `--space-xl` | `32px` / `2rem` | Large gaps |
| `--space-2xl` | `48px` / `3rem` | Section margins |
| `--space-3xl` | `64px` / `4rem` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle lift |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Cards, buttons |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modals, dropdowns |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Hero images, featured cards |

---

## Style Guidelines

**Style:** Soft UI Evolution

**Keywords:** Evolved soft UI, better contrast, modern aesthetics, subtle depth, accessibility-focused, improved shadows, hybrid

**Best For:** Modern enterprise apps, SaaS platforms, health/wellness, modern business tools, professional, hybrid

**Key Effects:** Improved shadows (softer than flat, clearer than neumorphism), modern (200-300ms), focus visible, measured contrast targets

### Page Pattern

**Pattern Name:** Scroll-Triggered Storytelling

- **Conversion Strategy:** Keep the narrative understandable without scroll-driven effects. Use progress indicator. Mobile: simplify animations. Keep DOM reading order complete; disable parallax and scroll-scrub under reduced motion. Pause scroll animation when offscreen or hidden and render each chapter in its final readable state under reduced motion.
- **CTA Placement:** End of each chapter (mini) + Final climax CTA
- **Section Order:** Intro hook > Chapter 1 (problem) > Chapter 2 (journey) > Chapter 3 (solution) > Climax CTA

---

## Anti-Patterns (Do NOT Use)

- ❌ Excessive decoration

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile

---

# App section: תפילות

Written by hand on 2026-12-16, in the design round that accepted this system. Everything above is the tool's own output, except the palette table and its colour note, replaced on 2026-12-17 with the blue and green palette the owner picked (#130, spec decision 122), and the tool's component CSS samples, which never applied and were removed then. Where the two differ, this section wins.

## What above doesn't apply

- **The font import.** The app works offline, so it bundles Noto Sans Hebrew instead of loading it from Google.
- **Hover states and `cursor: pointer` styling.** It's a phone app. Press feedback takes their place (below).
- **The page pattern** (storytelling, calls to action) and the 768px and wider breakpoints. They are for websites.
- **Component samples.** Ionic's controls and half sheets stay. Sizes are below.
- **Heroicons or Lucide.** The app's one icon set is Ionicons.

## Colour

Light colours are in `tokens.css`. Dark colours are in `tokens-dark.css`, under the `.ion-palette-dark` class: the tool makes one palette, so the dark one was derived from it by hand and accepted by the owner on the phone. Light or dark follows the phone unless הגדרות › מראה says otherwise (spec decision 123).

| Mark | Colour | Cell icon | Mark in the 7-day table on היום | Bar in לוח and סטטיסטיקה |
|---|---|---|---|---|
| במניין | `accent` / `on-accent` (green) | people | filled circle | filled, full height |
| ביחידות | `primary` / `on-primary` (blue) | person | ring | outlined, full height |
| ק״ש בלבד | `muted-foreground` / `card` | book | half-filled circle | filled, half height |
| Not marked | `muted-foreground` | none | short dash | short dash |
| Today, not marked yet | `muted-foreground` | none | small dot, 4px | blank |
| Doesn't apply that day, or before tracking | none | none | blank | blank |

- A mark is never told by colour alone: green and blue have nearly the same brightness (1.02:1 in dark, 1.8:1 in light), so the icon or the shape always differs too.
- A done check (למדתי תורה, תפילין, טלית) and the streak flame are `accent`. Links, the selected tab, picked switch buttons and today's circle in לוח are `primary`. A learning bar is `foreground`.
- Words that differ between two parallels have a `highlight` fill and a 2px `highlight-line` underline, so the fill is never the only sign (spec decision 127).
- In dark mode, unpicked cells, the + and unpicked switch buttons sit on `muted`, so they lift off the card.
- Contrast was checked on both palettes: every text pair is at least 4.5:1, and the במניין and ביחידות marks are at least 3:1 on the card and the page. Red text sits on `card`, not `muted`, where it would be 4.15:1.

## Shape and size

| Thing | Value |
|---|---|
| Side margin, gap between cards | 16px, 12px |
| Card | radius 12px, 1px `border`, padding 10px 12px |
| Cell, switch button, + | radius 10px, 1px `border`, 44px tall, 8px apart; the three cells share the row's width in equal columns, and the + is 62px wide |
| Inside a cell | 18px icon, the state's word under it at 11px, both in the cell's one text colour |
| Prayer row | a 32px name line (name and streak at the start, place at the end), then the three cells on their own line |
| Place name | as wide as its text plus 12px at each side, at least 44×44px, radius 10px; the text lines up with the cells' edge |
| Prayer row, large text | row narrower than 13em: the place on its own wrapping line under the cells; narrower than 7.5em: the cells stacked at full width, 8px apart, icon beside word (spec decision 120) |
| 7-day table | seven columns up to 26px, marks 18px (14px in the legend and over the count), count column 44px; the legend has four items: the three marks and the dash |
| Bars in לוח | five fixed places (שחרית, מוסף, מנחה, ערבית, learning), 5px wide, 14px tall, 2px apart |
| Bars in סטטיסטיקה | 6px wide, 14px tall, 2px apart, so 31 days fit beside the name at 375px; on large text they wrap |
| Round check | 24px, inside a 44px target. A learning row has one at its start: an empty ring on a hint, a green check on an entry |
| Shadow, card | `0 1px 2px` `primary` at 8%, `0 4px 14px` `primary` at 9%; dark `0 1px 2px rgb(0 0 0 / .4)` |
| Shadow, cell | `0 1px 2px` `primary` at 12%, `0 2px 5px` `primary` at 7%; dark `0 1px 2px rgb(0 0 0 / .35)` |
| Shadow, picked cell | `0 1px 2px` `foreground` at 20%, `0 3px 8px` `foreground` at 16%; dark `0 1px 3px rgb(0 0 0 / .5)` |

## Type

Noto Sans Hebrew everywhere except the recovery screen, which keeps the phone's font. Sizes are written in rem (17px = 1rem) so they follow the phone's text size: main screen title 26px/700, title beside a back button or in a sheet 17px/700, prayer name 18px/700, body 16 to 17px, streak 14px/600, date line 14px, place 13px, state words in the cells 11px (the size of iOS's own tab bar labels). The tab bar's own labels are 11px too, and stop growing at 16px (spec decision 125). Digits are fixed-width in tables, counts and streaks only.

## Motion

- **Press:** controls scale to .96 in 220ms, `ease-out`. Surfaces wider than about 200px change their fill to `muted` instead, and so does the place name at any width, because its width follows the name.
- **Picking a cell or check:** colour and shadow change in 150ms.
- **A saved mark (spec decision 124):** `pop`, 360ms `ease-out`: up to a peak at 35%, down to .98 at 65%, then rest. The peak is 1.06 for a cell, 1.25 for its icon, 1.2 for a round check (a learning row's too, when one tap logged it) and 1.25 for the streak, which starts 120ms later.
- **The day is complete:** `wave`, 360ms `ease-in-out`: each marked cell lifts 3px and grows to 1.04. It starts 480ms after the mark, once the streak has settled, and each row follows 70ms after the one above.
- The values of both are in `src/pages/today/mark-motion.css`. Cells are 8px apart, so a cell can grow by no more than 4px at each side.
- **Rows that come and go:** 250ms to open, 190ms to close, `cubic-bezier(0.77, 0, 0.175, 1)`, through `Expander`.
- **Focus:** 3px `ring` with a 2px offset. Where a card's edge or a neighbour would cover it (the place name, learning rows, לוח cells), the ring sits inside the control, with a -3px offset.
- **Reduce Motion:** no scaling, no pop, bump or wave, and no transitions; colour and fill still change.
- Nothing animates when a page first opens.

## Ionic values

`src/ionic-colors.css` mixes them from the tokens with `color-mix()`, so a new palette needs only the tokens: shade is 12% black, tint is 10% white, and the steps mix background and text in 5% steps. Only the `-rgb` triples are written by hand, once per mode, and must match the tokens.
