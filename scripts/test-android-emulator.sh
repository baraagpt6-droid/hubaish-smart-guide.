#!/usr/bin/env bash
set -euo pipefail

APK_PATH="${1:-}"
API_LEVEL="${2:-unknown}"
LOG_PATH="${3:-/tmp/hubaish-android-logcat.txt}"
PACKAGE_NAME="com.hubaish.guide"

if [[ -z "$APK_PATH" || ! -s "$APK_PATH" ]]; then
  echo "::error::A non-empty debug APK is required for Android API $API_LEVEL."
  echo "APK_PATH=$APK_PATH"
  find "${GITHUB_WORKSPACE:-.}/android/app/build" -type f -name '*.apk' -print 2>/dev/null || true
  exit 1
fi

mkdir -p "$(dirname "$LOG_PATH")"
echo "Installing $APK_PATH on Android API $API_LEVEL."
adb wait-for-device

if ! adb install -r "$APK_PATH"; then
  echo "::error::APK installation failed on Android API $API_LEVEL. Capturing logcat."
  adb logcat -d -v threadtime > "$LOG_PATH" 2>&1 || true
  cat "$LOG_PATH"
  exit 1
fi

adb logcat -c
if ! adb shell monkey -p "$PACKAGE_NAME" 1; then
  echo "::error::Could not launch $PACKAGE_NAME on Android API $API_LEVEL. Capturing logcat."
  adb logcat -d -v threadtime > "$LOG_PATH" 2>&1 || true
  cat "$LOG_PATH"
  exit 1
fi

sleep 10
adb logcat -d -v threadtime > "$LOG_PATH" 2>&1

PID="$(adb shell pidof "$PACKAGE_NAME" | tr -d '\r' || true)"
if [[ -z "$PID" ]]; then
  echo "::error::$PACKAGE_NAME is not running after 10 seconds on Android API $API_LEVEL."
  cat "$LOG_PATH"
  exit 1
fi

if grep -E 'FATAL EXCEPTION|AndroidRuntime.*FATAL|Process: com\.hubaish\.guide.*has died' "$LOG_PATH"; then
  echo "::error::Android runtime crash detected for $PACKAGE_NAME on API $API_LEVEL. Full logcat follows."
  cat "$LOG_PATH"
  exit 1
fi

echo "PASS: $PACKAGE_NAME process $PID remained alive for 10 seconds on Android API $API_LEVEL with no AndroidRuntime fatal crash."
