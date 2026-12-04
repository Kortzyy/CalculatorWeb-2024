# Calculator

A multi-mode calculator web app built with plain HTML, CSS, and JavaScript. No frameworks, no dependencies — just clean, structured code.

## Features

- **Standard** calculator with full arithmetic and percentage support
- **Scientific** calculator with trigonometry (DEG or RAD), powers, roots, logarithms, π, e and factorials
- **Programmer** calculator in HEX, DEC, OCT and BIN with 8 to 64-bit widths, bitwise operators and one-click copy of each base
- **Currency** converter with the latest reference rates from the free [Frankfurter API](https://www.frankfurter.dev/) (no API key needed; needs an internet connection)
- **Temperature** converter between Celsius, Fahrenheit and Kelvin, with the formula and the value in every unit (works offline)
- **BMI** calculator in metric or US units, with the WHO adult category, a color scale and the healthy weight range for your height
- **Speed** converter between m/s, km/h, mph, ft/s, knots and Mach, with the formula and the value in every unit
- **Time** converter from microseconds to years, with the formula and the value in every unit
- **History panel**: tracks recent calculations per session; select an entry to copy its result
- **One app shell on every page**: a sidebar on desktop, a menu drawer and a History sheet on phones and tablets
- **Keyboard support**: type numbers and operators directly (see below)
- Responsive from 375 px phones (portrait and landscape) to 1440 px desktops, dark theme, accessible (labelled controls, live regions, visible focus, reduced-motion support)

## Keyboard

| Key | Action |
|---|---|
| `0`–`9`, `.` | Type a digit (`A`–`F` too on the Programmer page) |
| `+` `-` `*` `/` `%` | Operators (`&` `\|` `^` `<` `>` `~` for bitwise operators on the Programmer page) |
| `Enter` or `=` | Evaluate |
| `Backspace` | Delete the last character |
| `Esc` | Close the open menu or History first; otherwise clear the calculator |
| `Tab` | Move between controls. A focused key's own `Enter` or `Space` presses that key. |

## Design

The look and the rules behind it (color tokens, type scale, spacing, motion, component specs) are in [`design-system/calculatorweb/MASTER.md`](design-system/calculatorweb/MASTER.md). The tokens live in `assets/css/base.css`. Fonts are Inter and JetBrains Mono, self-hosted so every page works offline; icons are from [Lucide](https://lucide.dev/).

## File Structure

```
calculator/
├── index.html              # Standard calculator (default)
├── README.md
├── design-system/
│   └── calculatorweb/
│       ├── MASTER.md       # Design system: tokens, type, spacing, components, checklist
│       └── tokens.css      # Reference copy of the design tokens in base.css
├── pages/
│   ├── scientific.html
│   ├── programmer.html
│   ├── currency.html
│   ├── temperature.html
│   ├── bmi.html
│   ├── speed.html
│   └── time.html
├── assets/
│   ├── css/
│   │   ├── base.css        # Design tokens, @font-face, reset, global rules (focus ring, icons, reduced motion)
│   │   ├── layout.css      # App shell: sidebar, top bar, drawers, scrim, History panel, buttons
│   │   └── calculator.css  # Display, keys and keypads, converter forms, pickers and info lists
│   ├── fonts/              # Self-hosted woff2 fonts (Inter, JetBrains Mono) and their licenses
│   ├── icons/
│   │   ├── sprite.svg      # Copy of the Lucide icon sprite inlined in each page
│   │   └── LICENSE-Lucide.txt
│   └── js/
│       ├── menu.js         # App shell: drawers, focus trap, Esc, scrim, scroll lock, keyboard guard
│       ├── history.js      # History panel: rendering, copy on select, docked/drawer state
│       ├── calculator.js   # Core calculator logic + keyboard support
│       ├── scientific.js   # Scientific functions, DEG/RAD
│       ├── programmer.js   # Programmer calculator: bases, bit widths, bitwise operators, copy, keyboard
│       ├── currency.js     # Currency converter: Frankfurter API, caching, searchable pickers
│       ├── temperature.js  # Temperature converter: °C / °F / K, absolute-zero check
│       ├── bmi.js          # BMI calculator: metric / US units, WHO categories, healthy weight range
│       ├── converter.js    # Shared unit converter used by the Speed and Time pages
│       ├── speed.js        # Speed units (m/s, km/h, mph, ft/s, knots, Mach)
│       └── time.js         # Time units (microseconds to years)
```

## Getting Started

No build tools required. Just open `index.html` in your browser, or use the **VS Code Live Server** extension. Everything except the Currency rates works offline.

## Planned Pages

| Page | Status |
|---|---|
| Standard | ✅ Done |
| Scientific | ✅ Done |
| Programmer | ✅ Done |
| Currency | ✅ Done |
| Temperature | ✅ Done |
| BMI | ✅ Done |
| Speed | ✅ Done |
| Time | ✅ Done |

## Tech Stack

- HTML5
- CSS3 (custom properties, grid, container query units, transitions)
- JavaScript (ES6+)
