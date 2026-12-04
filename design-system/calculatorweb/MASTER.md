# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/calculatorweb/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below. (No page overrides exist yet: all 8 pages follow this file.)

---

**Project:** CalculatorWeb
**Written:** 2026-12-04, for the premium redesign of all 8 pages
**Category:** Utility tool (calculator and unit converter), dark-first
**Design dials:** Variance 3/10 (centered, minimal) · Motion low (CSS transitions only, no GSAP) · Density standard
**CSS variables:** `tokens.css` here is a reference copy of the `:root` block in `assets/css/base.css`. The pages load `base.css`; edit tokens there first.

**How this file was made:** the brief asked for the skill's generator (`search.py "calculator unit converter premium dark" --design-system --variance 3 --persist --tokens css -p "CalculatorWeb"`). The generator could not be run in the environment this redesign was built in, so this file was written by hand from the skill's own data (`styles.csv`, `typography.csv`, `google-fonts.csv`, `ux-guidelines.csv`, `icons.csv`, `references/quick-reference.md`, `references/pro-rules.md`), following the generator's section layout. Where the brief and the skill disagreed, the brief won (single green accent, restrained neumorphism).

---

## Global Rules

### Style

- **Base style:** Dark Mode (OLED) + Minimalism & Swiss Style: layered near-black surfaces, hairline borders, generous negative space, one accent.
- **Key treatment:** restrained Neumorphism (Soft UI) only: a faint top-edge highlight, a soft drop shadow and a 150 ms press. A shadow never stands in for a control's edge or state: every key, field and picker has a visible 1px border of at least 3:1 against its surface.
- **One product:** the same app shell, card width, header position, key hierarchy and form pattern on all 8 pages.

### Color Palette

All colors come from tokens named by role. No raw hex in component rules.

| Role | Value | CSS Variable |
|------|-------|--------------|
| Page background | `#0A0A0C` | `--color-bg` |
| Surface (sidebar, card, panels) | `#111114` | `--color-surface` |
| Field (inputs, pickers) | `#16161A` | `--color-field` |
| Key (digits) | `#1A1A1F` | `--color-key` |
| Raised (operators, functions, popovers) | `#24242B` | `--color-raised` |
| Raised strong (selected neutral item) | `#2E2E36` | `--color-raised-strong` |
| Decorative divider / card edge | `#222228` | `--color-border-subtle` |
| Control edge (keys, fields) | `#666670` | `--color-border-control` |
| Text | `#F4F4F5` | `--color-text` |
| Muted text | `#A1A1AA` | `--color-text-muted` |
| Placeholder | `#8B8B95` | `--color-text-placeholder` |
| **Accent (primary, ring)** | `#00E284` = rgb(0, 226, 132) | `--color-accent`, `--color-focus-ring` |
| Accent hover | `#33E89D` | `--color-accent-hover` |
| Accent pressed | `#00C673` | `--color-accent-pressed` |
| Accent tint | `rgba(0, 226, 132, 0.14)` | `--color-accent-subtle` |
| On accent | `#03130B` | `--color-on-accent` |
| Danger (Clear, errors) | `#FF6B6B` | `--color-danger` |
| Danger tint | `rgba(255, 107, 107, 0.12)` | `--color-danger-subtle` |
| Warning | `#F5B942` | `--color-warning` |
| BMI underweight | `#7EB8F7` | `--color-data-under` |
| Hover / pressed state layer | `rgba(255,255,255,.06)` / `.10` | `--state-hover`, `--state-pressed` |
| Scrim | `rgba(0, 0, 0, 0.64)` | `--color-scrim` |

**Color notes**

- `#00E284` is the only accent. It marks: the = key, operator and function glyphs, the current page in the nav, selected segments, the target row in converter lists, and the focus ring. There are no orange operator keys.
- Measured contrast (WCAG 2.2): text 15.8–18.0:1 on every surface; muted 6.0–7.7:1; placeholder 5.1–5.9:1 on fields and keys; danger 5.6–7.1:1; accent 9.0–11.5:1; on-accent on accent 11.1:1; control edge 3.05–3.48:1 against bg, surface, field and key.
- Danger is a soft coral, not pure red, so the Clear key and error text pass 4.5:1.
- Hover and pressed are state layers (an overlay whose opacity changes), so only `opacity` and `transform` animate.

