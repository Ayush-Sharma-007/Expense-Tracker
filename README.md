# Smart Finance Tracker

A client-side personal finance tracker built with vanilla JavaScript, HTML, and CSS. Track income and expenses, visualize spending trends, and stay on top of your budget — all without a backend.

## Features

- **Income & Expense Tracking** — Add transactions with description, category, and amount
- **Auto-Categorization** — Keyword-based detection suggests categories (e.g. "salary", "freelance", "business") from transaction descriptions
- **Budget Goals & Alerts** — Set a budget goal and get alerted as spending approaches the limit
- **Data Visualization** — Monthly income/expense breakdown rendered with Chart.js
- **Search & Filter** — Filter transactions by category or search by keyword
- **CSV Export** — Export transaction history for use in spreadsheets
- **Dark Mode** — Toggle between light and dark themes, preference saved across sessions
- **Persistent Storage** — Transactions and settings saved locally via `localStorage`, so data persists across browser sessions

## Tech Stack

- **HTML5 / CSS3** — Structure and styling
- **JavaScript (ES6+)** — Application logic, DOM manipulation, event handling
- **Chart.js** — Monthly transaction visualization
- **Web Storage API** — Client-side persistence (`localStorage`)

## How It Works

- Transactions are stored as objects in a local array and persisted to `localStorage` on every update, so your data survives page reloads
- Adding a transaction updates the running balance, income/expense totals, and transaction count in real time
- The budget progress bar compares total expenses against a configurable budget goal and triggers a visual alert when you're close to or over budget
- Clicking "Show Chart" renders a bar chart of income vs. expenses by month using Chart.js
- Category filters and the search bar operate on the in-memory transaction list for instant results, no network calls needed

## Getting Started

1. Clone the repository
   ```bash
   git clone https://github.com/Ayush-Sharma-007/Expense-Tracker.git
   ```
2. Open `index.html` in your browser — no build step or server required

## Possible Future Improvements

- Move persistence from `localStorage` to a backend (Node.js/Express + MongoDB) for multi-device sync
- Add user authentication so multiple users can track finances separately
- Support recurring transactions and monthly budget resets

## Author

Ayush Sharma
