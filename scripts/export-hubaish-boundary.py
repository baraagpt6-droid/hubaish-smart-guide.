#!/usr/bin/env python3
"""Export Hubaish (YE1108) and its directly adjacent OCHA Admin-2 polygons."""
from __future__ import annotations
import argparse, json, sys, tempfile, urllib.request, zipfile
from datetime import datetime, timezone
from pathlib import Path

SOURCE_URL = (
    "https://data.humdata.org/dataset/6b2656e2-b915-4671-bfed-468d5edcd80a/"
    "resource/5111a5a4-9f4d-4af1-af57-9ef779af287e/download/"
    "yem_admin_boundaries.geojson.zip"
)
DATASET_URL = "https://data.humdata.org/dataset/cod-ab-yem"
RESOURCE_ID = "5111a5a4-9f4d-4af1-af57-9ef779af287e"
TARGET_PCODE = "YE1108"
LICENSE = "CC BY-IGO"
FALLBACK_PATH = Path(__file__).resolve().parent / "data" / "hubaish-boundaries.geojson"

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    try:
        from shapely.geometry import shape
    except ImportError as exc:
        raise SystemExit("Shapely is required to determine true polygon adjacency.") from exc

    def admin2_source_code(properties: dict) -> str:
        """Read the Yemen source ID while retaining compatibility with legacy OCHA files."""
        return str(properties.get("adm2_srcid") or properties.get("adm2_pcode") or "").upper()

    fallback_path = FALLBACK_PATH
    fallback_adjacent_codes = None
    request = urllib.request.Request(SOURCE_URL, headers={
        "User-Agent": "HubaishSmartGuide/1.0 (OCHA Admin2 boundary extraction)",
        "Accept": "application/zip,application/octet-stream",
    })
    try:
        with tempfile.TemporaryDirectory(prefix="hubaish-ocha-") as temporary:
            archive_path = Path(temporary) / "ocha-admin2.zip"
            with urllib.request.urlopen(request, timeout=90) as response:
                if response.status != 200:
                    raise RuntimeError(f"OCHA download returned HTTP {response.status}")
                payload = response.read(50 * 1024 * 1024 + 1)
            if len(payload) > 50 * 1024 * 1024:
                raise RuntimeError("OCHA GeoJSON archive exceeds the 50 MB safety limit.")
            archive_path.write_bytes(payload)
            with zipfile.ZipFile(archive_path) as archive:
                names = [item for item in archive.namelist()
                         if item.lower().endswith((".geojson", ".json")) and not item.endswith("/")]
                admin2_names = [item for item in names if Path(item).name.lower() == "yem_admin2.geojson"]
                if len(admin2_names) != 1:
                    raise RuntimeError(f"Expected exactly one yem_admin2.geojson layer; found {admin2_names}")
                with archive.open(admin2_names[0]) as source:
                    data = json.load(source)
        print("Loaded the current OCHA Yemen Admin-2 archive.", file=sys.stderr)
    except Exception as source_error:
        if not fallback_path.is_file():
            raise RuntimeError(
                "OCHA download failed and no checked-in official boundary fallback is available."
            ) from source_error

        try:
            fallback_data = json.loads(fallback_path.read_text(encoding="utf-8"))
        except (OSError, UnicodeError, json.JSONDecodeError) as fallback_error:
            raise RuntimeError(
                "OCHA download failed and the checked-in boundary fallback could not be read."
            ) from fallback_error

        metadata = fallback_data.get("metadata") if isinstance(fallback_data, dict) else None
        required_metadata = {
            "source": "OCHA Yemen / HDX COD-AB",
            "dataset_url": DATASET_URL,
            "resource_id": RESOURCE_ID,
            "target_pcode": TARGET_PCODE,
            "license": LICENSE,
            "crs": "EPSG:4326",
        }
        if not isinstance(metadata, dict) or any(
            metadata.get(key) != value for key, value in required_metadata.items()
        ):
            raise RuntimeError(
                "OCHA download failed and the checked-in boundary fallback lacks the required source metadata."
            ) from source_error
        if "Original OCHA geometries only" not in str(metadata.get("geometry_policy", "")):
            raise RuntimeError("Checked-in boundary fallback does not declare original OCHA geometries.") from source_error
        if "same OCHA Admin-2 dataset" not in str(metadata.get("adjacency_policy", "")):
            raise RuntimeError("Checked-in boundary fallback does not declare source-based adjacency.") from source_error

        fallback_adjacent_codes = {
            str(code).upper() for code in metadata.get("adjacent_pcodes", [])
            if isinstance(code, str) and code.strip()
        }
        if not fallback_adjacent_codes:
            raise RuntimeError("Checked-in boundary fallback has no verified adjacent Admin-2 codes.") from source_error

        data = fallback_data
        print(
            "OCHA source unavailable; using the checked-in OCHA GeoJSON after validating source metadata "
            f"and adjacency ({type(source_error).__name__}: {source_error}).",
            file=sys.stderr,
        )

    if data.get("type") != "FeatureCollection" or not isinstance(data.get("features"), list):
        raise RuntimeError("OCHA resource is not a GeoJSON FeatureCollection.")

    targets = [f for f in data["features"]
               if admin2_source_code(f.get("properties") or {}) == TARGET_PCODE]
    if len(targets) != 1:
        raise RuntimeError(f"Expected one Admin-2 feature with p-code {TARGET_PCODE}; found {len(targets)}.")
    target = targets[0]
    props = target.get("properties") or {}
    name = str(props.get("adm2_name", "")).lower()
    name_ar = str(props.get("adm2_name1", ""))
    if not any(token in name for token in ("hobeish", "hubeish", "hubaish")) and "حبيش" not in name_ar:
        raise RuntimeError("YE1108 name does not identify Hobeish/Hubaish/حبيش.")
    target_geometry = shape(target.get("geometry"))
    if target_geometry.geom_type not in {"Polygon", "MultiPolygon"} or target_geometry.is_empty or not target_geometry.is_valid:
        raise RuntimeError("Hobeish geometry is empty, invalid, or not Polygon/MultiPolygon.")
    min_x, min_y, max_x, max_y = target_geometry.bounds
    if not (41 <= min_x < max_x <= 55 and 12 <= min_y < max_y <= 20):
        raise RuntimeError(f"Hobeish extent is outside expected Yemen bounds: {target_geometry.bounds}")

    selected = [target]
    adjacent_codes = set()
    for feature in data["features"]:
        if feature is target:
            continue
        p = feature.get("properties") or {}
        pcode = admin2_source_code(p)
        geometry_payload = feature.get("geometry")
        if not pcode or not isinstance(geometry_payload, dict):
            continue
        candidate = shape(geometry_payload)
        if candidate.is_empty or not candidate.is_valid:
            continue
        shared = target_geometry.boundary.intersection(candidate.boundary)
        if shared.length > 1e-5:
            selected.append(feature)
            adjacent_codes.add(pcode)

    if fallback_adjacent_codes is not None and adjacent_codes != fallback_adjacent_codes:
        raise RuntimeError(
            "Checked-in OCHA fallback adjacency does not match the shared-boundary geometry check: "
            f"metadata={sorted(fallback_adjacent_codes)}, geometry={sorted(adjacent_codes)}"
        )

    selected.sort(key=lambda f: (
        admin2_source_code(f.get("properties") or {}) != TARGET_PCODE,
        admin2_source_code(f.get("properties") or {}),
    ))
    result = {
        "type": "FeatureCollection",
        "name": "Hubaish Admin-2 and directly adjacent districts",
        "metadata": {
            "source": "OCHA Yemen / HDX COD-AB",
            "dataset_url": DATASET_URL,
            "resource_url": SOURCE_URL,
            "resource_id": RESOURCE_ID,
            "admin_level": 2,
            "target_pcode": TARGET_PCODE,
            "target_name": props.get("adm2_name"),
            "target_name_ar": props.get("adm2_name1"),
            "reviewed_for_accuracy": "2026-09-30",
            "boundary_source_edit_date": "2023-10-09",
            "license": LICENSE,
            "attribution": "OCHA Yemen; OCHA Field Information Services Section (FISS); HDX",
            "crs": "EPSG:4326",
            "geometry_policy": "Original OCHA geometries only; no generated points, snapping, buffering, or manual boundary edits.",
            "adjacency_policy": "Direct neighbours selected by positive shared-boundary intersection within the same OCHA Admin-2 dataset.",
            "adjacent_pcodes": sorted(adjacent_codes),
            "exported_at": datetime.now(timezone.utc).isoformat(),
        },
        "features": selected,
    }
    output = args.output / "hubaish-boundaries.geojson"
    output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({
        "output": str(output), "featureCount": len(selected),
        "targetPcode": TARGET_PCODE, "targetName": props.get("adm2_name"),
        "targetNameAr": props.get("adm2_name1"), "adjacentPcodes": sorted(adjacent_codes),
        "bounds": target_geometry.bounds, "bytes": output.stat().st_size,
        "source": DATASET_URL, "license": LICENSE,
    }, ensure_ascii=True))
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print("OCHA boundary export failed closed: " + str(error), file=sys.stderr)
        raise
