# Backend

Rails 8 API-only app that powers Trading Tracker.

## Run

```bash
docker compose up rails
```

Or directly:

```bash
bundle install
bin/rails db:create db:migrate
bin/rails server
```

## API

Base URL: `/api/v1`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/trades` | GET | List trades |
| `/trades` | POST | Create trade |
| `/trades/:id/close` | POST | Close trade |
| `/dashboard/pnls` | GET | Dashboard P&L + goals |
| `/dashboard/daily_breakdown` | GET | Daily P&L breakdown |
| `/stocks/quotes` | GET | Live quotes |
| `/open_positions` | GET | Open positions + recommendations |
| `/goals` | GET/POST/PUT/DELETE | Goals CRUD |

Real-time updates are pushed via ActionCable on the `dashboard` and `trades` channels.

## Env Vars

See `.env` at repo root. Required for quote feeds:

- `FINNHUB_API_KEY`
- `ALPHA_VANTAGE_API_KEY`
- `FMP_API_KEY`

## Tests

```bash
bundle exec rspec
```
