# Calculator

A multi-mode calculator web app built with plain HTML, CSS, and JavaScript. No frameworks, no dependencies — just clean, structured code.

## Features

- **Standard** calculator with full arithmetic and percentage support
- **Currency** converter with the latest reference rates from the free [Frankfurter API](https://www.frankfurter.dev/) (no API key needed; needs an internet connection)
- **Temperature** converter between Celsius, Fahrenheit and Kelvin, with the formula and the value in every unit (works offline)
- **BMI** calculator in metric or US units, with the WHO adult category, a color scale and the healthy weight range for your height
- **Speed** converter between m/s, km/h, mph, ft/s, knots and Mach, with the formula and the value in every unit
- **Time** converter from microseconds to years, with the formula and the value in every unit
- **History panel** — tracks recent calculations per session
- **Side navigation** — switch between calculator modes
- **Keyboard support** — type numbers and operators directly
- Responsive and accessible (ARIA labels throughout)

## File Structure

```
calculator/
├── index.html              # Standard calculator (default)
├── README.md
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
│   │   ├── base.css        # CSS variables, reset, body layout
│   │   ├── layout.css      # Wrapper, side menu, history panel
│   │   └── calculator.css  # Calculator display and button styles
│   └── js/
│       ├── menu.js         # Burger toggle + outside-click close
│       ├── history.js      # History panel state and rendering
│       ├── calculator.js   # Core calculator logic + keyboard support
│       ├── currency.js     # Currency converter: Frankfurter API, caching, searchable pickers
│       ├── temperature.js  # Temperature converter: °C / °F / K, absolute-zero check
│       ├── bmi.js          # BMI calculator: metric / US units, WHO categories, healthy weight range
│       ├── converter.js    # Shared unit converter used by the Speed and Time pages
│       ├── speed.js        # Speed units (m/s, km/h, mph, ft/s, knots, Mach)
│       └── time.js         # Time units (microseconds to years)
```

## Getting Started

No build tools required. Just open `index.html` in your browser, or use the **VS Code Live Server** extension.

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
- CSS3 (custom properties, grid, transitions)
- JavaScript (ES6+)
