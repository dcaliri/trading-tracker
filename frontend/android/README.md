# Android Development Guide

How to build, install, and debug the Trading Tracker native Android app.

## Prerequisites

- macOS with Android Studio installed
- Android SDK configured at `~/Library/Android/sdk`
- Java Development Kit (JDK 17+)
- Physical Android device or emulator (API 24+)
- Backend server running on port 3000

## Environment Configuration

All backend URLs are defined in `frontend/.env`. This single file drives both the web app, the Android JS bundle, and the Android network security config.

### `.env` format

```
VITE_PUBLIC_API_URL=http://<your-mac-ip>:3000/api/v1
VITE_PUBLIC_CABLE_URL=ws://<your-mac-ip>:3000/cable
```

Example for a local WiFi network:

```
VITE_PUBLIC_API_URL=http://192.168.100.55:3000/api/v1
VITE_PUBLIC_CABLE_URL=ws://192.168.100.55:3000/cable
```

Example for mobile hotspot (uses your Mac's public IP):

```
VITE_PUBLIC_API_URL=http://186.122.2.31:3000/api/v1
VITE_PUBLIC_CABLE_URL=ws://186.122.2.31:3000/cable
```

## Building the APK

### The correct sequence

When you change WiFi or your Mac's IP changes, you only need to:
1. Update `frontend/.env` with the new IPs
2. Run the pre-build script
3. Build the APK

```bash
cd frontend

# 1. Make sure .env has the right IP for your current network
# 2. Update Android network_security_config.xml from .env
npm run preandroid

# 3. Build the APK
cd android && ./gradlew assembleRelease
```

Output: `frontend/android/app/build/outputs/apk/release/app-release.apk`

### What `npm run preandroid` does

The script at `frontend/scripts/update-android-network-config.js`:
1. Reads `frontend/.env`
2. Extracts the hostname/IP from `VITE_PUBLIC_API_URL` and `VITE_PUBLIC_CABLE_URL`
3. Adds them to `frontend/android/app/src/main/res/xml/network_security_config.xml` if not already present

This ensures Android's OS-level cleartext policy matches the JS bundle's backend URL.

### Clean Build

```bash
cd frontend/android
./gradlew clean
./gradlew assembleRelease
```

### What Happens During Build

1. `npm run preandroid` updates `network_security_config.xml` from `.env`
2. Expo CLI bundles JS from `mobile/App.tsx` into `index.android.bundle`
3. Gradle compiles Kotlin/Java native code
4. Assets are copied into the APK
5. The APK is signed with `debug.keystore`

## Project Structure

```
frontend/
├── android/                      # Native Android project
│   ├── app/
│   │   ├── build.gradle          # App-level Gradle config
│   │   ├── debug.keystore        # Debug signing key
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       └── res/xml/
│   │           └── network_security_config.xml   # Auto-updated by preandroid script
│   ├── build.gradle              # Project-level Gradle config
│   ├── gradle.properties         # Build settings (arch, Hermes, etc.)
│   ├── gradlew                   # Gradle wrapper script
│   └── settings.gradle           # Project modules
├── mobile/
│   └── src/screens/              # React Native screens
├── src/
│   ├── api/client.ts             # HTTP + WebSocket client
│   └── hooks/                    # Data hooks
├── scripts/
│   └── update-android-network-config.js  # Syncs .env to Android network config
├── app.config.cjs                # Expo config (reads from .env)
├── app.json                      # Expo app metadata
├── .env                          # Environment config (API URLs)
└── package.json                  # Scripts and dependencies
```

## Entry Point

- **Mobile/Android**: `frontend/mobile/App.tsx`
- **Web**: `frontend/index.tsx`

## Installing on a Device

### Connect via USB

1. Enable Developer Options on your phone
2. Enable USB Debugging
3. Connect via USB cable

```bash
# Verify connection
~/Library/Android/sdk/platform-tools/adb devices

# Install APK
~/Library/Android/sdk/platform-tools/adb -s <device-id> install -r -t frontend/android/app/build/outputs/apk/release/app-release.apk

# Launch the app
~/Library/Android/sdk/platform-tools/adb -s <device-id> shell am start -n com.dcaliri.tradingtracker/.MainActivity
```

## ADB Debugging

```bash
# View logs
~/Library/Android/sdk/platform-tools/adb -s <device-id> logcat

# Filter for app crashes
~/Library/Android/sdk/platform-tools/adb -s <device-id> logcat | grep -E "ReactNativeJS|JavaScriptException|FATAL|AndroidRuntime"

# Clear logs
~/Library/Android/sdk/platform-tools/adb -s <device-id> logcat -c

# Take screenshot
~/Library/Android/sdk/platform-tools/adb -s <device-id> exec-out screencap -p > /tmp/screenshot.png
```

## Common Issues

### "main has not been registered"

The app's entry point (`mobile/App.tsx`) must call `AppRegistry.registerComponent('main', () => App)`. Check that this line exists at the bottom of the file.

### Blank screen / white screen

Check if `expoConfig` is being set before the app renders. `App.tsx` should inject `globalThis.expoConfig` from `expo-constants` so the API client can read the backend URL.

### API requests failing

- Ensure `network_security_config.xml` contains the current IP from `.env`
- Or connect via USB and use `adb reverse tcp:3000 tcp:3000` (uses localhost, no IP needed)
- Verify the backend is running: `curl http://localhost:3000/api/v1/dashboard/pnls?period=today`

### Requests work in browser but not in app

You forgot to run `npm run preandroid` after changing `.env`, or you didn't rebuild the APK after changing network_security_config.xml. Both must match.

## Making Code Changes

1. Edit JS/TS files under `frontend/mobile/` or `frontend/src/`
2. Update `frontend/.env` if needed for your network
3. Rebuild:
   ```bash
   cd frontend
   npm run preandroid
   cd android && ./gradlew assembleRelease
   ```
4. Install: `adb -s <device> install -r -t android/app/build/outputs/apk/release/app-release.apk`
5. Relaunch: `adb -s <device> shell am start -n com.dcaliri.tradingtracker/.MainActivity`

## Release Signing

Currently the app uses the default `debug.keystore`. For production:

1. Generate a release keystore:
   ```bash
   keytool -genkeypair -v -keystore release.keystore -keyalg RSA -keysize 2048 -validity 10000 -alias tradingtracker
   ```

2. Update `frontend/android/app/build.gradle` with your keystore path, alias, and passwords.

3. Update `frontend/android/local.properties` with signing config.

## Updating Media Assets

### Launcher icon (adaptive icon)

The adaptive icon is defined in `frontend/app.json` and requires three source PNGs in `frontend/assets/`:

- `android-icon-foreground.png` — your icon shape/logo, with transparency
- `android-icon-background.png` — solid background or gradient
- `android-icon-monochrome.png` — monochrome version

**Required specs:**
- Size: 216 x 216px
- Format: PNG
- Foreground must have alpha channel

Once the PNGs are in place:

```bash
cd frontend/android/app/src/main/res

# Convert from frontend/assets/ into every mipmap density bucket
for density in mipmap-hdpi mipmap-mdpi mipmap-xhdpi mipmap-xxhdpi mipmap-xxxhdpi mipmap-anydpi-v26; do
  cwebp /absolute/path/to/frontend/assets/android-icon-background.png -o "$density/ic_launcher_background.webp"
  cwebp /absolute/path/to/frontend/assets/android-icon-foreground.png -o "$density/ic_launcher_foreground.webp"
  cwebp /absolute/path/to/frontend/assets/android-icon-monochrome.png -o "$density/ic_launcher_monochrome.webp"
done
```

Then rebuild the APK:

```bash
cd frontend/android && ./gradlew assembleRelease
```

> **Important:** Android launcher icon resource names must match what `mipmap-anydpi-v26/ic_launcher.xml` references:
> - `@mipmap/ic_launcher_background`
> - `@mipmap/ic_launcher_foreground`
> - `@mipmap/ic_launcher_monochrome`

> Do **not** rename them to `android-icon-*.webp`; Android resource names cannot contain hyphens.

### Splash screen / other drawables

Legacy splash logos live under `frontend/android/app/src/main/res/drawable-*/splashscreen_logo.png`. Update those PNGs directly if needed, then rebuild.

### Web favicon and app icon

For the web app, replace `frontend/assets/favicon.png` and `frontend/assets/icon.png`.

## Tech Stack

- **Framework**: Expo 57 / React Native 0.86
- **Native**: Kotlin (MainActivity, MainApplication)
- **Navigation**: React Navigation 6 (bottom tabs)
- **HTTP**: Axios
- **Realtime**: WebSocket (ActionCable-compatible)
- **Hermes**: Enabled (JS engine)
- **New Architecture**: Enabled
