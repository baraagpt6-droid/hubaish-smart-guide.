#!/usr/bin/env python3
"""Export Hubaish (YE1108) and its directly adjacent OCHA Admin-2 polygons."""
from __future__ import annotations
import argparse, json, sys, tempfile, urllib.request, zipfile
from datetime import datetime, timezone
from pathlib import Path

SOURCE_URL = (
    "https://data.humdata.org/dataset/6b2656e2-b915-4671-bfed-468d5edcd80a/"
    "resource/459e6961-fe89-47e4-ae26-2c3ef3a5c2cc/download/"
    "yem_admin_boundaries.geojson.zip"
)
DATASET_URL = "https://data.humdata.org/dataset/cod-ab-yem"
RESOURCE_ID = "459e6961-fe89-47e4-ae26-2c3ef3a5c2cc"
TARGET_PCODE = "YE1108"
LICENSE = "CC BY-IGO"

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    try:
        from shapely.geometry import shape
    except ImportError as exc:
        raise SystemExit("Shapely is required to determine true polygon adjacency.") from exc

    request = urllib.request.Request(SOURCE_URL, headers={
        "User-Agent": "HubaishSmartGuide/1.0 (OCHA Admin2 boundary extraction)",
        "Accept": "application/zip,application/octet-stream",
    })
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

    if data.get("type") != "FeatureCollection" or not isinstance(data.get("features"), list):
        raise RuntimeError("OCHA resource is not a GeoJSON FeatureCollection.")
    def admin2_source_code(properties: dict) -> str:
        """Read the Yemen source ID while retaining compatibility with legacy OCHA files."""
        return str(properties.get("adm2_srcid") or properties.get("adm2_pcode") or "").upper()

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
    }, ensure_ascii=False))
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print("OCHA boundary export failed closed: " + str(error), file=sys.stderr)
        raise
