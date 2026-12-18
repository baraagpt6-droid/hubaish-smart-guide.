#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TEMP_DIR"' EXIT
FAKE_BIN="$TEMP_DIR/bin"
STATE_DIR="$TEMP_DIR/state"
mkdir -p "$FAKE_BIN" "$STATE_DIR"
APK="$TEMP_DIR/fake-debug.apk"
LOG="$TEMP_DIR/fake-logcat.txt"
printf 'fake debug apk fixture\n' > "$APK"

cat > "$FAKE_BIN/adb" <<'ADB'
#!/usr/bin/env bash
set -euo pipefail
STATE="${FAKE_ADB_STATE:?}"
printf '%s\n' "$*" >> "$STATE/commands.log"

case "${1:-}" in
  wait-for-device) exit 0 ;;
  reconnect)
    echo "simulated transient reconnect miss" >&2
    exit 1
    ;;
  kill-server|start-server) exit 0 ;;
  install)
    echo "Performing Streamed Install"
    echo "Success"
    exit 0
    ;;
  logcat)
    case "${2:-}" in
      -c) exit 0 ;;
      -d)
        COUNT=0
        [[ -f "$STATE/logcat-count" ]] && COUNT="$(cat "$STATE/logcat-count")"
        COUNT=$((COUNT + 1))
        printf '%s' "$COUNT" > "$STATE/logcat-count"
        if [[ "$COUNT" -eq 1 ]]; then
          echo "adb: device offline" >&2
          exit 255
        fi
        if [[ "${FAKE_ADB_FATAL:-0}" == "1" ]]; then
          echo "12-18 18:00:00.000  1234  1234 E AndroidRuntime: FATAL EXCEPTION: main"
          echo "12-18 18:00:00.001  1234  1234 E AndroidRuntime: Process: com.hubaish.guide, PID: 12345"
          echo "12-18 18:00:00.002  1234  1234 E AndroidRuntime: java.lang.RuntimeException: simulated fatal crash"
          exit 0
        fi
        echo "12-18 18:00:00.000  1234  1234 I ActivityManager: Start proc com.hubaish.guide"
        exit 0
        ;;
    esac
    ;;
  shell)
    case "${2:-}" in
      getprop) echo "1"; exit 0 ;;
      cmd) echo "package:com.hubaish.guide"; exit 0 ;;
      monkey) echo "Events injected: 1"; exit 0 ;;
      pidof) echo "12345"; exit 0 ;;
    esac
    ;;
  devices)
    printf 'List of devices attached\nemulator-5554 device product:sdk_gphone64_x86_64\n'
    exit 0
    ;;
esac

echo "Unexpected fake adb command: $*" >&2
exit 2
ADB
chmod +x "$FAKE_BIN/adb"

cat > "$FAKE_BIN/sleep" <<'SLEEP'
#!/usr/bin/env bash
exit 0
SLEEP
chmod +x "$FAKE_BIN/sleep"

export FAKE_ADB_STATE="$STATE_DIR"
export PATH="$FAKE_BIN:$PATH"

OUTPUT="$(
  bash "$ROOT/scripts/test-android-emulator.sh" "$APK" "35" "$LOG" 2>&1
)" || {
  printf '%s\n' "$OUTPUT"
  exit 1
}

printf '%s\n' "$OUTPUT"
grep -Fq "ADB logcat capture failed (attempt 1/3)" <<< "$OUTPUT"
grep -Fq "ADB transport recovered" <<< "$OUTPUT"
grep -Fq "PASS: com.hubaish.guide process 12345 remained alive" <<< "$OUTPUT"
grep -Fq "reconnect device" "$STATE_DIR/commands.log"

COUNT="$(cat "$STATE_DIR/logcat-count")"
[[ "$COUNT" -ge 2 ]]
echo "PASS: transient ADB offline was recovered, logcat re-captured, and app liveness check completed."

FATAL_STATE="$TEMP_DIR/fatal-state"
mkdir -p "$FATAL_STATE"
export FAKE_ADB_STATE="$FATAL_STATE"
export FAKE_ADB_FATAL=1
set +e
bash "$ROOT/scripts/test-android-emulator.sh" "$APK" "35" "$TEMP_DIR/fatal-logcat.txt" > "$TEMP_DIR/fatal-output.txt" 2>&1
FATAL_EXIT=$?
set -e
if [[ "$FATAL_EXIT" -eq 0 ]]; then
  cat "$TEMP_DIR/fatal-output.txt"
  echo "::error::The emulator test accepted a simulated package FATAL EXCEPTION."
  exit 1
fi
grep -Fq "Android runtime crash detected in com.hubaish.guide" "$TEMP_DIR/fatal-output.txt"
echo "PASS: a package-specific FATAL EXCEPTION still fails the emulator test."
