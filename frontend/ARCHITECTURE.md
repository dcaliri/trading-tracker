# Frontend Architecture: Web + Android

How the Trading Tracker frontend is structured, what is shared between web and native, and how to iterate on each UI.

## Directory Layout

```
frontend/
├── src/                         ← SHARED by both UIs
│   ├── api/
│   │   └── client.ts            ← Axios + WebSocket client
│   ├── hooks/
│   │   ├── useDashboard.ts      ← data fetching logic
│   │   ├── useGoals.ts
│   │   ├── useOpenPositions.ts
│   │   ├── useStockQuotes.ts
│   │   └── useTrades.ts
│   ├── utils/
│   │   └── formatters.ts        ← formatting logic
│   ├── store/
│   │   └── tradingStore.ts
│   └── contexts/
│       └── AuthContext.tsx
├── App.tsx                      ← WEB ONLY
├── index.html                   ← web entry
├── vite.config.ts               ← web build config
├── mobile/
│   ├── App.tsx                  ← NATIVE ONLY (navigation shell + entry point)
│   └── src/screens/             ← NATIVE ONLY
│       ├── DashboardScreen.tsx
│       ├── OpenPositionsScreen.tsx
│       ├── TradesScreen.tsx
│       ├── GoalsScreen.tsx
│       └── LockScreen.tsx
├── app.config.cjs               ← Expo config (reads .env)
├── app.json                     ← Expo app metadata
├── .env                         ← API URLs (single source of truth)
└── package.json                 ← scripts and dependencies
```

## What Is Shared vs. Duplicated

### Shared (`frontend/src/`)

Both UIs import and run the same code:

- **`api/client.ts`** — HTTP client (Axios) and WebSocket client. Reads backend URL from Expo config / `.env`.
- **`hooks/*.ts`** — data-fetching and business logic. No UI dependencies; pure TypeScript functions.
- **`utils/formatters.ts`** — currency, percentage, duration formatting.
- **`store/tradingStore.ts`** — shared state.
- **`contexts/AuthContext.tsx`** — auth context.

This is the **data/business logic layer**. Change it once, both UIs update.

### Platform-Specific (duplicated by design)

- **Web**: `App.tsx` uses HTML elements (`<div>`, `<input>`, `<form>`) and CSS.
- **Native**: `mobile/src/screens/*.tsx` use React Native primitives (`<View>`, `<TextInput>`, `<TouchableOpacity>`) and `StyleSheet`.

These are **deliberately separate** because:
- React and React Native are different component libraries.
- Styling systems differ (`CSS` vs `StyleSheet.create()`).
- Platform UX conventions differ (web hover/focus vs native touch/biometric).
- The form factors and navigation patterns are different.

This is not code debt. It is the standard React/React Native architecture.

## Environment Configuration

### `.env` — single source of truth

`frontend/.env` drives both UIs and the Android network policy:

```bash
# Web (Vite replaces these at build time)
VITE_PUBLIC_API_URL=http://<host>:3000/api/v1
VITE_PUBLIC_CABLE_URL=ws://<host>:3000/cable

# Android (app.config.cjs reads these via dotenv)
VITE_PUBLIC_API_URL=http://<host>:3000/api/v1
VITE_PUBLIC_CABLE_URL=ws://<host>:3000/cable
```

### Recommended host values

| Environment | API URL | Notes |
|---|---|---|
| Physical device on WiFi | `http://192.168.x.x:3000/api/v1` | Use your Mac's LAN IP |
| Emulator | `http://10.0.2.2:3000/api/v1` | Emulator host-loopback alias |
| Mobile hotspot (public IP) | `http://<public-ip>:3000/api/v1` | Mac must allow incoming connections |

### Android network security config

`frontend/android/app/src/main/res/xml/network_security_config.xml` must whitelist the same host for cleartext HTTP, or Android blocks the request.

To keep them in sync, use:

```bash
cd frontend
npm run preandroid   # reads .env, updates network_security_config.xml
cd android && ./gradlew assembleRelease
```

Do not edit `network_security_config.xml` manually. Let the pre-build script handle it.

## How to Iterate

### 1. Change data/logic (both UIs)

Edit one file in `frontend/src/`:

- New API endpoint → `frontend/src/api/client.ts` or `frontend/src/hooks/*.ts`
- Bug in calculation → relevant hook
- New formatter → `frontend/src/utils/formatters.ts`

Then rebuild each UI:

```bash
# Web
cd frontend && npm run build

# Android
cd frontend && npm run preandroid
cd android && ./gradlew assembleRelease
```

### 2. Change web UI only

Edit `frontend/App.tsx` (and any web-only components).

```bash
cd frontend && npm run build
```

For local development, use:

```bash
cd frontend && npm run dev
```

### 3. Change mobile UI only

Edit `frontend/mobile/src/screens/*.tsx`.

```bash
cd frontend && npm run preandroid
cd android && android/gradlew assembleRelease
```

Install on device/emulator:

```bash
adb -s <device-id> install -r frontend/android/app/build/outputs/apk/release/app-release.apk
adb -s <device-id> shell am start -n com.dcaliri.tradingtracker/.MainActivity
```

### 4. Change platform-specific behavior within a shared hook

If a hook needs platform-aware behavior, use `Platform.OS` checks inside the hook, not the UI:

```ts
import { Platform } from 'react-native';

const openedAt = Platform.OS === 'web'
  ? toDateTimeLocalValue(new Date().toISOString())
  : new Date().toISOString().slice(0, 16);
```

Both screens import the same hook and adapt their UI around it.

## When to Share vs. Duplicate

| Scenario | Approach |
|---|---|
| API calls, validation, data formatting | **Share** in `frontend/src/hooks/` |
| State management | **Share** in `frontend/src/store/` |
| Button styles, icons, layout patterns that repeat | **Share** via small components in `frontend/src/components/` using `Platform.OS` |
| Whole pages/screens | **Duplicate** — one web version, one native version |
| Navigation structure | **Duplicate** — web uses tabs in `App.tsx`, native uses `@react-navigation/bottom-tabs` |

## Tech Stack

| Layer | Web | Android |
|---|---|---|
| Framework | React 19 + Vite | Expo 57 / React Native 0.86 |
| Language | TypeScript | TypeScript + Kotlin (native shell) |
| HTTP | Axios | Axios (shared `client.ts`) |
| Realtime | WebSocket | WebSocket (shared `client.ts`) |
| Formatters | `src/utils/formatters.ts` | `src/utils/formatters.ts` |
| Build | `vite build` | `gradlew assembleRelease` |
| Dev server | `npm run dev` (HMR) | APK reinstall (no HMR in release) |

## Common Pitfalls

### Forgetting to sync Android network config after changing `.env`

Symptom: web works, Android shows "Failed to load" everywhere.

Fix: run `npm run preandroid` and rebuild.

### Using LAN IP for emulator

Symptom: emulator can't reach backend, but physical device on same WiFi can.

Fix: use `10.0.2.2` for emulator, LAN IP for physical device.

### Importing React Native modules in shared code

Symptom: web build fails with `module not found: react-native`.

Fix: never import `react-native` in `frontend/src/`. Keep RN imports only in `frontend/mobile/`.

### Assuming debug logging is free

The `console.log` interceptor in `frontend/src/api/client.ts` is useful during bringup but adds overhead to every request. Remove or gate it once the app is stable.

## Future Improvements

- Extract truly common UI primitives into `frontend/src/components/` with platform branches.
- Consider `react-native-web` if you want the option to share *some* screens without full duplication.
- For larger teams, shared hooks should have explicit TypeScript interfaces consumed by both screens to prevent drift.
