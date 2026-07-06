# dashboard-insights

Analytics and visual insights for the dashboard: equity curve, symbol grouping with stats, a period-scoped "close all now" projected P/L card, backend-generated annotated insights, and a real-time quotes stream. Rendered on both web and mobile.

## Requirements

### Requirement: Equity curve graph
The system SHALL provide a cumulative P/L time series via `GET /api/v1/dashboard/equity_curve` for the selected period/date range.

#### Scenario: Equity curve returns cumulative series
- **WHEN** client requests `/dashboard/equity_curve?period=week`
- **THEN** response SHALL include `equity_curve` as an array of `{ date, cumulative_pnl }` objects ordered by date ascending, where `cumulative_pnl` is the running sum of closed-trade P/L up to that date.

#### Scenario: Equity curve honors custom date range
- **WHEN** client requests `/dashboard/equity_curve?start_date=2026-06-01&end_date=2026-06-30`
- **THEN** the series SHALL cover only closed trades with `closed_at` within that range.

### Requirement: Symbol grouping with per-symbol stats
The system SHALL group closed trades by ticker via `GET /api/v1/dashboard/by_symbol` and return per-symbol statistics.

#### Scenario: By-symbol returns grouped stats
- **WHEN** client requests `/dashboard/by_symbol?period=month`
- **THEN** response SHALL include `by_symbol` as an array of objects, each with `ticker`, `trade_count`, `win_rate`, `total_pnl`, and `trades` (the underlying closed trades for that ticker).

#### Scenario: Win rate is percentage
- **WHEN** a symbol has 3 closed trades, 2 with `pnl > 0`
- **THEN** `win_rate` SHALL be `66.67` (rounded to 2 decimals).

### Requirement: Close-all P/L card (period-scoped)
The system SHALL provide the projected period P/L if all period-scoped open positions were closed at current price, via `GET /api/v1/dashboard/close_all_pnl`. The projected total SHALL equal the period's already-closed trade P/L plus the unrealized P/L of closing the open positions now.

#### Scenario: Close-all sums period open positions and closed P/L
- **WHEN** client requests `/dashboard/close_all_pnl?period=today`
- **THEN** response SHALL include `closed_pnl` (sum of P/L for trades closed within the active period), `total_unrealized_pnl` (sum of `unrealized_pnl` for open positions opened within the active period), `total_pnl` = `closed_pnl + total_unrealized_pnl`, and `positions` listing each open position with `ticker`, `direction`, `quantity`, `entry_price`, `current_price`, and `unrealized_pnl`.

#### Scenario: No open positions in period
- **WHEN** no open positions exist within the period
- **THEN** `total_unrealized_pnl` SHALL be `0`, `total_pnl` SHALL equal `closed_pnl`, and `positions` SHALL be an empty array.

### Requirement: Real-time close-all P/L card
The close-all P/L card SHALL update automatically via ActionCable as current prices of open positions change, without manual refresh.

#### Scenario: Price update refreshes close-all value
- **WHEN** a real-time price update is received for a ticker with an open position in the active period
- **THEN** the system SHALL recompute and display the updated `total_unrealized_pnl` on the close-all card without user interaction.

#### Scenario: Trade event refreshes close-all value
- **WHEN** a trade create/close/update event is broadcast on the existing ActionCable streams
- **THEN** the close-all card SHALL refresh its value for the active period.

#### Scenario: Price ticks arrive via QuotesChannel
- **WHEN** the backend `QuotesChannel` pushes a `{ symbol, price }` message for a ticker with an open position in the active period
- **THEN** the client SHALL update the close-all card's `total_unrealized_pnl` from that price without a manual refresh.

#### Scenario: Scope limited to close-all card
- **WHEN** real-time updates arrive
- **THEN** only the close-all P/L card SHALL be real-time; the equity curve and by-symbol sections remain refresh/poll driven.

### Requirement: Backend-generated annotated insights
The system SHALL return backend-generated insight strings inline in analytics responses.

#### Scenario: Insights embedded in equity_curve
- **WHEN** client receives `/dashboard/equity_curve`
- **THEN** response SHALL include an `insights` array of human-readable strings (e.g. best/worst day, goal progress).

#### Scenario: Insights embedded in by_symbol
- **WHEN** client receives `/dashboard/by_symbol`
- **THEN** response SHALL include an `insights` array of human-readable strings (e.g. top/bottom performer).

### Requirement: Real-time quote stream (QuotesChannel)
The backend SHALL provide a `QuotesChannel` ActionCable stream that pushes current price per ticker.

#### Scenario: QuotesChannel broadcasts price
- **WHEN** a ticker's current price changes
- **THEN** the backend SHALL broadcast `{ symbol, price, change, change_percent, timestamp }` on the `quotes` stream, throttled to at most once every 10 seconds per ticker.

#### Scenario: Client subscribes to quotes
- **WHEN** the dashboard (web or mobile) mounts the close-all card
- **THEN** the client SHALL subscribe to `quotes` and update the close-all value on relevant price messages, falling back to the 15s quote poller if the socket is disconnected.

### Requirement: Cross-platform rendering
The web and mobile dashboards SHALL both render the equity curve, symbol grouping, close-all card, and insights from these endpoints.

#### Scenario: Web renders new sections
- **WHEN** user opens the web Dashboard tab
- **THEN** system SHALL render the equity curve graph, the by-symbol grouped section with per-symbol stats, the "Total P/L if close all now" card, and the backend `insights` strings.

#### Scenario: Mobile renders new sections
- **WHEN** user opens the mobile Dashboard tab
- **THEN** system SHALL render the same four elements sourced from the same endpoints.
