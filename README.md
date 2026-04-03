# Finance Dashboard UI

A simple, responsive frontend Finance Dashboard built for interview assignment.

## Features

- Dashboard overview cards: Total Balance, Income, Expenses
- Time-based trend chart (line chart for monthly Income/Expenses)
- Categorical pie chart (spending breakdown by category)
- Transactions table with:
  - Date, Description, Category, Type, Amount
  - search + filter (income/expense/all)
  - sort by date/amount (asc/desc)
  - CSV export
  - Admin role: Add, Edit, Delete transactions (via simulated RBAC)
  - Viewer role: read-only view
- Insights section for highest spending category, monthly comparison, total transaction count
- Dark mode toggle
- State persistence in `localStorage`
- Responsive layout, empty-state handling

## Tech stack

- Vanilla HTML/CSS/JavaScript
- [Chart.js](https://www.chartjs.org/) from CDN for charts

## How to run locally

1. Open `index.html` in your browser (no build step required).
2. Or serve via VS Code Live Server / any static host.

## Deployment to Vercel

1. Initialize Git repository:
   - `git init`
   - `git add .`
   - `git commit -m "Initial finance dashboard"
2. Push to GitHub.
3. Create Vercel project and point to repository.
4. Set root directory to this project folder (`/`), and deploy.

## File overview

- `index.html`: page structure and markup
- `styles.css`: styling, responsive and dark mode
- `app.js`: state management, business logic, rendering, event handlers
- `README.md`: assignment documentation

## Notes for explanation

- Role-based UI is simulated client-side: dropdown toggles `viewer` and `admin` states.
- Data persisted to `localStorage` ensures refresh maintains state.
- Charts use computed datasets from transactions.
- Admin can Edit/Delete, while Viewer cannot see action buttons.

## Optional enhancements you can mention

- Add real API integration for backend (mock with JSON-server in the future).
- Add advanced grouping (by category, month, custom range).
- Add CSV import and user settings.
