#!/usr/bin/env python3
"""Regression tests for the generated Android Gradle repository patch."""

from pathlib import Path
import tempfile
import unittest

from android_gradle_repositories import (
    MAVEN_CENTRAL_MIRROR,
    ensure_android_gradle_mirrors,
    ensure_maven_central_mirror,
)


class MavenMirrorTests(unittest.TestCase):
    def test_mirror_precedes_every_groovy_and_kotlin_maven_central_declaration(self):
        with tempfile.TemporaryDirectory(prefix="hubaish-gradle-mirror-") as temporary:
            android = Path(temporary) / "android"
            (android / "app").mkdir(parents=True)
            (android / "capacitor-plugin").mkdir(parents=True)
            (android / "build.gradle").write_text(
                "buildscript {\n    repositories {\n        google()\n        mavenCentral()\n    }\n    dependencies {\n        classpath \"org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.0\"\n    }\n}\n",
                encoding="utf-8",
            )
            (android / "settings.gradle").write_text(
                "pluginManagement {\n    repositories {\n        google()\n        mavenCentral()\n    }\n}\n",
                encoding="utf-8",
            )
            (android / "app" / "build.gradle.kts").write_text(
                "repositories {\n    google()\n    mavenCentral()\n}\n"
                "dependencies {\n    implementation(\"org.jetbrains.kotlin:kotlin-stdlib:2.2.0\")\n}\n",
                encoding="utf-8",
            )
            ignored = android / ".gradle" / "caches"
            ignored.mkdir(parents=True)
            (ignored / "cache.gradle").write_text("repositories { mavenCentral() }\n", encoding="utf-8")

            result = ensure_maven_central_mirror(android)
            self.assertEqual(result, {"declarations": 3, "inserted": 3, "modified_files": 3})
            self.assertIn("org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.0", (android / "build.gradle").read_text(encoding="utf-8"))
            self.assertIn("org.jetbrains.kotlin:kotlin-stdlib:2.2.0", (android / "app" / "build.gradle.kts").read_text(encoding="utf-8"))

            for path in (android / "build.gradle", android / "settings.gradle", android / "app" / "build.gradle.kts"):
                lines = path.read_text(encoding="utf-8").splitlines()
                indexes = [i for i, line in enumerate(lines) if "mavenCentral()" in line]
                self.assertEqual(len(indexes), 1)
                self.assertIn(MAVEN_CENTRAL_MIRROR, lines[indexes[0] - 1])

            self.assertEqual(
                (ignored / "cache.gradle").read_text(encoding="utf-8"),
                "repositories { mavenCentral() }\n",
            )

            before = {
                path: path.read_text(encoding="utf-8")
                for path in (android / "build.gradle", android / "settings.gradle", android / "app" / "build.gradle.kts")
            }
            second = ensure_maven_central_mirror(android)
            self.assertEqual(second, {"declarations": 3, "inserted": 0, "modified_files": 0})
            after = {path: path.read_text(encoding="utf-8") for path in before}
            self.assertEqual(after, before)

    def test_fails_closed_when_no_maven_central_fallback_exists(self):
        with tempfile.TemporaryDirectory(prefix="hubaish-gradle-no-maven-") as temporary:
            android = Path(temporary) / "android"
            android.mkdir()
            (android / "build.gradle").write_text("repositories { google() }\n", encoding="utf-8")
            with self.assertRaisesRegex(RuntimeError, "No mavenCentral"):
                ensure_maven_central_mirror(android)


    def test_mirror_also_covers_capacitor_android_source_outside_generated_android_folder(self):
        with tempfile.TemporaryDirectory(prefix="hubaish-capacitor-gradle-mirror-") as temporary:
            root = Path(temporary)
            android = root / "android"
            capacitor = root / "node_modules" / "@capacitor" / "android" / "capacitor"
            android.mkdir(parents=True)
            capacitor.mkdir(parents=True)
            (android / "build.gradle").write_text(
                "buildscript {\n    repositories {\n        mavenCentral()\n    }\n}\n",
                encoding="utf-8",
            )
            (capacitor / "build.gradle").write_text(
                "buildscript {\n    repositories {\n        google()\n        mavenCentral()\n    }\n}\n"
                "repositories {\n    google()\n    mavenCentral()\n}\n",
                encoding="utf-8",
            )

            result = ensure_android_gradle_mirrors(android, capacitor)
            self.assertEqual(result, {"declarations": 3, "inserted": 3, "modified_files": 2, "roots_scanned": 2})
            for path in (android / "build.gradle", capacitor / "build.gradle"):
                lines = path.read_text(encoding="utf-8").splitlines()
                indexes = [i for i, line in enumerate(lines) if "mavenCentral()" in line]
                self.assertGreater(len(indexes), 0)
                for index in indexes:
                    self.assertIn(MAVEN_CENTRAL_MIRROR, lines[index - 1])

            second = ensure_android_gradle_mirrors(android, capacitor)
            self.assertEqual(second, {"declarations": 3, "inserted": 0, "modified_files": 0, "roots_scanned": 2})


    def test_mirror_covers_all_installed_capacitor_android_plugins(self):
        with tempfile.TemporaryDirectory(prefix="hubaish-all-capacitor-mirrors-") as temporary:
            root = Path(temporary)
            android = root / "android"
            capacitor = root / "node_modules" / "@capacitor" / "android" / "capacitor"
            app_plugin = root / "node_modules" / "@capacitor" / "app" / "android"
            tts_plugin = root / "node_modules" / "@capacitor-community" / "text-to-speech" / "android"
            for directory in (android, capacitor, app_plugin, tts_plugin):
                directory.mkdir(parents=True, exist_ok=True)

            (android / "build.gradle").write_text(
                "repositories {\n    mavenCentral()\n}\n", encoding="utf-8"
            )
            (capacitor / "build.gradle").write_text(
                "buildscript {\n    repositories {\n        mavenCentral()\n    }\n}\n",
                encoding="utf-8",
            )
            (app_plugin / "build.gradle").write_text(
                "buildscript {\n    repositories {\n        mavenCentral()\n    }\n}\n"
                "repositories {\n    mavenCentral()\n}\n",
                encoding="utf-8",
            )
            (tts_plugin / "build.gradle").write_text(
                "repositories {\n    mavenCentral()\n}\n", encoding="utf-8"
            )

            result = ensure_android_gradle_mirrors(android, capacitor)
            self.assertEqual(result["roots_scanned"], 4)
            self.assertEqual(result["declarations"], 5)
            self.assertEqual(result["inserted"], 5)
            self.assertEqual(result["modified_files"], 4)

            for directory in (android, capacitor, app_plugin, tts_plugin):
                for gradle_file in directory.rglob("*"):
                    if not gradle_file.is_file() or gradle_file.suffix not in {".gradle", ".kts"}:
                        continue
                    lines = gradle_file.read_text(encoding="utf-8").splitlines()
                    for index, line in enumerate(lines):
                        if "mavenCentral()" in line:
                            self.assertGreater(index, 0)
                            self.assertIn(MAVEN_CENTRAL_MIRROR, lines[index - 1])

            second = ensure_android_gradle_mirrors(android, capacitor)
            self.assertEqual(second["inserted"], 0)
            self.assertEqual(second["modified_files"], 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
