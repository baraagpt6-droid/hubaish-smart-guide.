from pathlib import Path

JAVA_SOURCE = r"""package com.hubaish.guide;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Keystore-backed encrypted storage for the account session and cached identity. */
public final class HubaishSecureStorageBridge {
    private static final String TAG = "HubaishSecureStore";
    private static final String KEY_ALIAS = "com.hubaish.guide.account.v1";
    private static final String PREFS = "hubaish_secure_account_v1";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private final SharedPreferences preferences;

    public HubaishSecureStorageBridge(Context context) {
        preferences = context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private boolean allowed(String slot) {
        return "session".equals(slot) || "user".equals(slot);
    }

    private SecretKey getOrCreateKey() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(KEY_ALIAS)) {
            return (SecretKey) store.getKey(KEY_ALIAS, null);
        }
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true)
            .setKeySize(256)
            .build();
        generator.init(spec);
        return generator.generateKey();
    }

    @JavascriptInterface
    public synchronized String get(String slot) {
        if (!allowed(slot)) return null;
        String stored = preferences.getString(slot, null);
        if (stored == null || stored.isEmpty()) return null;
        try {
            String[] parts = stored.split("\\.", 2);
            if (parts.length != 2) throw new IllegalArgumentException("Malformed encrypted account value");
            byte[] iv = Base64.decode(parts[0], Base64.NO_WRAP);
            byte[] ciphertext = Base64.decode(parts[1], Base64.NO_WRAP);
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), new GCMParameterSpec(128, iv));
            cipher.updateAAD(slot.getBytes(StandardCharsets.UTF_8));
            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
        } catch (Exception error) {
            Log.w(TAG, "Encrypted account value could not be opened; clearing the invalid value.", error);
            preferences.edit().remove(slot).apply();
            return null;
        }
    }

    @JavascriptInterface
    public synchronized boolean put(String slot, String value) {
        if (!allowed(slot) || value == null || value.length() > 16384) return false;
        try {
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey());
            cipher.updateAAD(slot.getBytes(StandardCharsets.UTF_8));
            byte[] ciphertext = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
            String stored = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP)
                + "."
                + Base64.encodeToString(ciphertext, Base64.NO_WRAP);
            return preferences.edit().putString(slot, stored).commit();
        } catch (Exception error) {
            Log.e(TAG, "Could not encrypt the account value.", error);
            return false;
        }
    }

    @JavascriptInterface
    public synchronized boolean remove(String slot) {
        if (!allowed(slot)) return false;
        return preferences.edit().remove(slot).commit();
    }
}
"""

def write_secure_storage_bridge(destination: Path) -> bool:
    destination.parent.mkdir(parents=True, exist_ok=True)
    current = destination.read_text(encoding="utf-8") if destination.exists() else ""
    if current == JAVA_SOURCE:
        return False
    destination.write_text(JAVA_SOURCE, encoding="utf-8", newline="\n")
    return True
