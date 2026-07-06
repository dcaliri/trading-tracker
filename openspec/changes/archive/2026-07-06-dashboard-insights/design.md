## Context

The dashboard today is built from two endpoints: `/dashboard/pnls` (totals + flat `closed_trades`) and `/dashboard/daily_breakdown` (per-day P/L). The web app renders metric cards, a period switcher, a daily calendar grid, and a flat closed-trades list. The mobile app mirrors this with a Dashboard screen.

This change adds analytical depth without reworking the existing dashboard shell. All new analytics are produced by the backend as authoritative, backend-generated values so web and mobile never compute different numbers.

## Goals / Non-Goals

**Goals:**
- Equity curve (cumulative P/L) graph from a new backend endpoint.
- Closed trades grouped by symbol, with per-symbol trade count, win rate, and total P/L.
- A "Total P/L if close all now" card, period-scoped (open positions opened within the active period/range).
- Backend-generated annotated insight strings embedded inline in the analytics responses.
- Both web and mobile render these from the same endpoints.

**Non-Goals:**
- No changes to the period switcher, daily calendar grid, or native-auth.
- No shared charting/visualization library; each client picks its own.
- No ActionCable wiring for the equity curve or by-symbol sections (those remain poll/refresh driven). Real-time wiring is scoped to the close-all P/L card only (see below).

## Decisions

**Separate endpoints, not one combined response.**
- Rationale: The user prefers distinct, focused endpoints. `equity_curve`, `by_symbol`, and `close_all_pnl` are independently cacheable and evolve separately.

**Insights are backend-generated strings, embedded inline (no dedicated endpoint).**
- Rationale: Insights are computed facts (best/worst performer, biggest day, goal progress) phrased as strings server-side, returned as an `insights: [...]` array inside `equity_curve` and `by_symbol` responses. This avoids a 4th endpoint and guarantees web/mobile show identical wording.

**Close-all P/L is period-scoped.**
- Rationale: Consistent with the rest of the dashboard's period filtering. It sums `unrealized_pnl` for open positions *opened within* the selected period/date range, not all open positions ever. This is a deliberate interpretation of "close all now" — scoped to the active view.

**Each client chooses its own chart library.**
- Rationale: Web can use a DOM/SVG chart lib; mobile uses a React Native SVG/chart lib. No shared viz abstraction is introduced.

**Real-time wiring is scoped to the close-all P/L card (ActionCable).**
- Rationale: The close-all value (`total_unrealized_pnl`) depends on current prices of open positions. To avoid manual refresh, the close-all card subscribes to real-time price updates and recomputes without user action. The user wants true push-based real-time (not polling), so we introduce a dedicated `"quotes"` ActionCable channel rather than reusing the orphaned `useStockQuotes` 15s poller.
- Decision: **New backend `QuotesChannel`** streams current price per ticker. The client subscribes to `"quotes"`, and on each price message for a ticker held in the active period, re-fetches `/dashboard/close_all_pnl` (or applies the pushed price to recompute `total_unrealized_pnl` locally) and updates the card. This also fixes the pre-existing gap that open positions (`/open_positions`, consumed by `useOpenPositions`) only refreshed on trade events, not on price ticks — the same `"quotes"` stream can drive both.
- Fallback: If the WebSocket is disconnected, fall back to the existing `useStockQuotes` 15s poller (already implemented in `frontend/src/hooks/useStockQuotes.ts` but currently unwired to the positions view) as a degraded path. The ActionCable client already auto-reconnects after 3s, so the poller is purely a gap-filler.
- Scope guard: Only the close-all card (and, as a secondary benefit, open positions) is real-time via `"quotes"`. The equity curve and by-symbol sections remain poll/refresh driven.

**Reuse existing data, avoid new queries where possible.**
- `close_all_pnl` reuses the same open-position unrealized P/L already computed by `OpenPositionsService` (exposed as `total_unrealized_pnl`).
- `equity_curve` derives cumulative P/L from the same closed-trade set `DashboardService` already queries.
- `by_symbol` groups the same `closed_for_period` collection.

## Endpoint Contracts

```
GET /api/v1/dashboard/equity_curve?period=today&start_date=&end_date=
{
  equity_curve: [ { date: "2026-07-01", cumulative_pnl: 120.5 }, ... ],
  insights: [ "Your best day was 2026-07-03 (+$340)", ... ]
}

GET /api/v1/dashboard/by_symbol?period=today&start_date=&end_date=
{
  by_symbol: [
    {
      ticker: "RDDT",
      trade_count: 3,
      win_rate: 66.67,
      total_pnl: 230.1,
      trades: [ { id, ...TradeSerializer... }, ... ]
    }, ...
  ],
  insights: [ "Top performer: RDDT (+$230.10)", ... ]
}

GET /api/v1/dashboard/close_all_pnl?period=today&start_date=&end_date=
{
  closed_pnl: 1071.38,
  total_unrealized_pnl: 85.4,
  total_pnl: 1156.78,
  positions: [ { ticker, direction, quantity, entry_price, current_price, unrealized_pnl }, ... ]
}
```

All three accept the same `period` / `start_date` / `end_date` params as `/dashboard/pnls`.

### Real-time quote stream (ActionCable)

A new backend `QuotesChannel` (Rails `ApplicationCable::Channel`) streams live prices:

```
# Client subscribes
ActionCable.server.broadcast "quotes", { symbol: "RDDT", price: 201.4, timestamp: "..." }

# Message shape pushed to subscribers
{ symbol: String, price: Number, change: Number|null, change_percent: Number|null, timestamp: String }
```

- Backed by the same `StockQuoteService` already used by `/open_positions` and `/stocks/quotes`.
- On each `"quotes"` message for a ticker in the active period, the client re-fetches `/dashboard/close_all_pnl` (or locally recomputes `total_unrealized_pnl` from the pushed price) and updates the card.
- The existing `"trades"` / `"dashboard"` broadcasts remain the refresh trigger for trade create/close/update events.
- The orphaned `useStockQuotes` 15s poller (`frontend/src/hooks/useStockQuotes.ts`) becomes the WebSocket-disconnected fallback for the close-all card and open positions.

## Risks / Trade-offs

- **Period-scoped close-all may surprise users** who expect "all open positions." Mitigation: label the card clearly as period-scoped in the UI copy.
- **Backend-generated insight strings add i18n/snapshot surface.** Mitigation: keep insight strings simple and deterministic; no client-side rephrasing.
- **Mobile charting perf on large date ranges.** Mitigation: endpoints already bound by period; clients can decimate if needed.
- **New `quotes` stream adds a backend push source.** Mitigation: reuse `StockQuoteService`; broadcast throttled per ticker to **at most once every 5 seconds** to avoid flooding clients on volatile symbols.
