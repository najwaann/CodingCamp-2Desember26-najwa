# 💰 Expense Budget Visualizer

A lightweight, fully client-side expense tracker with visual spending breakdown.  
Built with plain HTML, CSS, and vanilla JavaScript — no frameworks, no backend.

---

## 🚀 Live Demo

Deployable directly on **GitHub Pages** (no build step required).

---

## ✨ Features

### Core
| Feature | Details |
|---|---|
| **Expense Form** | Add expenses with description, amount, category, and date |
| **Transaction List** | View all transactions with inline delete |
| **Total Calculation** | Automatic sum updates on every add / delete |
| **Pie Chart** | Donut chart rendered with Canvas 2D — no external libraries |
| **Local Storage** | All data persists across browser sessions |
| **Responsive Design** | Mobile-friendly layout (480 px → desktop) |

### Optional Challenges Implemented
| Challenge | Details |
|---|---|
| 📅 **Monthly Summary** | Filter by month to see per-category breakdown and totals |
| 🔃 **Sort Transactions** | Sort by date (newest/oldest), amount (high/low), or category A→Z |
| 🌙 **Dark / Light Mode** | Toggle persisted in Local Storage; updates chart colours live |

---

## 🗂 Project Structure

```
Expense-Budget-Visualizer/
├── index.html   ← app structure & markup
├── style.css    ← all styling (CSS custom properties for theming)
├── script.js    ← all logic (Local Storage, Canvas chart, sorting, filtering)
└── README.md    ← this file
```

No build tools, no npm, no folders.

---

## 🏷 Expense Categories

- Food & Drink
- Transport
- Shopping
- Health
- Entertainment
- Education
- Bills & Utilities
- Other

---

## 📦 How to Run

### Locally
1. Clone or download the repository.
2. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
3. No server or install step needed.

### GitHub Pages
1. Push all four files to a GitHub repository.
2. Go to **Settings → Pages**, set source to the `main` branch root.
3. Your app is live at `https://<username>.github.io/<repo>/`.

---

## 🛠 Technical Notes

- **Storage key:** `expense_visualizer_v1` (transactions), `expense_visualizer_theme` (theme).
- **Chart:** Pure Canvas 2D donut chart — no Chart.js or any other dependency.
- **Theme:** CSS custom properties (`--bg`, `--surface`, etc.) swapped via `[data-theme="dark"]` on `<html>`.
- **IDs:** Transactions use a `Date.now() + random` composite to avoid collisions.

---

## 🌐 Browser Compatibility

Tested and compatible with Chrome, Firefox, Edge, and Safari (ES2017+, Canvas 2D, Local Storage — universally supported).

---

*Built for RevoU CodingCamp — December 2026*
