# Android

This project uses Expo to target Android. There is no dedicated `android/` directory in the repo — it is generated at build time via Expo prebuild.

## Prerequisites

- Node.js 24+
- Java 17 JDK
- Android SDK
- Expo CLI: `npm install -g expo-cli`

## Build APK / AAB

```bash
cd frontend
npx expo prebuild --platform android
cd android
./gradlew assembleDebug   # APK
./gradlew bundleRelease   # AAB
```

## Run on Device / Emulator

```bash
npx expo start --android
```

## Config

Android-specific settings live in `frontend/app.json` under the `expo.android` key.
