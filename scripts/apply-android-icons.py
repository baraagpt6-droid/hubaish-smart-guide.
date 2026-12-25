#!/usr/bin/env python3
"""Apply the new Hubaish navy-and-gold seal to every Android launcher density and adaptive resource."""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
FOREGROUND_PATH = ROOT / "assets" / "hubaish-launcher-foreground.png"
BACKGROUND_PATH = ROOT / "assets" / "hubaish-launcher-background.png"
RES = ROOT / "android" / "app" / "src" / "main" / "res"
SAFE_RATIO = 0.68
CANVAS_SIZE = 432
SIZES = {
    "ldpi": 36,
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}
# Adaptive icons use a 108dp canvas, not the legacy 48dp launcher icon size.
ADAPTIVE_SIZES = {
    "ldpi": 81,
    "mdpi": 108,
    "hdpi": 162,
    "xhdpi": 216,
    "xxhdpi": 324,
    "xxxhdpi": 432,
}
RESAMPLE = Image.Resampling.LANCZOS


def require_source(path: Path) -> Image.Image:
    if not path.is_file():
        raise SystemExit(f"Missing generated launcher layer: {path}")
    image = Image.open(path).convert("RGBA")
    if image.size != (1024, 1024):
        raise SystemExit(f"Expected a 1024x1024 launcher layer, received {image.size}: {path}")
    return image


def alpha_radius(image: Image.Image) -> float:
    alpha = image.getchannel("A")
    width, height = alpha.size
    center_x = (width - 1) / 2
    center_y = (height - 1) / 2
    maximum_squared = 0.0
    for index, value in enumerate(alpha.getdata()):
        if value <= 8:
            continue
        x = index % width
        y = index // width
        squared = (x - center_x) ** 2 + (y - center_y) ** 2
        if squared > maximum_squared:
            maximum_squared = squared
    return math.sqrt(maximum_squared)


def write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def main() -> None:
    foreground = require_source(FOREGROUND_PATH)
    background = require_source(BACKGROUND_PATH)
    if foreground.getchannel("A").getbbox() is None:
        raise SystemExit("Adaptive foreground has no visible artwork.")

    source_radius = alpha_radius(foreground)
    if source_radius > 1024 * (SAFE_RATIO / 2):
        raise SystemExit(
            f"Adaptive artwork is outside the {SAFE_RATIO:.0%} safe zone: "
            f"radius={source_radius / 1024:.3f}."
        )

    # Android adaptive icons use a 108dp canvas. Keep the complete mark in the 68% safe circle.
    adaptive_foreground = foreground.resize((CANVAS_SIZE, CANVAS_SIZE), RESAMPLE)
    adaptive_background = background.resize((CANVAS_SIZE, CANVAS_SIZE), RESAMPLE)
    adaptive_composed = adaptive_background.copy()
    adaptive_composed.alpha_composite(adaptive_foreground)

    # Android adaptive icons use a 108dp canvas. Provide exact-density 108dp bitmap layers
    # so the system never enlarges a 432px bitmap on a lower-density Pixel screen.
    drawable_fallback = RES / "drawable"
    drawable_fallback.mkdir(parents=True, exist_ok=True)

    for density, pixels in SIZES.items():
        folder = RES / f"mipmap-{density}"
        folder.mkdir(parents=True, exist_ok=True)
        fg = adaptive_foreground.resize((pixels, pixels), RESAMPLE)
        bg = adaptive_background.resize((pixels, pixels), RESAMPLE)
        composed = bg.copy()
        composed.alpha_composite(fg)
        fg.save(folder / "ic_launcher_foreground.png", "PNG", optimize=True)
        bg.save(folder / "ic_launcher_background.png", "PNG", optimize=True)
        composed.save(folder / "ic_launcher.png", "PNG", optimize=True)
        composed.save(folder / "ic_launcher_round.png", "PNG", optimize=True)

        adaptive_pixels = ADAPTIVE_SIZES[density]
        adaptive_fg = adaptive_foreground.resize((adaptive_pixels, adaptive_pixels), RESAMPLE)
        adaptive_bg = adaptive_background.resize((adaptive_pixels, adaptive_pixels), RESAMPLE)
        adaptive_fg.save(folder / "hubaish_launcher_foreground_layer.png", "PNG", optimize=True)
        adaptive_bg.save(folder / "hubaish_launcher_background_layer.png", "PNG", optimize=True)

    adaptive = RES / "mipmap-anydpi-v26"
    adaptive.mkdir(parents=True, exist_ok=True)
    write_text(
        adaptive / "ic_launcher_foreground.xml",
        '''<?xml version="1.0" encoding="utf-8"?>
<bitmap xmlns:android="http://schemas.android.com/apk/res/android"
    android:src="@mipmap/hubaish_launcher_foreground_layer"
    android:gravity="center" />
''',
    )
    write_text(
        adaptive / "ic_launcher_background.xml",
        '''<?xml version="1.0" encoding="utf-8"?>
<bitmap xmlns:android="http://schemas.android.com/apk/res/android"
    android:src="@mipmap/hubaish_launcher_background_layer"
    android:gravity="fill" />
''',
    )
    adaptive_xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
'''
    write_text(adaptive / "ic_launcher.xml", adaptive_xml)
    write_text(adaptive / "ic_launcher_round.xml", adaptive_xml)

    # Keep the legacy drawable fallback and adaptive background on the navy brand color.
    write_text(
        drawable_fallback / "ic_launcher_background.xml",
        '''<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient
        android:type="linear"
        android:angle="315"
        android:startColor="#102746"
        android:centerColor="#0A192F"
        android:endColor="#081426" />
</shape>
''',
    )
    write_text(
        RES / "drawable-v24" / "ic_launcher_foreground.xml",
        '''<?xml version="1.0" encoding="utf-8"?>
<bitmap xmlns:android="http://schemas.android.com/apk/res/android"
    android:src="@mipmap/hubaish_launcher_foreground_layer"
    android:gravity="center" />
''',
    )
    write_text(
        RES / "values" / "ic_launcher_background.xml",
        '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0A192F</color>
</resources>
''',
    )
    write_text(
        RES / "values" / "hubaish_icon_colors.xml",
        '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="hubaish_launcher_bg">#0A192F</color>
    <color name="hubaish_launcher_gold">#D4AF37</color>
</resources>
''',
    )

    # Validate legacy 48dp assets and 108dp adaptive layers at every Android density.
    for density, pixels in SIZES.items():
        folder = RES / f"mipmap-{density}"
        for name in ("ic_launcher.png", "ic_launcher_round.png",
                     "ic_launcher_foreground.png", "ic_launcher_background.png"):
            image = Image.open(folder / name)
            if image.size != (pixels, pixels):
                raise SystemExit(f"Incorrect {density}/{name} dimensions: {image.size}")
        adaptive_pixels = ADAPTIVE_SIZES[density]
        for name in ("hubaish_launcher_foreground_layer.png", "hubaish_launcher_background_layer.png"):
            image = Image.open(folder / name)
            if image.size != (adaptive_pixels, adaptive_pixels):
                raise SystemExit(f"Incorrect {density}/{name} adaptive dimensions: {image.size}")
    actual_ratio = source_radius * 2 / 1024
    print(
        "PASS: Hubaish navy Android icon layers generated for ldpi–xxxhdpi; "
        f"adaptiveSafeRatio={SAFE_RATIO:.2f}; adaptiveCanvas=108dp; foregroundArtworkDiameter={actual_ratio:.3f}; "
        "background=#0A192F; gold=#D4AF37."
    )


if __name__ == "__main__":
    main()