### Typography

- **UI and display:** Inter Variable (skill pairing "Modern Dark Cinema (Inter System)", the best match for "premium dark precise utility"). Self-hosted woff2 in `assets/fonts/` (latin, latin-ext and greek subsets with `unicode-range`), `font-display: swap`, `system-ui` fallback. No font CDN, so the converters work offline.
- **Programmer readouts:** JetBrains Mono (skill pairing "Developer Mono"), self-hosted latin subset.
- `font-variant-numeric: tabular-nums` on every number: results, readouts, inputs, history and info lists.

| Token | Size | Use |
|------|------|-----|
| `--text-xs` | 12px | Tags, uppercase group labels (the floor: no text is smaller) |
| `--text-sm` | 14px | Helper and error text, notes, secondary lines |
| `--text-md` | 16px | Body, inputs (never below 16px, so iOS does not zoom) |
| `--text-lg` | 20px | Keys, value inputs, history results |
| `--text-xl` | 24px | Page title on desktop, operator glyphs |
| `--text-2xl` | 32px | Reserved |
| `--display-xl/l/m/s` | 60 / 48 / 36 / 28px max | Result, scaled by container width (`cqi`) |

- Weights: 300 for the result, 400 body, 500 keys and labels, 600 titles.
- **Display is the hero:** the result is large and light, right-aligned, with the muted expression line above it. Long results step down through `data-size="xl|l|m|s"` (set by the scripts, sized here in CSS) and wrap rather than get cut off.

### Spacing

| Token | Value | Use |
|------|-------|-----|
| `--space-xs` | 4px | Icon and text gaps |
| `--space-sm` | 8px | Key gaps on dense pads, small stacks |
| `--space-ms` | 12px | Key gaps, field label gap |
| `--space-md` | 16px | Card inner padding on phones, section gaps |
| `--space-lg` | 24px | Card padding, form section gaps |
| `--space-xl` | 32px | Main column padding on desktop |
| `--space-2xl` | 48px | Bottom breathing room in card mode |
| `--space-3xl` | 64px | Reserved |

### Radius

| Token | Value | Use |
|------|-------|-----|
| `--radius-sm` | 8px | Tags, small buttons, inner segments |
| `--radius-md` | 12px | Fields, pickers, buttons |
| `--radius-key` | 14px | Keys |
| `--radius-lg` | 20px | Sheets, panels |
| `--radius-card` | 24px | Calculator card |
| `--radius-full` | 999px | Pills |

### Elevation (one scale)

