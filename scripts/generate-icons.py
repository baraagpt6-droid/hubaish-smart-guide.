#!/usr/bin/env python3
"""Generate all web, PWA and Capacitor icon assets from the supplied Hubaish logo."""
from pathlib import Path
from io import BytesIO
import base64

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "www/icons/hubaish-logo-source.webp"
OUTPUT = ROOT / "www/icons"

if not SOURCE.is_file():
    raise SystemExit(f"Missing supplied logo source: {SOURCE}")

logo = Image.open(SOURCE).convert("RGB")
if logo.width != logo.height:
    raise SystemExit("The Hubaish logo source must be square.")
if logo.width < 160:
    raise SystemExit("The Hubaish logo source must be at least 160px square.")

BACKGROUND = (5, 45, 36)
RESAMPLE = Image.Resampling.LANCZOS

def square_icon(size: int, padding: float = 0.0) -> Image.Image:
    canvas = Image.new("RGB", (size, size), BACKGROUND)
    inner = max(1, round(size * (1 - padding * 2)))
    mark = logo.resize((inner, inner), RESAMPLE)
    canvas.paste(mark, ((size - inner) // 2, (size - inner) // 2))
    return canvas

# Standard web icons and Apple touch icon.
for size, name in (
    (32, "favicon-32.png"),
    (180, "apple-touch-icon.png"),
    (192, "icon-192.png"),
    (512, "icon-512.png"),
):
    square_icon(size).save(OUTPUT / name, "PNG", optimize=True)

# Maskable variant preserves the tower and circular frame inside the safe zone.
square_icon(512, padding=0.08).save(
    OUTPUT / "icon-512-maskable.png", "PNG", optimize=True
)

# Keep a current SVG representation for older clients which cached the SVG URL.
source_data = base64.b64encode(SOURCE.read_bytes()).decode("ascii")
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<image href="data:image/webp;base64,{source_data}" width="512" height="512" preserveAspectRatio="xMidYMid meet"/>
</svg>'''
(OUTPUT / "icon.svg").write_text(svg, encoding="utf-8")

# Capacitor icon source files used by the existing Android icon preparation script.
assets = ROOT / "assets"
assets.mkdir(parents=True, exist_ok=True)
square_icon(1024).save(assets / "icon-only.png", "PNG", optimize=True)
Image.new("RGB", (1024, 1024), "#052d24").save(
    assets / "icon-background.png", "PNG", optimize=True
)
# Retain the original composition as the adaptive foreground.
square_icon(1024).save(assets / "icon-foreground.png", "PNG", optimize=True)

# Native launch screen artwork; this updates source assets only and does not build Android.
def create_splash(path: Path) -> None:
    size = 2732
    canvas = Image.new("RGB", (size, size), "#052d24")
    draw = ImageDraw.Draw(canvas)
    for inset in range(180, 1120, 150):
        draw.arc(
            (inset, inset, size - inset, size - inset),
            195,
            345,
            fill="#0b4935",
            width=5,
        )
    mark = logo.resize((1180, 1180), RESAMPLE)
    canvas.paste(mark, ((size - mark.width) // 2, (size - mark.height) // 2 - 35))
    canvas.save(path, "PNG", optimize=True)

create_splash(assets / "splash.png")
create_splash(assets / "splash-dark.png")

print("Generated favicon, PWA icons, maskable icon, Capacitor icon assets and splash images.")
