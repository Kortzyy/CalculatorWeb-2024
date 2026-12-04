# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/calculatorweb/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below. (No page overrides exist yet: all 8 pages follow this file.)

---

**Project:** CalculatorWeb
**Written:** 2026-12-04 for the premium redesign of all 8 pages; revised the same day for the **Neo-Tactile** direction
**Category:** Utility tool (calculator and unit converter), dark-first
**Design dials:** Variance 3/10 (centered, minimal) · Motion low (CSS transitions only, no GSAP) · Density standard, compact on short screens
**CSS variables:** `tokens.css` here is a reference copy of the `:root` block in `assets/css/base.css`. The pages load `base.css`; edit tokens there first.

**How this file was made:** the brief asked for the skill's generator (`search.py "calculator unit converter premium dark" --design-system --variance 3 --persist --tokens css -p "CalculatorWeb"`). The generator could not be run in the environment this redesign was built in, so this file was written by hand from the skill's own data (`styles.csv`, `typography.csv`, `google-fonts.csv`, `ux-guidelines.csv`, `icons.csv`, `references/quick-reference.md`, `references/pro-rules.md`), following the generator's section layout. The second revision follows a "Neo-Tactile UI Kit" reference picture from the project owner: its look (glass, tactile pills, glow), not its content.

---

## Global Rules

### Style

- **Base style:** Glassmorphism on a dark, top-left-lit backdrop + Soft UI (tactile) keys. One frosted glass card per page, a dark inset screen, light pill keys that press in.
- **Two accent roles, one hue family:** blue (`#2F6BEB`) marks what is active or primary (the = key, selected segments and units, the current page, the base in use). Cyan (`#22D3EE`) is light: the card rim and glow, the focus ring and the loading ring. A selected item is always **blue fill + cyan ring**, so state never depends on hue alone.
- **No page scrolls.** Every page fits one screen, from short phones to wide desktops (see Layout). Long lists (every unit, rate details, BMI ranges) live in a Details sheet, opened from the card.
- **One product:** the same app shell, card width, header position, key hierarchy and form pattern on all 8 pages.

### Color Palette

All colors come from tokens named by role. No raw hex in component rules, except the gray function-key gradient, which has one use.

| Role | Value | CSS Variable |
|------|-------|--------------|
| Page base | `#0A0C10` | `--color-bg` |
| Backdrop | cool light at the top left (`rgba(196,206,222,.42)`), faint blue and cyan glows, `#181C22 → #08090C` | `--backdrop` |
| Glass card | white sheen at the top left over `rgba(82,88,99,.84) → rgba(38,42,49,.9)`, `blur(24px) saturate(140%)` | `--glass-hero`, `--glass-blur` |
| Glass panels (sidebar, History, Details) | `rgba(26,30,37,.74)` | `--glass-panel` |
| Glass edge | `rgba(255,255,255,.12)` | `--glass-edge` |
| Inset (screen, fields, lists) | `rgba(6,8,12,.55)` / strong `.7` | `--color-inset`, `--color-inset-strong` |
| Light pill (digits, pickers, choices) | `#F6F7F9 → #DDE2E9` | `--pill` |
| Tinted pill (operators) | `#E8EFFE → #CCDAF8` | `--pill-tint` |
| Text on glass | `#F5F7FA` | `--color-text` |
| Muted text on glass | `#C4CBD5` | `--color-text-muted` |
| Placeholder | `#9AA3AF` | `--color-text-placeholder` |
| Ink on pills | `#12161C` / muted `#4A5361` | `--color-ink`, `--color-ink-muted` |
| **Blue (active, primary)** | `#2F6BEB` | `--color-accent` |
| Blue text on glass / on pills | `#A8C7FF` / `#1E4FCC` | `--color-accent-text`, `--color-accent-ink` |
| Blue tint (selected row) | `rgba(59,130,246,.24)` | `--color-accent-subtle` |
| On blue | `#FFFFFF` | `--color-on-accent` |
| **Cyan (glow, rings)** | `#22D3EE` | `--color-glow` |
| Focus ring | `#3BDDF5` | `--color-focus-ring` |
| Danger on glass / on pills | `#FFADA6` / `#B42318` | `--color-danger`, `--color-danger-ink` |
| Warning | `#FFD27A` | `--color-warning` |
| Field edge | `#B4BCC7` | `--color-border-control` |
| Divider | `rgba(255,255,255,.10)` | `--color-border-subtle` |
| BMI data colors | `#8EC5FF` `#5EE6A8` `#FFD27A` `#FF9A90` | `--color-data-*` |
| Scrim | `rgba(4,6,10,.62)` | `--color-scrim` |

