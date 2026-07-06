## ADDED Requirements

### Requirement: Dashboard summary
The system SHALL display total P/L, trade count, win rate, open positions count, and unrealized P/L on the Dashboard tab.

#### Scenario: Dashboard renders summary cards
- **WHEN** user opens the Dashboard tab
- **THEN** system calls `/api/v1/dashboard/pnls?period=today` and renders MetricCard components for total P/L, trades, win rate, open positions, and unrealized P/L

### Requirement: Period switching
The system SHALL allow switching between Today, Week, Month, and 30 days for dashboard data.

#### Scenario: Week period updates dashboard
- **WHEN** user taps "Week"
- **THEN** system fetches `/api/v1/dashboard/pnls?period=week` and updates all metrics and the daily calendar

#### Scenario: Month period updates dashboard
- **WHEN** user taps "Month"
- **THEN** system fetches `/api/v1/dashboard/pnls?period=month` and updates the daily calendar start/end bounds

### Requirement: Custom date range
The system SHALL provide Start date and End date inputs and an Apply button.

#### Scenario: Custom range re-queries dashboard
- **WHEN** user sets Start date = 2026-06-01, End date = 2026-06-30, and taps Apply
- **THEN** system fetches `/api/v1/dashboard/pnls?period=week&start_date=2026-06-01&end_date=2026-06-30` and updates the calendar

#### Scenario: Clear date range resets to Today
- **WHEN** user taps Clear
- **THEN** system resets Start date, End date, and period to Today

### Requirement: Daily P/L calendar
The system SHALL render a calendar grid showing per-day P/L for dates in the selected range.

#### Scenario: Calendar shows positive day in green
- **WHEN** a day has pnl > 0
- **THEN** the day cell background SHALL be green and P/L SHALL be prefixed with +

#### Scenario: Calendar shows negative day in red
- **WHEN** a day has pnl < 0
- **THEN** the day cell background SHALL be red and P/L SHALL be prefixed with -

#### Scenario: Calendar shows trade count per day
- **WHEN** a day has closed trades
- **THEN** the day cell SHALL show "N trades (W wins)"
