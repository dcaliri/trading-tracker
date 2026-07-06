## Why

The dashboard currently shows flat metric cards, a daily P/L calendar, and an ungrouped closed-trades list. Traders want richer visual analytics: an equity curve (cumulative P/L over time), closed trades grouped by symbol with per-symbol statistics, a "what-if" card showing P/L if all open positions were closed at current prices, and backend-generated annotated insights that surface the most important takeaways automatically. These enhancements must land on both the web and mobile apps, consuming a single authoritative backend so the two clients never diverge.

## What Changes

- Add `GET /api/v1/dashboard/equity_curve` returning a cumulative P/L series plus inline `insights` strings.
- Add `GET /api/v1/dashboard/by_symbol` returning closed trades grouped by ticker with per-symbol stats plus inline `insights` strings.
- Add `GET /api/v1/dashboard/close_all_pnl` returning the period-scoped unrealized P/L if all in-period open positions were closed now.
- Add a `QuotesChannel` ActionCable stream that pushes current price per ticker, so the close-all card (and open positions) refresh on live price ticks without manual refresh.
- Render an equity curve graph on the Dashboard tab (web + mobile), each client using its own chart library.
- Render a "by symbol" grouped section with per-symbol win rate / total P/L (web + mobile).
- Add a "Total P/L if close all now" metric card (web + mobile).
- Render backend-generated `insights` strings as annotated callouts/decorative guides.

## Capabilities

### New Capabilities
- `dashboard-insights`: Equity curve, symbol grouping with stats, close-all P/L card, and backend-generated annotated insights on the dashboard, for both web and mobile.

## Impact

- New backend endpoints under `Api::V1::DashboardController` (likely a new `DashboardInsightsService` or extensions to `DashboardService`).
- No changes to existing `/dashboard/pnls` or `/dashboard/daily_breakdown` contracts.
- Frontend: new dashboard sections/components on web (`frontend/src`) and mobile (`frontend/mobile/src`); each client chooses its own charting library.
- No native-auth, period-switcher, or calendar-grid changes in this change.
- Mobile reuses the same `/api/v1/dashboard/*` endpoints (already wired via shared `frontend/src/api/client.ts`).
