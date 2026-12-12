#!/usr/bin/env python3
"""Normalize the eight bilingual Google Play phone screenshots to RGB PNG."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "fastlane" / "metadata" / "android"
EXPECTED = (
    "01-home.png",
    "02-heritage.png",
    "03-digital-library.png",
    "04-market.png",
    "05-assistant.png",
    "06-services-facilities.png",
    "07-facility-duty.png",
    "08-gold-partner.png",
)
TARGET_SIZE = (1080, 1920)

for locale in ("ar", "en-US"):
    directory = BASE / locale / "images" / "phoneScreenshots"
    for name in EXPECTED:
        path = directory / name
        if not path.is_file():
            raise SystemExit(f"Screenshot is missing: {path}")
        with Image.open(path) as source:
            if source.size != TARGET_SIZE:
                raise SystemExit(
                    f"Unexpected screenshot dimensions for {locale}/{name}: {source.size}"
                )
            normalized = source.convert("RGB")
        normalized.save(path, format="PNG", optimize=True)
        with Image.open(path) as check:
            if check.size != TARGET_SIZE or check.mode != "RGB":
                raise SystemExit(f"Screenshot normalization failed: {path}")
        print(f"{locale}/{name}: {TARGET_SIZE[0]}x{TARGET_SIZE[1]} RGB")

print("Normalized 16 bilingual Google Play phone screenshots to 24-bit RGB PNG.")