**Contrast, measured on real pixels** (every text run on all 8 pages at 6 sizes, with the menu, History and Details open; text hidden, screenshot taken, each run measured against the pixels under it, so the glass, gradients and glows count):

- All text passes 4.5:1. Lowest: the History button label, 4.66:1 at 1280×720. White on blue is 4.75:1. Muted labels on the card are 5.1:1 or more.
- Field edges are 3:1 or more against the glass next to them.
- Gray function keys and the blue = key are told apart from the card by their labels (5.3:1 and more) and shape; WCAG 1.4.11 does not require a 3:1 fill for labeled buttons. Selected states add the cyan ring, which clears 3:1 against the dark tracks.

### Typography

- **UI and display:** Inter Variable, self-hosted woff2 in `assets/fonts/` (latin, latin-ext and greek subsets with `unicode-range`), `font-display: swap`, `system-ui` fallback. No font CDN, so the converters work offline.
- **Programmer screen and readouts:** JetBrains Mono, self-hosted latin subset.
- `font-variant-numeric: tabular-nums` on every number: results, readouts, inputs, history and info lists.

| Token | Size | Use |
|------|------|-----|
| `--text-xs` | 12px | Tags, readout labels, unit names in pickers (the floor: no text is smaller) |
| `--text-sm` | 14px | Field labels, helper and error text, notes, Details lists |
| `--text-md` | 16px | Body, inputs (never below 16px, so iOS does not zoom) |
| `--text-lg` | 20px | Keys, value inputs, history results |
| `--text-xl` | 24px | Page title on desktop, operator glyphs |
| `--display-xl/l/m/s` | 60 / 48 / 36 / 28px max | Result, scaled by the screen's width (`cqi`); smaller caps on short screens |

- Weights: 300 for the result, 400 body, 500 keys and labels, 600 titles and selected items.
- **The screen is the hero:** the result is large and light, right-aligned, with the muted expression line above it. Long results step down through `data-size="xl|l|m|s"` (set by the scripts, sized here in CSS) and wrap rather than get cut off.

### Spacing

| Token | Value | Use |
|------|-------|-----|
| `--space-xs` | 4px | Icon and text gaps, field stacks on short screens |
| `--space-sm` | 8px | Key gaps on dense pads, form stacks on short screens |
| `--space-ms` | 12px | Key gaps, form stacks |
| `--space-md` | 16px | Card stack gap on tablets and desktops |
| `--space-lg` | 24px | Main column padding, sheet padding |
| `--space-xl` | 32px | Main column side padding on desktop |

Card padding (`--card-pad`) is 14px on phones and 10px under 640px tall (the Programmer uses 10px and 8px), 22px on tablets and desktops (16px in windows under 760px tall).

### Radius

| Token | Value | Use |
|------|-------|-----|
| `--radius-sm` | 10px | Tags, small chips |
| `--radius-md` | 14px | Rows, small buttons |
| `--radius-lg` | 22px | Screens, lists, pickers, sheets |
| `--radius-xl` | 28px | Side panels |
| `--radius-card` | 32px | Calculator card |
| `--radius-full` | 999px | Keys, fields, segments, choices, buttons |

### Elevation and light

| Token | Use |
|------|-----|
| `--shadow-card` + `--card-halo` | The card's drop shadow; on tablets and desktops a soft cool halo behind it |
| Cyan side glows (in `.calculator`) | Cyan light spilling from the left and lower right edges, like the reference |
| `.calculator::before` | 1.5px conic rim, cyan along the left and lower right, masked to the edge |
| `--pill-shadow` / `--pill-shadow-pressed` | Raised pill (top highlight, lower shade, drop shadow) / pressed in |
| `--shadow-inset` | Sunken screen, fields and lists |
| `--highlight-top` | Faint top edge on glass |

The glass falls back to solid panels of the same tone where `backdrop-filter` is not supported.

### Layout (no page scrolls)

