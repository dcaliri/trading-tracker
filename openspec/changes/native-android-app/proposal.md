## Why

The current web UI lives inside a mobile browser view. A native Android app will give traders faster access to positions, quicker order management, and offline-friendly access when connectivity is spotty. It also opens distribution through the Play Store.

## What Changes

- Add a new Expo-managed Android app hosted under `frontend/android-app/`.
- Reuse the existing React + TypeScript UI through React Native Web / Expo.
- Add native Android permissions, splash screen, and app icon.
- Wire the app to the existing Rails API and ActionCable backend.

## Capabilities

### New Capabilities
- `native-trading`: Core trading flows implemented for Android (open trades, close trades, view positions, recommendations).
- `native-dashboard`: Android dashboard with period filters, date range picker, and daily P/L calendar.
- `native-auth`: Optional device-level auth (biometrics / PIN) before opening the trading app.

### Modified Capabilities
- `open_positions`: recommendation logic moves to `/api/v1/open_positions` so all clients consume the same server-authoritative value.

## Impact

- Adds `frontend/android-app/` (Expo prebuild output, app config, Android manifest).
- Reuses existing `/api/v1` endpoints and ActionCable channels.
- New dependency: `expo`, `expo-status-bar`, `expo-splash-screen`, and standard Expo modules for Android.
- No backend or database changes.
