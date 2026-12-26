# Calculator

A responsive, accessible web calculator built with HTML, CSS, and vanilla JavaScript.

**Live Demo:** [anjalikumari9339.github.io/Calculator-](https://anjalikumari9339.github.io/Calculator-/)

## Features

- **Core Operations:** Addition (`+`), subtraction (`−`), multiplication (`×`), division (`÷`), decimal numbers, and negative values
- **Percentage Support:** Postfix `%` converts a value to a fraction of 100 (e.g., `50% = 0.5`, `200 × 10% = 20`, `50% + 10 = 10.5`)
- **Safe Expression Evaluation:** Custom recursive-descent parser with standard operator precedence (no `eval()` or `Function()`)
- **Live Result Preview:** Displays the calculated result in real time as you type
- **Calculation History:** Collapsible drawer backed by `localStorage` — click any entry to reuse its result, or clear the list anytime
- **Copy to Clipboard:** One-click copy button inside the display with visual confirmation
- **Dark & Light Themes:** Smoothly styled themes that respect system preferences and persist across visits
- **Error Handling & Chaining:** Clear feedback for division by zero and incomplete expressions while preserving input so you can fix mistakes; press an operator after `=` to chain calculations
- **Keyboard Support & Accessibility:** Full keyboard shortcuts, semantic HTML, ARIA live regions, focus-visible outlines, and `prefers-reduced-motion` support
- **Responsive Layout:** Adapts cleanly across desktop, tablet, mobile, and landscape screens

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `0`–`9`, `.` | Enter digits and decimal point |
| `+`, `-`, `*`, `/` | Arithmetic operators |
| `%` | Convert preceding number to percentage |
| `Enter` or `=` | Calculate result |
| `Backspace` | Delete last character (`DEL`) |
| `Esc` or `Delete` | Clear display (`AC`) |

## Project Structure

```text
Calculator-/
├── index.html   # Semantic HTML structure and accessible keypad
├── style.css    # Responsive styles, dark/light theme tokens, and micro-interactions
├── script.js    # Safe expression parser, UI state, keyboard, history, and theme logic
└── README.md    # Project documentation
```

## Technologies Used

- HTML5
- CSS3 (custom properties, Grid, responsive media queries)
- Vanilla JavaScript (ES6+, recursive-descent parser, `localStorage`, Clipboard API)

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/anjalikumari9339/Calculator-.git
   ```
2. Open `index.html` in any modern web browser, or serve it with a local static server:
   ```bash
   python3 -m http.server 8000
   ```
   Then visit `http://localhost:8000`.
