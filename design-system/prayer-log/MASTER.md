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
| Primary | `#92400E` | `--color-primary` |
| On Primary | `#FFFFFF` | `--color-on-primary` |
| Secondary | `#A16207` | `--color-secondary` |
| On Secondary | `#FFFFFF` | `--color-on-secondary` |
| Accent/CTA | `#6366F1` | `--color-accent` |
| On Accent/CTA | `#000000` | `--color-on-accent` |
| Background | `#FFFBEB` | `--color-background` |
| Foreground | `#0F172A` | `--color-foreground` |
| Card | `#FFFFFF` | `--color-card` |
| Card Foreground | `#0F172A` | `--color-card-foreground` |
| Muted | `#F8F3F0` | `--color-muted` |
| Muted Foreground | `#475569` | `--color-muted-foreground` |
| Border | `#F1E8E2` | `--color-border` |
| Destructive | `#DC2626` | `--color-destructive` |
| On Destructive | `#FFFFFF` | `--color-on-destructive` |
| Ring | `#92400E` | `--color-ring` |

**Color Notes:** Warm journal brown + ink violet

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

## Component Specs

### Buttons

```css
/* Primary Button */
.btn-primary {
  background: #6366F1;
  color: #000000;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}

.btn-primary:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* Secondary Button */
.btn-secondary {
  background: transparent;
  color: #92400E;
  border: 2px solid #92400E;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}
```

### Cards

```css
.card {
  background: #FFFBEB;
  border-radius: 12px;
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: all 200ms ease;
  cursor: pointer;
}

.card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-2px);
}
```

### Inputs

```css
.input {
  padding: 12px 16px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 200ms ease;
}

.input:focus {
  border-color: #92400E;
  outline: none;
  box-shadow: 0 0 0 3px #92400E20;
}
```

### Modals

```css
.modal-overlay {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: var(--shadow-xl);
  max-width: 500px;
  width: 90%;
}
```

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

Written by hand on 2026-12-16, in the design round that accepted this system. Everything above is the tool's own output, unedited. Where the two differ, this section wins.

## What above doesn't apply

- **The font import.** The app works offline, so it bundles Noto Sans Hebrew instead of loading it from Google.
- **Hover states and `cursor: pointer` styling.** It's a phone app. Press feedback takes their place (below).
- **The page pattern** (storytelling, calls to action) and the 768px and wider breakpoints. They are for websites.
- **The component CSS samples** (24px and 32px padding, `.btn-primary`, centred modals). Ionic's controls and half sheets stay. Sizes are below.
- **Heroicons or Lucide.** The app's one icon set is Ionicons.

## Colour

Light colours are in `tokens.css`. Dark colours are in `tokens-dark.css`: the tool makes one palette, so the dark one was derived from it by hand and accepted by the owner on the phone. Light or dark follows the phone.

| Mark | Colour | Cell icon | Mark in the 7-day table on היום | Bar in לוח and סטטיסטיקה |
|---|---|---|---|---|
| במניין | `primary` / `on-primary` | people | filled circle | filled, full height |
| ביחידות | `accent` / `on-accent` | person | ring | outlined, full height |
| ק״ש בלבד | `muted-foreground` / `card` | book | half-filled circle | filled, half height |
| Not marked | `muted-foreground` | none | short dash | short dash |
| Today, not marked yet | `muted-foreground` | none | small dot, 4px | blank |
| Doesn't apply that day, or before tracking | none | none | blank | blank |

- A mark is never told by colour alone: brown and violet have nearly the same brightness (1.36:1 in dark), so the icon or the shape always differs too.
- A done check (למדתי תורה, תפילין, טלית) is `primary`. Links and the selected tab are `primary`. A learning bar is `foreground`.
- In dark mode, unpicked cells, the + and unpicked switch buttons sit on `muted`, so they lift off the card.
- Contrast was checked on both palettes: every text pair is at least 4.5:1.

## Shape and size

