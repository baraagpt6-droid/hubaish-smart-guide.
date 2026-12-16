DEBUG_CSP_MARKER = "// Hubaish Debug-only local Worker CSP exception"

DEBUG_CSP_BLOCK = """// Hubaish Debug-only local Worker CSP exception
// The shared web CSP remains HTTPS-only for production. Permit the local
// Wrangler endpoint only inside the merged Debug WebView assets.
tasks.configureEach {
    if (name == "mergeDebugAssets") {
        doLast {
            def debugIndex = file("$buildDir/intermediates/assets/debug/mergeDebugAssets/public/index.html")
            if (!debugIndex.isFile()) {
                throw new GradleException("Merged Debug WebView index.html is missing; cannot apply the local Worker CSP rule.")
            }
            def html = debugIndex.getText("UTF-8")
            def cspMarker = "connect-src 'self'"
            if (html.count(cspMarker) != 1) {
                throw new GradleException("Expected one CSP connect-src marker in merged Debug assets.")
            }
            if (!html.contains("http://localhost:8787")) {
                html = html.replace(cspMarker, cspMarker + " http://localhost:8787")
                debugIndex.write(html, "UTF-8")
            }
            logger.lifecycle("Local Worker CSP exception applied to Debug assets only.")
        }
    }
}
"""


def patch_android_app_gradle_source(source: str) -> str:
    if DEBUG_CSP_MARKER in source:
        if 'http://localhost:8787' not in source or 'name == "mergeDebugAssets"' not in source:
            raise ValueError("An incomplete Debug-only CSP patch already exists in android/app/build.gradle.")
        return source
    anchor = "apply from: 'capacitor.build.gradle'"
    if source.count(anchor) != 1:
        raise ValueError("Could not locate the unique Capacitor Gradle anchor for the Debug-only CSP patch.")
    return source.replace(anchor, anchor + "\n\n" + DEBUG_CSP_BLOCK, 1)
