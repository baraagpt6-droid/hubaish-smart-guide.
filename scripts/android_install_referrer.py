"""Native Google Play Install Referrer bridge fragments for the generated Capacitor MainActivity."""

GRADLE_DEPENDENCY = 'implementation "com.android.installreferrer:installreferrer:2.2"'

IMPORT_LINES = (
    "import android.content.SharedPreferences;\n",
    "import android.net.Uri;\n",
    "import com.android.installreferrer.api.InstallReferrerClient;\n",
    "import com.android.installreferrer.api.InstallReferrerStateListener;\n",
    "import com.android.installreferrer.api.ReferrerDetails;\n",
)

FIELDS = """
    private final AtomicBoolean hubaishInstallReferrerInFlight = new AtomicBoolean(false);
    private volatile String hubaishInstallReferrerCode = "";
    private volatile String hubaishLastDispatchedReferrer = "";
"""

JAVA_METHODS = r"""
    private void readHubaishInstallReferrer() {
        try {
            SharedPreferences preferences = getSharedPreferences("hubaish_install_referrer_v1", MODE_PRIVATE);
            String savedCode = preferences.getString("referral_code", "");
            if (savedCode != null && savedCode.matches("HB-[A-F0-9]{6}")) {
                hubaishInstallReferrerCode = savedCode;
                dispatchHubaishInstallReferrer();
                return;
            }
        } catch (Throwable error) {
            Log.w("HubaishReferrer", "Could not read the locally saved install attribution.");
        }
        if (!hubaishInstallReferrerInFlight.compareAndSet(false, true)) return;
        final InstallReferrerClient client;
        try {
            client = InstallReferrerClient.newBuilder(this).build();
        } catch (Throwable error) {
            hubaishInstallReferrerInFlight.set(false);
            Log.w("HubaishReferrer", "Could not create the Play Install Referrer client.", error);
            return;
        }
        try {
            client.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int responseCode) {
                    try {
                        if (responseCode != InstallReferrerClient.InstallReferrerResponse.OK) {
                            Log.i("HubaishReferrer", "Play Install Referrer is not available for this installation.");
                            return;
                        }
                        ReferrerDetails details = client.getInstallReferrer();
                        String raw = details == null ? "" : details.getInstallReferrer();
                        String query = raw == null ? "" : raw.trim();
                        while (query.startsWith("?") || query.startsWith("&")) query = query.substring(1);
                        String code = Uri.parse("https://referrer.invalid/?" + query).getQueryParameter("ref");
                        if (code == null) return;
                        code = code.trim().toUpperCase(java.util.Locale.ROOT);
                        if (!code.matches("HB-[A-F0-9]{6}")) return;
                        getSharedPreferences("hubaish_install_referrer_v1", MODE_PRIVATE)
                            .edit().putString("referral_code", code).apply();
                        hubaishInstallReferrerCode = code;
                        dispatchHubaishInstallReferrer();
                    } catch (Throwable error) {
                        Log.w("HubaishReferrer", "Could not process the Play installation attribution.", error);
                    } finally {
                        try { client.endConnection(); } catch (Throwable ignored) {}
                        hubaishInstallReferrerInFlight.set(false);
                    }
                }

                @Override
                public void onInstallReferrerServiceDisconnected() {
                    try { client.endConnection(); } catch (Throwable ignored) {}
                    hubaishInstallReferrerInFlight.set(false);
                }
            });
        } catch (Throwable error) {
            try { client.endConnection(); } catch (Throwable ignored) {}
            hubaishInstallReferrerInFlight.set(false);
            Log.w("HubaishReferrer", "Play Install Referrer connection failed.", error);
        }
    }

    private void dispatchHubaishInstallReferrer() {
        final String code = hubaishInstallReferrerCode;
        if (!hubaishStartupReady.get() || code == null || !code.matches("HB-[A-F0-9]{6}") ||
            code.equals(hubaishLastDispatchedReferrer) || getBridge() == null ||
            getBridge().getWebView() == null) return;
        final WebView webView = getBridge().getWebView();
        final String script = "window.dispatchEvent(new CustomEvent('hubaish:install-referrer',{detail:{code:" +
            org.json.JSONObject.quote(code) + "}}));";
        webView.post(() -> {
            try {
                if (!isFinishing() && code.equals(hubaishInstallReferrerCode)) {
                    webView.evaluateJavascript(script, null);
                    hubaishLastDispatchedReferrer = code;
                }
            } catch (Throwable error) {
                Log.w("HubaishReferrer", "Could not deliver install attribution to the app view.", error);
            }
        });
    }
"""
