from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from android_tts_audio import JAVA_SOURCE, patch_text_to_speech_source


def main() -> None:
    if not JAVA_SOURCE.is_file():
        raise SystemExit(f"Missing pinned Capacitor TTS source: {JAVA_SOURCE}")
    original = JAVA_SOURCE.read_text(encoding="utf-8")
    patched = patch_text_to_speech_source(original)
    required = (
        "AudioAttributes.CONTENT_TYPE_SPEECH",
        "AudioFocusRequest.Builder",
        "AUDIOFOCUS_GAIN_TRANSIENT",
        "requestSpeechAudioFocus()",
        "abandonSpeechAudioFocus()",
        "setSpeechRate(0.90f)",
        "setPitch(0.98f)",
        "voice.getQuality()",
        "voice.getLatency()",
        "networkConnectionRequired",
    )
    missing = [marker for marker in required if marker not in patched]
    if missing:
        raise SystemExit("Native speech patch is incomplete: " + ", ".join(missing))
    if patch_text_to_speech_source(patched) != patched:
        raise SystemExit("Native speech patch is not idempotent.")
    if JAVA_SOURCE.read_text(encoding="utf-8") != original:
        raise SystemExit("Native speech unit test unexpectedly modified node_modules.")
    if patched == original and "HUBAISH_SPEECH_AUDIO_FOCUS" not in original:
        raise SystemExit("Native speech source was not modified by the patch.")
    print("Android TTS patch tests passed: speech attributes, transient focus lifecycle, 0.90/0.98 tuning, quality metadata and idempotency.")


if __name__ == "__main__":
    main()