| Thing | Value |
|---|---|
| Side margin, gap between cards | 16px, 12px |
| Card | radius 12px, 1px `border`, padding 10px 12px |
| Cell, switch button, + | radius 10px, 1px `border`, 44px tall, 8px apart; the three cells share the row's width in equal columns, and the + is 62px wide |
| Inside a cell | 18px icon, the state's word under it at 11px, both in the cell's one text colour |
| Prayer row | a 32px name line (name and streak at the start, place at the end), then the three cells on their own line |
| 7-day table | seven columns up to 26px, marks 18px (14px in the legend and over the count), count column 44px; the legend has four items: the three marks and the dash |
| Bars in לוח | five fixed places (שחרית, מוסף, מנחה, ערבית, learning), 5px wide, 14px tall, 2px apart |
| Bars in סטטיסטיקה | 6px wide, 14px tall, 2px apart, so 31 days fit beside the name at 375px; on large text they wrap |
| Round check | 24px, inside a 44px target |
| Shadow, card | `0 1px 2px rgb(146 64 14 / .08), 0 4px 14px rgb(146 64 14 / .09)`; dark `0 1px 2px rgb(0 0 0 / .4)` |
| Shadow, cell | `0 1px 2px rgb(146 64 14 / .12), 0 2px 5px rgb(146 64 14 / .07)`; dark `0 1px 2px rgb(0 0 0 / .35)` |
| Shadow, picked cell | `0 1px 2px rgb(15 23 42 / .2), 0 3px 8px rgb(15 23 42 / .16)`; dark `0 1px 3px rgb(0 0 0 / .5)` |

## Type

Noto Sans Hebrew everywhere except the recovery screen, which keeps the phone's font. Sizes are written in rem (17px = 1rem) so they follow the phone's text size: main screen title 26px/700, title beside a back button or in a sheet 17px/700, prayer name 18px/700, body 16 to 17px, streak 14px/600, date line 14px, place 13px, state words in the cells 11px (the size of iOS's own tab bar labels). Digits are fixed-width in tables, counts and streaks only.

## Motion

- **Press:** controls scale to .96 in 220ms, `ease-out`. Surfaces wider than about 200px change their fill instead.
- **Picking a cell or check:** colour and shadow change in 150ms.
- **Rows that come and go:** 250ms to open, 190ms to close, `cubic-bezier(0.77, 0, 0.175, 1)`, through `Expander`.
- **Focus:** 3px `ring` with a 2px offset.
- **Reduce Motion:** no scaling and no transitions; colour and fill still change.
- Nothing animates when a page first opens.

## Ionic values

Computed from the tokens: shade is 12% black, tint is 10% white, and the steps mix background and text in 5% steps.

| | Light | Dark |
|---|---|---|
| primary rgb / contrast rgb | 146,64,14 / 255,255,255 | 227,166,120 / 43,20,5 |
| primary shade / tint | #80380c / #9d5326 | #c8926a / #e6af86 |
| danger rgb / contrast rgb | 220,38,38 / 255,255,255 | 245,138,130 / 44,7,5 |
| danger shade / tint | #c22121 / #e03c3c | #d87972 / #f6968e |
| background rgb / text rgb | 255,251,235 / 15,23,42 | 20,16,13 / 244,238,232 |

`--ion-background-color-step-50` to `-950`, in order. `--ion-text-color-step-50` to `-950` are the same list reversed.

- **Light:** #f3f0e1 #e7e4d8 #dbd9ce #cfcdc4 #c3c2bb #b7b7b1 #ababa7 #9fa09e #939494 #87898a #7b7e81 #6f7277 #63676e #575b64 #4b505a #3f4551 #333947 #272e3d #1b2234
- **Dark:** #1f1b18 #2a2623 #36312e #413c39 #4c4844 #57534f #625e5a #6e6965 #797470 #847f7a #8f8a85 #9a9590 #a6a09b #b1aba6 #bcb6b1 #c7c2bc #d2cdc7 #ded8d2 #e9e3dd
