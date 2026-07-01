# Trading Tracker

Track trades, goals, and performance across web and mobile.

## Stack

- **Backend**: Rails 8 (API), PostgreSQL, Redis, ActionCable
- **Frontend**: React 19, TypeScript, Vite, React Native Web
- **Mobile**: Expo (iOS / Android target)

## Quick Start

```bash
cp .env.example .env   # add your API keys
docker compose up
```

## Required Env Vars

| Variable | Purpose | Required |
|----------|---------|----------|
| `FINNHUB_API_KEY` | Real-time stock quotes via Finnhub | yes |
| `ALPHA_VANTAGE_API_KEY` | Quote + screener fallback via Alpha Vantage | yes |
| `FMP_API_KEY` | Quote + screener fallback via Financial Modeling Prep | yes |
| `SCREENER_MIN_CHANGE_PERCENT` | Min % change for stock screener candidates | no (default `8`) |
| `SCREENER_MIN_VOLUME` | Min volume for screener candidates | no (default `3000000`) |
| `VITE_PUBLIC_API_URL` | Frontend API base URL | yes |
| `VITE_PUBLIC_CABLE_URL` | ActionCable WebSocket URL | yes |

Free API keys:
- Finnhub: https://finnhub.io
- Alpha Vantage: https://www.alphavantage.co/support/#api-key
- FMP: https://site.financialmodelingprep.com/developer/docs

## Services

```
├── backend/          # Rails API
├── frontend/         # React + Expo web/mobile
├── docker-compose.yml
└── .env
```

## Docs

- [Backend](./backend/README.md)
- [Frontend](./frontend/README.md)
- [Android](./docs/android.md)
