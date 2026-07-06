## Context

The current Trading Tracker web UI is built with React + Vite and is Expo-ready. An Android app will reuse that UI layer through React Native Web / Expo, prebuilding a native Android wrapper. The backend is already a Rails API with ActionCable real-time feeds, so the mobile app is a thin client consuming existing endpoints.

## Goals / Non-Goals

**Goals:**
- Deliver an installable Android app (APK/AAB) that runs on Android 7.0+ (API 24+).
- Reuse the existing React component tree with minimal duplication.
- Native feel: splash screen, app icon, and standard Android navigation.
- Offline-friendly UI shell (future enhancement) without breaking the current web experience.

**Non-Goals:**
- iOS build or App Store distribution in this change.
- Backend API changes or new endpoints.
- Embedded browser WebView shell — must render as native views via Expo.

## Decisions

**Use Expo prebuild instead of pure React Native CLI.**
- Rationale: The `frontend/` repo already has `app.json`, Expo metadata, and `react-native-web`. Expo prebuild generates the `android/` folder on demand and gives us a managed native project without committing native Android boilerplate.

**Keep API layer identical to the web frontend.**
- Rationale: The existing `frontend/src/api/client.ts` already handles `axios`, ActionCable, and environment-based URLs. The Android build will read `VITE_PUBLIC_API_URL` and `VITE_PUBLIC_CABLE_URL` the same way the web dev server does.

**Capability-based navigation via bottom tabs.**
- Rationale: Maps directly to the web tabs (`Dashboard`, `Open Positions`, `Trades`, `Goals`). Reuses the same panel components with responsive styles.

**No new backend schemas or migrations.**
- Rationale: Reduce blast radius. All data is fetched from `/api/v1`.

**Device biometric auth as an opt-in screen.**
- Rationale: Keeps the app usable without forcing device-level enrollment, but gives traders who want PIN/biometric lock a clean toggle.

## Risks / Trade-offs

- **Expo prebuild drift** → Mitigation: Lock Expo SDK and module versions in `frontend/package.json`, run `npx expo prebuild --platform android` reproducibly.
- **React Native Web edge-case rendering** → Mitigation: Stick to flexbox, text, and image primitives already used by the web build; avoid web-only libraries.
- **Play Store policy / screenshot requirements** → Mitigation: Defer store listing polish to a follow-up change; this change focuses on a runnable APK/AAB.
