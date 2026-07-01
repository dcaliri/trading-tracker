## 1. Setup & Configuration

- [ ] 1.1 Add Expo and native dependencies (`expo`, `expo-status-bar`, `expo-splash-screen`, `expo-haptics`, `expo-local-authentication`, `expo-secure-store`) to `frontend/package.json`
- [ ] 1.2 Update `frontend/app.json` Android config (versionCode, versionName, package, adaptive icons, splash)
- [ ] 1.3 Run `npx expo prebuild --platform android` and verify `android/` builds without errors
- [ ] 1.4 Wire environment variables for Android build (`VITE_PUBLIC_API_URL`, `VITE_PUBLIC_CABLE_URL`)

## 2. Android Shell

- [ ] 2.1 Add Android app icons (foreground/background/monochrome) from `frontend/assets/`
- [ ] 2.2 Configure Expo splash screen for Android launch
- [ ] 2.3 Verify app installs on Android 7.0+ emulator and launches without crashes

## 3. Navigation & Theming

- [ ] 3.1 Add bottom tab navigator with Dashboard, Open Positions, Trades, and Goals
- [ ] 3.2 Ensure tab state and routing mirror the web tab patterns
- [ ] 3.3 Apply responsive styles that adapt to narrow mobile widths

## 4. Trading Screens

- [ ] 4.1 Build Open Positions screen using `/api/v1/open_positions` as the source of truth for recommendations
- [ ] 4.2 Ensure any recommendation badge renderer reads the server `recommendation` string and maps it to display labels
- [ ] 4.3 Implement trade close flow (exit price + fees form) calling `/api/v1/trades/:id/close`
- [ ] 4.4 Implement Create Trade screen calling `/api/v1/trades`

## 5. Dashboard & Calendar

- [ ] 5.1 Add Today / Week / Month / 30 days period buttons
- [ ] 5.2 Add Start date and End date input fields with Apply and Clear
- [ ] 5.3 Build Daily P/L calendar grid using `dashboard/daily_breakdown` data
- [ ] 5.4 Wire period changes and custom date ranges to reload dashboard APIs

## 6. Native Auth

- [ ] 6.1 Add biometric/PIN lock screen using `expo-local-authentication` and `expo-secure-store`
- [ ] 6.2 Implement 60-second auth timeout and Remember-me preference
- [ ] 6.3 Graceful fallback from biometric failure to PIN entry

## 7. Build & Verification

- [ ] 7.1 Build debug APK with `./gradlew assembleDebug` and smoke test core flows
- [ ] 7.2 Build release AAB with `./gradlew bundleRelease` and validate signing config
- [ ] 7.3 Verify ActionCable real-time updates work over mobile hotspot networking
