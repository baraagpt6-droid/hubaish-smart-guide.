#!/usr/bin/env python3
"""Prepare Google Play listing artwork from the shared Hubaish logo assets."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ICON_PATH = ROOT / "www/icons/icon-512.png"
OUT = ROOT / "fastlane/metadata/android"
FEATURE_PATH = ROOT / "play-store/feature-graphic.png"

if not ICON_PATH.is_file():
    raise SystemExit("PWA icon is missing. Run scripts/generate-icons.py first.")
if not FEATURE_PATH.is_file():
    raise SystemExit("Chromium-rendered feature graphic is missing.")

icon = Image.open(ICON_PATH).convert("RGBA")
if icon.size != (512, 512):
    raise SystemExit(f"Source app icon must be 512x512, got {icon.size}.")
if icon.getchannel("A").getextrema() != (255, 255):
    raise SystemExit("Play icon must be a fully opaque PNG.")

feature = Image.open(FEATURE_PATH).convert("RGB")
if feature.size != (1024, 500):
    raise SystemExit(f"Feature graphic must be 1024x500, got {feature.size}.")

for locale in ("ar", "en-US"):
    images = OUT / locale / "images"
    images.mkdir(parents=True, exist_ok=True)
    icon.save(images / "icon.png", format="PNG", optimize=True)
    feature.save(images / "featureGraphic.png", format="PNG", optimize=True)

print("Generated Play icon 512x512 and feature graphic 1024x500 from the current Hubaish assets.")
