#!/usr/bin/env python3
"""Regression tests for the checked-in OCHA Admin-2 fallback."""
from __future__ import annotations

import contextlib
import importlib.util
import io
import json
import shutil
import sys
import tempfile
import urllib.error
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
EXPORTER = ROOT / "scripts" / "export-hubaish-boundary.py"
CANONICAL = ROOT / "www" / "data" / "hubaish-boundaries.geojson"
EXPECTED_ADJACENT = ["YE1101", "YE1107", "YE1109", "YE1111", "YE1120"]


def load_exporter():
    spec = importlib.util.spec_from_file_location("hubaish_boundary_exporter", EXPORTER)
    if spec is None or spec.loader is None:
        raise RuntimeError("Could not load the official boundary exporter.")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def run_export(module, output: Path) -> int:
    with mock.patch.object(sys, "argv", [str(EXPORTER), "--output", str(output)]):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            return module.main()


def main() -> int:
    if not CANONICAL.is_file():
        raise AssertionError("The canonical OCHA fallback file is missing.")

    import shapely  # noqa: F401 - the exporter requires real polygon topology.

    module = load_exporter()
    original_urlopen = module.urllib.request.urlopen

    def unavailable(*_args, **_kwargs):
        raise urllib.error.URLError("simulated unavailable OCHA archive")

    with tempfile.TemporaryDirectory(prefix="hubaish-ocha-fallback-test-") as temp:
        output = Path(temp)
        shutil.copy2(CANONICAL, output / CANONICAL.name)

        with mock.patch.object(module.urllib.request, "urlopen", side_effect=unavailable):
            status = run_export(module, output)
        if status != 0:
            raise AssertionError(f"Valid checked-in fallback returned {status}.")

        generated = json.loads((output / CANONICAL.name).read_text(encoding="utf-8"))
        metadata = generated["metadata"]
        if metadata["target_pcode"] != "YE1108":
            raise AssertionError("Fallback did not preserve the Hubaish YE1108 source ID.")
        if metadata["adjacent_pcodes"] != EXPECTED_ADJACENT:
            raise AssertionError("Fallback neighbours differ from the official verified registry.")
        if len(generated["features"]) != 6:
            raise AssertionError("Fallback must contain Hubaish and five geometry-verified neighbours.")

    with tempfile.TemporaryDirectory(prefix="hubaish-ocha-no-fallback-test-") as temp:
        with mock.patch.object(module.urllib.request, "urlopen", side_effect=unavailable):
            try:
                run_export(module, Path(temp))
            except RuntimeError as exc:
                if "no checked-in official boundary fallback" not in str(exc):
                    raise
            else:
                raise AssertionError("Exporter must fail closed when both the source and fallback are missing.")

    with tempfile.TemporaryDirectory(prefix="hubaish-ocha-invalid-fallback-test-") as temp:
        output = Path(temp)
        invalid = json.loads(CANONICAL.read_text(encoding="utf-8"))
        invalid["metadata"]["resource_id"] = "unexpected-resource"
        (output / CANONICAL.name).write_text(json.dumps(invalid), encoding="utf-8")
        with mock.patch.object(module.urllib.request, "urlopen", side_effect=unavailable):
            try:
                run_export(module, output)
            except RuntimeError as exc:
                if "lacks the required source metadata" not in str(exc):
                    raise
            else:
                raise AssertionError("Exporter must reject a fallback with an untrusted source ID.")

    print("OCHA boundary fallback tests passed: valid offline source, exact neighbours, missing fallback and invalid provenance.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
