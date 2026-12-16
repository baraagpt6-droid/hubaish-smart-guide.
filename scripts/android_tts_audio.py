from __future__ import annotations

from pathlib import Path
import re


JAVA_SOURCE = Path(
    "node_modules/@capacitor-community/text-to-speech/android/src/main/java/"
    "com/getcapacitor/community/tts/TextToSpeech.java"
)


def _replace_once(source: str, old: str, new: str, label: str) -> str:
    count = source.count(old)
    if count != 1:
        raise RuntimeError(f"Expected exactly one {label} anchor, found {count}.")
    return source.replace(old, new, 1)


def patch_text_to_speech_source(source: str) -> str:
    """Patch the pinned Capacitor TTS Android implementation idempotently."""
    marker = "HUBAISH_SPEECH_AUDIO_FOCUS"
    if marker in source:
        required = (
            "AudioAttributes.CONTENT_TYPE_SPEECH",
            "AudioFocusRequest.Builder",
            "setSpeechRate(0.90f)",
            "setPitch(0.98f)",
            "requestSpeechAudioFocus()",
            "abandonSpeechAudioFocus()",
            "voice.getQuality()",
            "voice.getLatency()",
        )
        missing = [item for item in required if item not in source]
        if missing:
            raise RuntimeError("Partially applied speech patch; missing: " + ", ".join(missing))
        return source

    source = _replace_once(
        source,
        "import android.content.pm.ResolveInfo;\n",
        "import android.content.pm.ResolveInfo;\n"
        "import android.media.AudioAttributes;\n"
        "import android.media.AudioFocusRequest;\n"
        "import android.media.AudioManager;\n",
        "Android audio imports",
    )
    source = _replace_once(
        source,
        "    private Context context;\n"
        "    private android.speech.tts.TextToSpeech tts = null;\n",
        "    private Context context;\n"
        "    private android.speech.tts.TextToSpeech tts = null;\n"
        "    // HUBAISH_SPEECH_AUDIO_FOCUS: speech-only routing and transient focus.\n"
        "    private final AudioManager audioManager;\n"
        "    private final AudioAttributes speechAudioAttributes;\n"
        "    private final AudioManager.OnAudioFocusChangeListener speechAudioFocusListener;\n"
        "    private Object speechAudioFocusRequest;\n"
        "    private volatile boolean speechAudioFocusHeld = false;\n",
        "native audio focus fields",
    )
    source = _replace_once(
        source,
        "    TextToSpeech(Context context) {\n"
        "        this.context = context;\n"
        "        try {\n",
        "    TextToSpeech(Context context) {\n"
        "        this.context = context;\n"
        "        audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);\n"
        "        speechAudioAttributes = new AudioAttributes.Builder()\n"
        "            .setUsage(AudioAttributes.USAGE_ASSISTANCE_ACCESSIBILITY)\n"
        "            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)\n"
        "            .build();\n"
        "        speechAudioFocusListener = focusChange -> {\n"
        "            if (focusChange == AudioManager.AUDIOFOCUS_LOSS ||\n"
        "                focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {\n"
        "                stopAfterAudioFocusLoss();\n"
        "            }\n"
        "        };\n"
        "        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {\n"
        "            speechAudioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)\n"
        "                .setAudioAttributes(speechAudioAttributes)\n"
        "                .setAcceptsDelayedFocusGain(false)\n"
        "                .setOnAudioFocusChangeListener(speechAudioFocusListener)\n"
        "                .build();\n"
        "        }\n"
        "        try {\n",
        "native audio focus initialization",
    )
    source = _replace_once(
        source,
        "    @Override\n"
        "    public void onInit(int status) {\n"
        "        this.initializationStatus = status;\n"
        "    }",
        "    @Override\n"
        "    public void onInit(int status) {\n"
        "        this.initializationStatus = status;\n"
        "        if (status == android.speech.tts.TextToSpeech.SUCCESS && tts != null) {\n"
        "            try {\n"
        "                tts.setAudioAttributes(speechAudioAttributes);\n"
        "                tts.setSpeechRate(0.90f);\n"
        "                tts.setPitch(0.98f);\n"
        "            } catch (Exception error) {\n"
        "                Log.w(LOG_TAG, \"Could not apply speech audio defaults\", error);\n"
        "            }\n"
        "        }\n"
        "    }",
        "speech engine initialization defaults",
    )
    source = _replace_once(
        source,
        "        tts.speak(text, queueStrategy, ttsParams, callbackId);\n"
        "    }",
        "        if (!requestSpeechAudioFocus()) {\n"
        "            requests.remove(callbackId);\n"
        "            resultCallback.onError();\n"
        "            return;\n"
        "        }\n"
        "        try {\n"
        "            tts.speak(text, queueStrategy, ttsParams, callbackId);\n"
        "        } catch (RuntimeException error) {\n"
        "            requests.remove(callbackId);\n"
        "            abandonSpeechAudioFocus();\n"
        "            throw error;\n"
        "        }\n"
        "    }",
        "speech AudioFocus acquisition before utterance playback",
    )
    source = _replace_once(
        source,
        "    public void stop() {\n"
        "        tts.stop();\n"
        "        requests.clear();\n"
        "    }",
        "    public void stop() {\n"
        "        if (tts != null) tts.stop();\n"
        "        requests.clear();\n"
        "        abandonSpeechAudioFocus();\n"
        "    }\n"
        "\n"
        "    private synchronized boolean requestSpeechAudioFocus() {\n"
        "        if (speechAudioFocusHeld || audioManager == null) return true;\n"
        "        final int result;\n"
        "        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && speechAudioFocusRequest != null) {\n"
        "            result = audioManager.requestAudioFocus((AudioFocusRequest) speechAudioFocusRequest);\n"
        "        } else {\n"
        "            result = audioManager.requestAudioFocus(\n"
        "                speechAudioFocusListener,\n"
        "                AudioManager.STREAM_MUSIC,\n"
        "                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT\n"
        "            );\n"
        "        }\n"
        "        speechAudioFocusHeld = result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;\n"
        "        return speechAudioFocusHeld;\n"
        "    }\n"
        "\n"
        "    private synchronized void abandonSpeechAudioFocus() {\n"
        "        if (!speechAudioFocusHeld || audioManager == null) return;\n"
        "        speechAudioFocusHeld = false;\n"
        "        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && speechAudioFocusRequest != null) {\n"
        "            audioManager.abandonAudioFocusRequest((AudioFocusRequest) speechAudioFocusRequest);\n"
        "        } else {\n"
        "            audioManager.abandonAudioFocus(speechAudioFocusListener);\n"
        "        }\n"
        "    }\n"
        "\n"
        "    private void stopAfterAudioFocusLoss() {\n"
        "        if (tts != null) tts.stop();\n"
        "        requests.clear();\n"
        "        abandonSpeechAudioFocus();\n"
        "    }",
        "speech AudioFocus release paths",
    )
    source = _replace_once(
        source,
        "    public void onDestroy() {\n"
        "        if (tts == null) {\n"
        "            return;\n"
        "        }\n"
        "        tts.stop();\n"
        "        tts.shutdown();\n"
        "    }",
        "    public void onDestroy() {\n"
        "        abandonSpeechAudioFocus();\n"
        "        if (tts == null) return;\n"
        "        tts.stop();\n"
        "        requests.clear();\n"
        "        tts.shutdown();\n"
        "    }",
        "speech AudioFocus destruction cleanup",
    )
    source = _replace_once(
        source,
        "        obj.put(\"localService\", !voice.isNetworkConnectionRequired());\n"
        "        obj.put(\"default\", false);",
        "        obj.put(\"localService\", !voice.isNetworkConnectionRequired());\n"
        "        obj.put(\"networkConnectionRequired\", voice.isNetworkConnectionRequired());\n"
        "        obj.put(\"quality\", voice.getQuality());\n"
        "        obj.put(\"latency\", voice.getLatency());\n"
        "        obj.put(\"default\", false);",
        "high-quality local voice metadata",
    )

    # Release transient focus on utterance completion and errors. Keep callback
    # resolution/rejection unchanged and release even if user callbacks fail.
    source = _replace_once(
        source,
        "                        if (callback != null) {\n"
        "                            callback.onDone();\n"
        "                            requests.remove(utteranceId);\n"
        "                        }",
        "                        if (callback != null) {\n"
        "                            try { callback.onDone(); }\n"
        "                            finally { requests.remove(utteranceId); abandonSpeechAudioFocus(); }\n"
        "                        }",
        "utterance completion focus cleanup",
    )
    source = _replace_once(
        source,
        "                        if (callback != null) {\n"
        "                            callback.onError();\n"
        "                            requests.remove(utteranceId);\n"
        "                        }",
        "                        if (callback != null) {\n"
        "                            try { callback.onError(); }\n"
        "                            finally { requests.remove(utteranceId); abandonSpeechAudioFocus(); }\n"
        "                        }",
        "utterance error focus cleanup",
    )
    return source


def patch_text_to_speech_file(path: Path = JAVA_SOURCE) -> bool:
    if not path.is_file():
        raise FileNotFoundError(f"Capacitor TextToSpeech Java source not found: {path}")
    original = path.read_text(encoding="utf-8")
    patched = patch_text_to_speech_source(original)
    if patched == original:
        return False
    path.write_text(patched, encoding="utf-8", newline="\n")
    return True