| Token | Value | Use |
|------|-------|-----|
| `--highlight-top` | `inset 0 1px 0 rgba(255,255,255,.06)` | Faint top edge on keys |
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,.45)` | Keys |
| `--shadow-md` | `0 4px 12px rgba(0,0,0,.40)` | Popovers |
| `--shadow-lg` | `0 12px 32px rgba(0,0,0,.50)` | Drawers |
| `--shadow-xl` | `0 24px 64px rgba(0,0,0,.60)` | Calculator card |

Surfaces stack page → sidebar/card → keys/fields → raised. Each step is lighter, not just more shadowed.

### Layout

- Breakpoints: 375 · 768 · 1024 · 1280 · 1440 (media queries cannot read custom properties, so these are written out).
- `--card-w: 460px` is the one card width on every page. The card is top-aligned so the header is in the same place on every page.
- Below 768px wide, or under 521px tall, the calculator fills the screen (no floating card): `min-height: 100dvh`, safe-area insets, keypad in the thumb zone. In landscape phones the display sits beside the keypad.
- `--sidebar-w: 248px`, `--history-w: 320px`, `--topbar-h: 56px`, `--control-h: 48px`, `--target-min: 44px`.

---

## Component Specs

### App shell (identical on all 8 pages)

- **≥1024px:** persistent left sidebar with two groups. Calculators: Standard, Scientific, Programmer, BMI. Converters: Currency, Temperature, Speed, Time. Icon + label; the current page has `aria-current="page"`, an accent tint, accent icon and a left bar.
- **≥1280px:** History docks as a right column, full height, toggled by the History button (state kept in `localStorage`, restored before first paint).
- **<1024px:** top bar with a Menu button, the page title and a History button. Navigation is a left drawer; History is a right drawer (≥768px) or a bottom sheet (<768px). Both sit over a scrim.
- **Drawers:** opening moves focus inside and traps Tab; Esc, the scrim and the close button dismiss; focus returns to the opener; page scroll is locked; the page behind is `inert`; a closed drawer is `inert` and `visibility: hidden` (never only transparent), so it takes no Tab stops. All of this lives in `menu.js` (`AppShell`) and `history.js`.

### Keys

| Kind | Class | Look |
|------|-------|------|
| Digits | `.key` | `--color-key`, text color, control edge |
| Operators and functions | `.key.key-fn` | `--color-raised`, accent glyph |
| Equals | `.key.key-eq` | Solid accent, on-accent text |
| Clear | `.key.key-danger` | Raised, danger glyph |

- Min 44×44px everywhere below 1024px (keys are 52–72px tall on phones).
- Hover: state layer `--state-hover`. Pressed: `--state-pressed` + `scale(.96)` over `--dur-key` (150ms). Disabled: 40% opacity, no hover. Focus: 2px accent `:focus-visible` ring with 2px offset.
- Key styles are scoped to `.key`, never a global `button {}`.
- Standard and Scientific share the bottom row `0 . =`.

### Two-state controls

- Segmented buttons (`.segmented` + `.seg-btn`) with `aria-pressed`. Pressed = accent tint + accent inset ring + accent text, so state is shown by color and shape, and announced.
- Used for Scientific DEG | RAD and Programmer base (HEX/DEC/OCT/BIN) and bit width.

### Forms (all converters)

- Visible label above the field; 48px field with a real 1px control edge; unit suffix inside the field on the right; helper or error text under the field, linked with `aria-describedby`.
- Error: `aria-invalid="true"`, danger edge, danger text with an alert icon.
- Swap is a 44px icon button with an accessible name.
- Every-unit lists use tabular numbers; the target row has an accent tint plus its text tag ("To").

### Currency states

- Loading: inline skeleton bars in the result and the rate list, plus a small spinner line.
- Error: inline alert with icon, message and a Retry button (44px).

### History

- Each entry is a button: expression (muted, 14px) above the result (20px). Click or Enter copies the result and shows a brief "Copied" badge, announced in a live region.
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
| `--dur-key` | 150ms | Key press (`scale(.96)`) |
| `--dur-state` | 180ms | Hover, selected, copied badge |
| `--dur-drawer-in` | 240ms | Drawer and sheet enter (`--ease-out`) |
| `--dur-drawer-out` | 180ms | Drawer and sheet exit (`--ease-in`, faster than enter) |

- Animate only `transform` and `opacity` (plus the `visibility` flip that makes a closed drawer unreachable).
- `prefers-reduced-motion: reduce` cuts every transition and animation to 1ms and runs animations once, which stops the spinner and the skeleton pulse.

---

## Anti-Patterns (Do NOT Use)

- ❌ Emoji or Unicode symbols as icons (⌨ ∑ Ⓒ ℃ ⚖ ➤ ⏱ ⌫ ⇄ ⇅)
- ❌ A second accent color, or orange operator keys
- ❌ Shadow-only edges: a control without a ≥3:1 border
- ❌ Raw hex in component rules
- ❌ Text under 12px, inputs under 16px
- ❌ Hiding a drawer with opacity only
- ❌ `<div onclick>` for controls
- ❌ Global `button {}` key styles
- ❌ Fixed pixel heights on drawers, `height: 100vh; overflow: hidden` on body
- ❌ Font or icon CDNs (the converters must work offline)
- ❌ Animating width, height, top or left
- ❌ Instant state changes, or one duration for every transition
- ❌ Invisible focus states

---

## Pre-Delivery Checklist

- [ ] No emojis used as icons (Lucide SVG only)
- [ ] All icons from the one sprite
- [ ] `cursor: pointer` on clickable elements
- [ ] Hover, pressed, focus and disabled states from tokens, 120–240ms
- [ ] Dark theme: text contrast ≥4.5:1, control edges ≥3:1
- [ ] Focus ring visible on every control; closed drawers take no Tab stops
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive at 375×667, 390×844, 844×390, 768×1024, 1280×720, 1440×900
- [ ] No content hidden behind the top bar; safe-area insets on phones
- [ ] No horizontal scroll
- [ ] Targets ≥44×44px below 1024px
- [ ] Every number uses tabular figures
