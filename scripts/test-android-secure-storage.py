from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from android_secure_storage import JAVA_SOURCE


def main() -> None:
    required = (
        'KeyStore.getInstance("AndroidKeyStore")',
        'KeyGenParameterSpec.Builder',
        'KeyProperties.BLOCK_MODE_GCM',
        'Cipher.getInstance(TRANSFORMATION)',
        'cipher.updateAAD(slot.getBytes(StandardCharsets.UTF_8))',
        'Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP)',
        'preferences.edit().putString(slot, stored).commit()',
        'return "session".equals(slot) || "user".equals(slot)',
        '@JavascriptInterface',
    )
    missing = [item for item in required if item not in JAVA_SOURCE]
    if missing:
        raise SystemExit("Android secure-storage bridge is incomplete: " + ", ".join(missing))
    if 'getSharedPreferences(PREFS, Context.MODE_PRIVATE)' not in JAVA_SOURCE:
        raise SystemExit("Encrypted storage must use private application preferences.")
    if 'AES/GCM/NoPadding' not in JAVA_SOURCE or '.setRandomizedEncryptionRequired(true)' not in JAVA_SOURCE:
        raise SystemExit("Encrypted storage must use randomized authenticated AES-GCM.")
    print("Android account storage tests passed: Keystore AES-GCM, per-slot AAD, restricted keys, encrypted persistence and JS bridge.")


if __name__ == "__main__":
    main()
