#!/usr/bin/env bash
#
# Build a release APK pointed at a physical device's LAN IP and install it
# on that specific device. The normal emulator flow (.env -> 10.0.2.2,
# install on emulator) is left untouched: this script only temporarily
# rewrites .env for the duration of the build, then restores it.
#
# Usage:
#   ./scripts/build-and-install-device.sh <LAN_IP> <DEVICE_ID>
#
# Example:
#   ./scripts/build-and-install-device.sh 192.168.1.42 3C15B10054E00000
#
set -euo pipefail

IP="${1:-}"
DEVICE="${2:-}"

if [ -z "$IP" ] || [ -z "$DEVICE" ]; then
  echo "Usage: $0 <LAN_IP> <DEVICE_ID>" >&2
  echo "  LAN_IP    : computer's IP on the device's network (e.g. 192.168.1.42)" >&2
  echo "  DEVICE_ID : adb device serial (see: adb devices)" >&2
  exit 1
fi

# Resolve paths relative to this script (frontend/scripts -> frontend)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ANDROID_DIR="$FRONTEND_DIR/android"
ENV_FILE="$FRONTEND_DIR/.env"
ENV_BACKUP="$FRONTEND_DIR/.env.device.bak"

# Locate adb (prefer PATH, fall back to the standard macOS location)
if command -v adb >/dev/null 2>&1; then
  ADB="adb"
else
  ADB="$HOME/Library/Android/sdk/platform-tools/adb"
fi

echo "==> Target device: $DEVICE"
echo "==> Backend will be reached at http://$IP:3000 (from the device)"

# Confirm the device is connected
if ! "$ADB" -s "$DEVICE" get-state >/dev/null 2>&1; then
  echo "Error: device '$DEVICE' is not connected. Run 'adb devices' to list." >&2
  exit 1
fi

# Back up .env and rewrite it to point at the device's network.
# Restored automatically on exit (success or failure) via the trap below.
cp "$ENV_FILE" "$ENV_BACKUP"

cleanup() {
  if [ -f "$ENV_BACKUP" ]; then
    mv "$ENV_BACKUP" "$ENV_FILE"
    echo "==> Restored original .env (emulator flow unaffected)."
  fi
}
trap cleanup EXIT

cat > "$ENV_FILE" <<EOF
# Base URL for the backend API (physical device build)
VITE_PUBLIC_API_URL=http://$IP:3000/api/v1

# WebSocket URL for ActionCable / real-time updates
VITE_PUBLIC_CABLE_URL=ws://$IP:3000/cable
EOF

# Allow cleartext traffic to the device IP in the network security config.
echo "==> Updating Android network security config for $IP ..."
node "$FRONTEND_DIR/scripts/update-android-network-config.js"

# Build a fresh release APK (API URLs are baked in from .env at build time).
echo "==> Building release APK ..."
cd "$ANDROID_DIR"
./gradlew assembleRelease

APK="$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk"
if [ ! -f "$APK" ]; then
  echo "Error: APK not found at $APK" >&2
  exit 1
fi

# Install onto the specified physical device only.
echo "==> Installing on $DEVICE ..."
"$ADB" -s "$DEVICE" install -r "$APK"

echo "==> Done. App installed on $DEVICE (backend: http://$IP:3000/api/v1)."