- Breakpoints: 600 (landscape two-column layout below 520px tall) · 768 (floating card) · 1024 (sidebar) · 1280 (docked History). Media queries cannot read custom properties, so these are written out.
- `html` and `body` never scroll; `.app` is `100dvh`. `.main` can scroll, but only as a last resort on screens smaller than everything below.
- **Keypads size from their shortest rows.** On its own a key block is only as tall as its rows at `--row-min`; it takes the free space first (up to `--key-max` a row) and the screen gets the rest. So a card always shrinks to fit, and on a screen too short even for that, the keys stay inside the card and the page scrolls instead of spilling.
- **`--row-min` is 44px**, and **34px** on short screens: phones under 640px tall (upright) or under 390px (on their side), and tablet or desktop windows 521–759px tall. The project owner chose smaller keys over scrolling on short screens; 34px is still above the 24px minimum of WCAG 2.2 (2.5.8). Segments, readouts, choices and copy buttons follow `--row-min` too.
- **Converters** fill the screen on phones (the result screen grows); on tablets and desktops the card is as tall as its content.
- **The header never moves** between pages on desktop: it sits where it would if the tallest card (a keypad, `--card-h: 46rem`) were centered.
- **Verified without scrolling:** phones upright from about 545px tall at 375–430px wide (BMI needs 560px at 320–360px wide), phones on their side from 340px tall, tablets and desktops from 600px tall, up to 1920×1080.
- `--card-w: 28.75rem` (460px) is the one card width on every page. `--sidebar-w: 264px`, `--history-w: 320px`, `--topbar-h: 56px` (52px on short screens), `--control-h: 48px` (44px on short phones), `--target-min: 44px`.

---

## Component Specs

### App shell (identical on all 8 pages)

- **≥1024px:** persistent glass sidebar with two groups. Calculators: Standard, Scientific, Programmer, BMI. Converters: Currency, Temperature, Speed, Time. Icon + label; the current page has `aria-current="page"` and a blue pill.
- **≥1280px:** History docks as a right glass column, toggled by the History button (state kept in `localStorage`, restored before first paint).
- **<1024px:** top bar with a Menu button, the page title and a History button. Navigation is a left drawer; History is a right drawer (≥768px) or a bottom sheet (<768px). Both sit over a scrim.
- **Drawers and the Details sheet:** opening moves focus inside and traps Tab; Esc, the scrim and the close button dismiss; focus returns to the opener; the page behind is `inert`; a closed panel is `inert` and `visibility: hidden` (never only transparent), so it takes no Tab stops. Esc closes the open panel without touching the calculator. All of this lives in `menu.js` (`AppShell`) and `history.js`.

### Keys

| Kind | Class | Look |
|------|-------|------|
| Digits | `.key` | Light pill, ink text |
| Operators, ⌫ | `.key.key-fn` | Blue-tinted pill, blue ink glyph |
| Functions, bitwise | `.key.key-alt` | Gray glass pill (`#666D79 → #4F555F`), white text |
| Clear | `.key.key-danger` | Light pill, red ink |
| Equals | `.key.key-eq` | Blue pill, white glyph, cyan ring and glow |

- Height: rows flex between `--row-min` (44px, or 34px on short screens) and `--key-max` (72px Standard, 64px Scientific, 60px Programmer).
- Hover (mouse only): a lighter state layer and a 1px lift. Pressed: `translateY(1px) scale(.97)` with the pressed shadow, over `--dur-key`. Disabled: 40% opacity. Focus: 2px cyan `:focus-visible` ring with 2px offset.
- Key styles are scoped to `.key`, never a global `button {}`.
- Standard and Scientific share the bottom row `0 . =`. Programmer is one 6 × 5 pad: `AC ⌫ D E F ÷ / AND OR A B C × / XOR NOT 7 8 9 − / << >> 4 5 6 + / 0 1 2 3 =`.

### Two-state controls

- **Segmented** (`.segmented` + `.seg-btn`, `aria-pressed`): dark track; the pressed segment is blue with the cyan ring. Used for Scientific DEG | RAD and the Programmer bit width.
- **Programmer base:** each readout row (HEX, DEC, OCT, BIN) is itself the button that picks the base (`.readout-select`, `aria-pressed`). The base in use has a blue tint row and a blue label chip with the cyan ring; each row has its own copy button.
- **Choices** (unit radios): light pills; the checked one is blue with the cyan ring and a heavier label.

