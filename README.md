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

| Service | URL |
|---------|-----|
| Rails API | http://localhost:3000/api/v1 |
| Frontend (web) | http://localhost:8081 |

## Repo Layout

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
