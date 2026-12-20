from pathlib import Path

JAVA_SOURCE = r"""package com.hubaish.guide;

import android.app.Activity;
import android.net.Uri;
import android.os.CancellationSignal;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import org.json.JSONObject;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Native Google Sign-In bridge for the bundled Capacitor WebView.
 *
 * Google Identity Services web sign-in is not supported inside Android WebViews.
 * This bridge opens Android Credential Manager and returns an ID token only to
 * the trusted, locally bundled account page.
 */
public final class HubaishGoogleSignInBridge {
    private final Activity activity;
    private final WebView webView;
    private final CredentialManager credentialManager;
    private final AtomicBoolean requestActive = new AtomicBoolean(false);
    private volatile CancellationSignal activeCancellation;
    private volatile String activeRequestId;

    public HubaishGoogleSignInBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        this.credentialManager = CredentialManager.create(activity);
    }

    @JavascriptInterface
    public void signIn(String requestId, String serverClientId) {
        if (requestId == null || !requestId.matches("[A-Za-z0-9_-]{8,80}")) {
            return;
        }
        if (serverClientId == null ||
                !serverClientId.matches("[0-9]+-[A-Za-z0-9_-]+\\.apps\\.googleusercontent\\.com")) {
            sendResult(requestId, null, "INVALID_CLIENT_ID");
            return;
        }
        if (!requestActive.compareAndSet(false, true)) {
            sendResult(requestId, null, "REQUEST_IN_PROGRESS");
            return;
        }
        activeRequestId = requestId;

        // JavaScriptInterface methods run on WebView's JavaBridge thread.
        // Never access WebView state (including getUrl()) until on the UI thread.
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) {
                finishWithError(requestId, "ACTIVITY_UNAVAILABLE");
                return;
            }
            if (!isTrustedOrigin()) {
                finishWithError(requestId, "UNTRUSTED_ORIGIN");
                return;
            }
            beginSignIn(requestId, serverClientId);
        });
    }

    private boolean isTrustedOrigin() {
        String currentUrl = webView.getUrl();
        if (currentUrl == null) return false;
        Uri uri = Uri.parse(currentUrl);
        return "https".equalsIgnoreCase(uri.getScheme())
                && "localhost".equalsIgnoreCase(uri.getHost());
    }

    private void beginSignIn(String requestId, String serverClientId) {
        if (!isActiveRequest(requestId)) return;
        if (activity.isFinishing() || activity.isDestroyed()) {
            finishWithError(requestId, "ACTIVITY_UNAVAILABLE");
            return;
        }

        try {
            GetGoogleIdOption googleOption = new GetGoogleIdOption.Builder()
                    .setFilterByAuthorizedAccounts(false)
                    .setServerClientId(serverClientId)
                    .setAutoSelectEnabled(false)
                    .build();

            GetCredentialRequest request = new GetCredentialRequest.Builder()
                    .addCredentialOption(googleOption)
                    .build();

            CancellationSignal cancellation = new CancellationSignal();
            activeCancellation = cancellation;

            credentialManager.getCredentialAsync(
                    activity,
                    request,
                    cancellation,
                    ContextCompat.getMainExecutor(activity),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse response) {
                            if (!clearActiveRequest(requestId)) return;
                            Credential credential = response.getCredential();

                            if (!(credential instanceof CustomCredential)) {
                                sendResult(requestId, null, "UNEXPECTED_CREDENTIAL");
                                return;
                            }

                            CustomCredential custom = (CustomCredential) credential;
                            if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(custom.getType())) {
                                sendResult(requestId, null, "UNEXPECTED_CREDENTIAL_TYPE");
                                return;
                            }

                            try {
                                GoogleIdTokenCredential googleCredential =
                                        GoogleIdTokenCredential.createFrom(custom.getData());
                                String idToken = googleCredential.getIdToken();
                                if (idToken == null || idToken.isEmpty()) {
                                    sendResult(requestId, null, "EMPTY_ID_TOKEN");
                                    return;
                                }
                                sendResult(requestId, idToken, null);
                            } catch (RuntimeException error) {
                                sendResult(requestId, null, "INVALID_ID_TOKEN_RESPONSE");
                            }
                        }

                        @Override
                        public void onError(GetCredentialException error) {
                            String exceptionName = error == null
                                    ? ""
                                    : error.getClass().getSimpleName().toLowerCase(java.util.Locale.ROOT);
                            String errorCode = exceptionName.contains("cancel")
                                    ? "USER_CANCELED"
                                    : exceptionName.contains("nocredential")
                                        ? "NO_CREDENTIAL"
                                        : "CREDENTIAL_MANAGER_ERROR";
                            if (clearActiveRequest(requestId)) {
                                sendResult(requestId, null, errorCode);
                            }
                        }
                    }
            );
        } catch (Throwable error) {
            if (clearActiveRequest(requestId)) {
                sendResult(requestId, null, "CREDENTIAL_MANAGER_UNAVAILABLE");
            }
        }
    }

    @JavascriptInterface
    public void cancel(String requestId) {
        if (requestId == null || requestId.length() > 80) return;
        final CancellationSignal signal;
        synchronized (this) {
            if (!requestId.equals(activeRequestId)) return;
            signal = activeCancellation;
            activeCancellation = null;
            activeRequestId = null;
            requestActive.set(false);
        }
        if (signal != null) signal.cancel();
        sendResult(requestId, null, "USER_CANCELED");
    }

    private synchronized boolean isActiveRequest(String requestId) {
        return requestId != null && requestId.equals(activeRequestId);
    }

    private synchronized boolean clearActiveRequest(String requestId) {
        if (requestId == null || !requestId.equals(activeRequestId)) return false;
        activeRequestId = null;
        activeCancellation = null;
        requestActive.set(false);
        return true;
    }

    private void finishWithError(String requestId, String errorCode) {
        if (clearActiveRequest(requestId)) {
            sendResult(requestId, null, errorCode);
        }
    }

    private void sendResult(String requestId, String idToken, String errorCode) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("requestId", requestId);
            if (idToken != null) {
                payload.put("idToken", idToken);
            } else {
                payload.put("errorCode", errorCode == null ? "UNKNOWN_ERROR" : errorCode);
            }

            String script = "window.HubaishGoogleSignInResult && " +
                    "window.HubaishGoogleSignInResult(" + payload.toString() + ");";
            webView.post(() -> {
                if (!activity.isFinishing() && !activity.isDestroyed() && isTrustedOrigin()) {
                    webView.evaluateJavascript(script, null);
                }
            });
        } catch (Exception ignored) {
            // Deliberately do not log credential material or bridge payloads.
        }
    }
}
"""


def write_google_sign_in_bridge(destination: Path) -> bool:
    destination.parent.mkdir(parents=True, exist_ok=True)
    current = destination.read_text(encoding="utf-8") if destination.exists() else ""
    if current == JAVA_SOURCE:
        return False
    destination.write_text(JAVA_SOURCE, encoding="utf-8", newline="\n")
    return True