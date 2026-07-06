## 1. Backend Endpoints

- [x] 1.1 Add `equity_curve` to `DashboardService` returning cumulative P/L series (`[{ date, cumulative_pnl }]`) for the resolved period/date range
- [x] 1.2 Add `by_symbol` to `DashboardService` returning closed trades grouped by ticker with `trade_count`, `win_rate`, `total_pnl`, and `trades[]`
- [x] 1.3 Add `close_all_pnl` to `DashboardService` returning period-scoped `total_unrealized_pnl` and `positions[]` (open positions opened within the active period)
- [x] 1.4 Add `equity_curve`, `by_symbol`, `close_all_pnl` actions to `Api::V1::DashboardController` accepting `period` / `start_date` / `end_date`

## 2. Real-time QuotesChannel

- [x] 2.1 Create `QuotesChannel` (`ApplicationCable::Channel`) streaming current price per ticker on the `quotes` stream
- [x] 2.2 Broadcast `{ symbol, price, change, change_percent, timestamp }` on `quotes`, throttled to at most once every 10 seconds per ticker, backed by `StockQuoteService`

## 3. Backend-generated Insights

- [x] 3.1 Generate `insights: [...]` strings for `equity_curve` (e.g. best/worst day, goal progress)
- [x] 3.2 Generate `insights: [...]` strings for `by_symbol` (e.g. top/bottom performer)

## 4. Web Dashboard

- [x] 4.1 Build equity curve graph component consuming `/dashboard/equity_curve` (client chooses chart lib)
- [x] 4.2 Build by-symbol grouped section with per-symbol stats consuming `/dashboard/by_symbol`
- [x] 4.3 Build "Total P/L if close all now" card consuming `/dashboard/close_all_pnl`
- [x] 4.4 Subscribe to `quotes` ActionCable channel; update close-all card on relevant price ticks, fall back to 15s quote poller on disconnect
- [x] 4.5 Render backend `insights` strings as annotated callouts/decorative guides on web

## 5. Mobile Dashboard

- [x] 5.1 Build equity curve graph component consuming `/dashboard/equity_curve` (client chooses chart lib)
- [x] 5.2 Build by-symbol grouped section with per-symbol stats consuming `/dashboard/by_symbol`
- [x] 5.3 Build "Total P/L if close all now" card consuming `/dashboard/close_all_pnl`
- [x] 5.4 Subscribe to `quotes` ActionCable channel; update close-all card on relevant price ticks, fall back to 15s quote poller on disconnect
- [x] 5.5 Render backend `insights` strings as annotated callouts/decorative guides on mobile