### Forms (all converters)

- Visible label above the field; dark pill field with a real 1px edge (`--color-border-control`); unit suffix inside the field on the right; helper or error text under the field, linked with `aria-describedby`, with its line reserved so an error does not move the card.
- Error: `aria-invalid="true"`, danger edge, danger text with an alert icon.
- Unit pickers are light pills with the short unit and its name; a native `select.uc-select` sits directly before each `.uc-box` (Speed, Time). Currency pickers open a searchable list over the card, with its own close button; Esc works too.
- Swap is a 44px light round button with an accessible name.

### Details sheet (converters)

- One button on the card ("Rate details", "All units" or "BMI details") opens a sheet (phones) or a centered glass dialog (≥768px) with the intro, the value in every unit (target row tinted blue, with a "From"/"To" text tag), notes and, on Currency, Refresh Rates.
- `role="dialog"`, `aria-modal`, labelled by its title; focus starts on the close button; Esc and the close button dismiss; focus returns to the opener.
- Rows are 36px (30px under 700px tall, 27px under 520px), so even the ten Time units fit without scrolling.

### Currency states

- Loading: inline skeleton bars and a small cyan loading ring.
- Error: inline alert with icon, message and a 44px Retry button.

### History

- Each entry is a button: expression (muted) above the result. Click or Enter copies the result and shows a brief "Copied" badge, announced in a live region.
- Empty state with icon, title and one line of help. Clear History is disabled when the list is empty.
- Rendered with `textContent`, never `innerHTML`. `addToHistory(expression, result)` keeps its signature.

### Icons

- Lucide (ISC), one inline SVG sprite per page (`<symbol id="i-…">`, `<use href="#i-…">`). Stroke `currentColor`, 20px default.
- Decorative icons have `aria-hidden="true"`; icon-only buttons have an `aria-label`.

---

## Motion

| Token | Value | Use |
|------|-------|-----|
| `--dur-press` | 120ms | Button and icon-button press |
| `--dur-key` | 150ms | Key press |
| `--dur-state` | 180ms | Hover, selected, copied badge |
| `--dur-drawer-in` | 240ms | Drawer, sheet and dialog enter (`--ease-out`) |
| `--dur-drawer-out` | 180ms | Drawer, sheet and dialog exit (`--ease-in`, faster than enter) |

- Animate only `transform` and `opacity` (plus the `visibility` flip that makes a closed panel unreachable).
- `prefers-reduced-motion: reduce` cuts every transition and animation to 1ms and runs animations once, which stops the loading ring and the skeleton pulse.

---

## Anti-Patterns (Do NOT Use)

- ❌ A page that scrolls on a normal screen, or keys spilling out of the card
- ❌ Keys or other targets under 34px (44px where the screen has room)
- ❌ A third accent color; blue and cyan swapping roles
- ❌ State shown by hue alone (selected = blue fill **and** cyan ring)
- ❌ Emoji or Unicode symbols as icons
- ❌ Raw hex in component rules
- ❌ Text under 12px, inputs under 16px
- ❌ Hiding a drawer or sheet with opacity only
- ❌ `<div onclick>` for controls; global `button {}` key styles
- ❌ Font or icon CDNs (the converters must work offline)
- ❌ Animating width, height, top or left
- ❌ Invisible focus states

---

## Pre-Delivery Checklist

- [ ] No page scrolls at 375×667, 390×844, 844×390, 768×1024, 1280×720, 1440×900, nor on short screens (375×548, 844×350, 1366×625, 1024×600)
- [ ] Nothing spills out of the card; Details lists fit without scrolling
- [ ] The header is in the same place on every page
- [ ] No emojis used as icons (Lucide SVG only), all from the one sprite
- [ ] Hover, pressed, focus and disabled states from tokens, 120–240ms
- [ ] Text contrast ≥4.5:1 and field edges ≥3:1, measured on real pixels
- [ ] Cyan focus ring visible on every control; closed panels take no Tab stops
- [ ] `prefers-reduced-motion` respected
- [ ] No content hidden behind the top bar; safe-area insets on phones
- [ ] No horizontal scroll
- [ ] Targets ≥44×44px below 1024px, or ≥34px on short screens
- [ ] Every number uses tabular figures
