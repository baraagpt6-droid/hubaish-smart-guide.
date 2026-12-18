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
echo "Waiting for Android Package Manager on API $API_LEVEL."
adb wait-for-device

wait_for_package_manager() {
  local attempt
  for attempt in $(seq 1 12); do
    local boot_state
    boot_state="$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)"
    if [[ "$boot_state" == "1" ]] && timeout 8s adb shell cmd package list packages >/dev/null 2>&1; then
      echo "Package Manager is responding on Android API $API_LEVEL."
      return 0
    fi
    echo "Package Manager is not ready yet (attempt $attempt/12)."
    adb wait-for-device >/dev/null 2>&1 || true
    sleep 5
  done
  return 1
}

if ! wait_for_package_manager; then
  echo "::error::Android Package Manager did not become ready on API $API_LEVEL."
  adb logcat -d -v threadtime > "$LOG_PATH" 2>&1 || true
  tail -n 300 "$LOG_PATH"
  exit 1
fi

INSTALLED=0
for attempt in 1 2 3; do
  echo "Installing APK (attempt $attempt/3) on Android API $API_LEVEL."
  if timeout 90s adb install -r "$APK_PATH"; then
    INSTALLED=1
    break
  fi
  echo "::warning::APK install failed on attempt $attempt/3 for Android API $API_LEVEL."
  if [[ "$attempt" -lt 3 ]]; then
    adb wait-for-device >/dev/null 2>&1 || true
    wait_for_package_manager || true
    sleep 5
  fi
done

if [[ "$INSTALLED" -ne 1 ]]; then
  echo "::error::APK installation failed after 3 attempts on Android API $API_LEVEL. Capturing logcat."
  adb logcat -d -v threadtime > "$LOG_PATH" 2>&1 || true
  tail -n 500 "$LOG_PATH"
  exit 1
fi

adb logcat -c
if ! adb shell monkey -p "$PACKAGE_NAME" 1; then
  echo "::error::Could not launch $PACKAGE_NAME on Android API $API_LEVEL. Capturing logcat."
  adb logcat -d -v threadtime > "$LOG_PATH" 2>&1 || true
  tail -n 500 "$LOG_PATH"
  exit 1
fi

recover_adb_transport() {
  local attempt
  for attempt in $(seq 1 3); do
    echo "Recovering ADB transport (attempt $attempt/3) on Android API $API_LEVEL."
    adb reconnect device >/dev/null 2>&1 || true
    if timeout 20s adb wait-for-device >/dev/null 2>&1 && wait_for_package_manager; then
      echo "PASS: ADB transport recovered on Android API $API_LEVEL."
      return 0
    fi
    if [[ "$attempt" -lt 3 ]]; then
      echo "::warning::Restarting only the ADB server after a transport failure."
      adb kill-server >/dev/null 2>&1 || true
      adb start-server >/dev/null 2>&1 || true
      sleep 3
    fi
  done
  return 1
}

capture_logcat_with_retry() {
  local attempt
  for attempt in $(seq 1 3); do
    if timeout 30s adb logcat -d -v threadtime > "$LOG_PATH" 2>&1; then
      return 0
    fi
    echo "::warning::ADB logcat capture failed (attempt $attempt/3) on Android API $API_LEVEL."
    if [[ "$attempt" -lt 3 ]]; then
      recover_adb_transport || true
      sleep 2
    fi
  done
  return 1
}

sleep 10
if ! capture_logcat_with_retry; then
  echo "::error::Unable to capture Android logcat after ADB recovery attempts on API $API_LEVEL."
  adb devices -l || true
  tail -n 500 "$LOG_PATH" 2>/dev/null || true
  exit 1
fi

TARGET_FATAL_BLOCK="$(
  awk '
    /AndroidRuntime: FATAL EXCEPTION/ {
      collecting = 1
      block = $0 ORS
      next
    }
    collecting {
      block = block $0 ORS
      if ($0 ~ /AndroidRuntime: Process: /) {
        if ($0 ~ /AndroidRuntime: Process: com\.hubaish\.guide([,[:space:]]|$)/) {
          printf "%s", block
          found = 1
        }
        collecting = 0
        block = ""
      }
    }
    END { exit(found ? 0 : 1) }
  ' "$LOG_PATH" 2>/dev/null || true
)"

PID=""
for attempt in $(seq 1 3); do
  PID="$(timeout 15s adb shell pidof "$PACKAGE_NAME" 2>/dev/null | tr -d '\r' || true)"
  if [[ -n "$PID" ]]; then
    break
  fi
  if [[ "$attempt" -lt 3 ]]; then
    echo "::warning::Could not read $PACKAGE_NAME PID (attempt $attempt/3); recovering ADB."
    recover_adb_transport || true
    if ! capture_logcat_with_retry; then
      echo "::error::Unable to refresh logcat after ADB recovery on API $API_LEVEL."
      adb devices -l || true
      tail -n 500 "$LOG_PATH" 2>/dev/null || true
      exit 1
    fi
    sleep 3
  fi
done

# Refresh the crash scan after any ADB reconnection and second logcat capture.
TARGET_FATAL_BLOCK="$(
  awk '
    /AndroidRuntime: FATAL EXCEPTION/ {
      collecting = 1
      block = $0 ORS
      next
    }
    collecting {
      block = block $0 ORS
      if ($0 ~ /AndroidRuntime: Process: /) {
        if ($0 ~ /AndroidRuntime: Process: com[.]hubaish[.]guide([,[:space:]]|$)/) {
          printf "%s", block
          found = 1
        }
        collecting = 0
        block = ""
      }
    }
    END { exit(found ? 0 : 1) }
  ' "$LOG_PATH" 2>/dev/null || true
)"

if [[ -n "$TARGET_FATAL_BLOCK" ]]; then
  echo "::error::Android runtime crash detected in $PACKAGE_NAME on API $API_LEVEL."
  printf '%s\n' "$TARGET_FATAL_BLOCK"
  cat "$LOG_PATH"
  exit 1
fi

if [[ -z "$PID" ]]; then
  echo "::error::$PACKAGE_NAME is not running after 10 seconds on Android API $API_LEVEL; no package-specific FATAL EXCEPTION was recorded."
  tail -n 500 "$LOG_PATH"
  exit 1
fi

echo "PASS: $PACKAGE_NAME process $PID remained alive for 10 seconds on Android API $API_LEVEL with no package-specific AndroidRuntime fatal crash."