#!/usr/bin/env python3
"""Generate Hubaish launcher, PWA, favicon and native splash artwork from Hudhud v15."""
from __future__ import annotations

import base64
import math
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
LOGO_PATH = ROOT / "www/assets/images/hudhud-v15-logo-transparent.png"
OUTPUT = ROOT / "www/icons"
ASSETS = ROOT / "assets"

BACKGROUND = "#062C1E"
BACKGROUND_DARK = "#041B14"
BACKGROUND_GLOW = "#0D573B"
GOLD = "#D4AF37"
GOLD_LIGHT = "#F0D98B"
RESAMPLE = Image.Resampling.LANCZOS
SAFE_RATIO = 0.68


def hex_rgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip("#")
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


def make_gradient(size: int) -> Image.Image:
    """Create the same deep-emerald radial gradient for all icon backgrounds."""
    base = hex_rgb(BACKGROUND_DARK)
    glow = hex_rgb(BACKGROUND_GLOW)
    pixels = bytearray(size * size * 3)
    center_x = size * 0.5
    center_y = size * 0.44
    radius = size * 0.78
    position = 0
    for y in range(size):
        for x in range(size):
            distance = math.sqrt((x - center_x) ** 2 + (y - center_y) ** 2) / radius
            amount = max(0.0, 1.0 - min(1.0, distance)) ** 1.65
            amount = 0.12 + amount * 0.88
            for channel in range(3):
                pixels[position] = round(base[channel] + (glow[channel] - base[channel]) * amount)
                position += 1
    return Image.frombytes("RGB", (size, size), bytes(pixels))


def load_logo() -> Image.Image:
    if not LOGO_PATH.is_file():
        raise SystemExit(f"Missing current internal brand logo: {LOGO_PATH}")
    logo = Image.open(LOGO_PATH).convert("RGBA")
    alpha = logo.getchannel("A")
    bbox = alpha.point(lambda value: 255 if value > 8 else 0).getbbox()
    if not bbox:
        raise SystemExit("Hudhud v15 logo is fully transparent.")
    return logo.crop(bbox)


def max_opaque_radius(logo: Image.Image) -> float:
    """Measure the real alpha silhouette, rather than the transparent image corners."""
    alpha = logo.getchannel("A")
    width, height = logo.size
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


def create_foreground(size: int = 1024) -> Image.Image:
    """Create a transparent adaptive foreground with all visible art inside the 68% safe area."""
    logo = load_logo()
    safe_radius = size * (SAFE_RATIO / 2)
    logo_radius = size * 0.305
    source_radius = max_opaque_radius(logo)
    scale = logo_radius / source_radius
    target = (max(1, round(logo.width * scale)), max(1, round(logo.height * scale)))
    logo = logo.resize(target, RESAMPLE)

    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    halo = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    halo_draw = ImageDraw.Draw(halo)
    center = size / 2
    outer_radius = size * 0.337
    halo_draw.ellipse(
        (center - outer_radius, center - outer_radius, center + outer_radius, center + outer_radius),
        fill=(212, 175, 55, 9),
    )
    layer.alpha_composite(halo.filter(ImageFilter.GaussianBlur(max(2, size // 45))))

    draw = ImageDraw.Draw(layer)
    outer_box = (
        round(center - outer_radius),
        round(center - outer_radius),
        round(center + outer_radius),
        round(center + outer_radius),
    )
    draw.ellipse(outer_box, outline=(*hex_rgb(GOLD_LIGHT), 205), width=max(2, size // 190))
    inner_radius = size * 0.318
    inner_box = (
        round(center - inner_radius),
        round(center - inner_radius),
        round(center + inner_radius),
        round(center + inner_radius),
    )
    draw.ellipse(inner_box, outline=(*hex_rgb(GOLD), 78), width=max(1, size // 420))

    # Four quiet points give the seal a crafted finish without competing with the mark.
    dot_radius = max(2, size // 170)
    dot_distance = size * 0.327
    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        x = round(center + dx * dot_distance)
        y = round(center + dy * dot_distance)
        draw.ellipse((x - dot_radius, y - dot_radius, x + dot_radius, y + dot_radius),
                     fill=(*hex_rgb(GOLD_LIGHT), 230))

    position = ((size - logo.width) // 2, (size - logo.height) // 2)
    layer.alpha_composite(logo, position)

    # Ensure the entire mark and seal remain inside the adaptive icon safe zone.
    if outer_radius * 2 > size * SAFE_RATIO or logo_radius > safe_radius:
        raise SystemExit("Adaptive icon foreground exceeds its 68% safe zone.")
    return layer


def compose_icon(size: int, foreground: Image.Image | None = None) -> Image.Image:
    background = make_gradient(size).convert("RGBA")
    mark = foreground if foreground is not None else create_foreground(size)
    if mark.size != (size, size):
        mark = mark.resize((size, size), RESAMPLE)
    background.alpha_composite(mark)
    return background.convert("RGB")


def create_splash(path: Path, logo: Image.Image) -> None:
    size = 2732
    base = make_gradient(1024).resize((size, size), RESAMPLE).convert("RGBA")
    decoration = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(decoration)
    center = size / 2
    for fraction, alpha, width in ((0.37, 44, 7), (0.34, 27, 4), (0.30, 18, 3)):
        radius = size * fraction
        draw.ellipse((center - radius, center - radius, center + radius, center + radius),
                     outline=(*hex_rgb(GOLD), alpha), width=width)
    base.alpha_composite(decoration)

    # The original Hudhud v15 art is retained; no AI redraw of Arabic lettering is used.
    source_radius = max_opaque_radius(logo)
    target_radius = size * 0.285
    scale = target_radius / source_radius
    mark_size = (max(1, round(logo.width * scale)), max(1, round(logo.height * scale)))
    mark = logo.resize(mark_size, RESAMPLE)
    base.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    base.convert("RGB").save(path, "PNG", optimize=True)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    ASSETS.mkdir(parents=True, exist_ok=True)
    logo = load_logo()
    foreground = create_foreground(1024)
    icon = compose_icon(1024, foreground)
    icon512 = icon.resize((512, 512), RESAMPLE)

    for size, filename in (
        (32, "favicon-32.png"),
        (180, "apple-touch-icon.png"),
        (192, "icon-192.png"),
        (512, "icon-512.png"),
    ):
        icon.resize((size, size), RESAMPLE).save(OUTPUT / filename, "PNG", optimize=True)

    # The maskable image uses the identical mark but keeps the full silhouette inside 68%.
    icon512.save(OUTPUT / "icon-512-maskable.png", "PNG", optimize=True)
    icon512.save(ASSETS / "android-launcher-icon-approved.png", "PNG", optimize=True)

    # Update the legacy source filename with the current square icon for consumers that cache it.
    icon512.save(OUTPUT / "hubaish-logo-source.webp", "WEBP", quality=94, method=6)

    svg_buffer = BytesIO()
    icon512.save(svg_buffer, "PNG", optimize=True)
    svg_data = base64.b64encode(svg_buffer.getvalue()).decode("ascii")
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<image href="data:image/png;base64,{svg_data}" width="512" height="512" preserveAspectRatio="xMidYMid meet"/>
</svg>'''
    (OUTPUT / "icon.svg").write_text(svg, encoding="utf-8")

    icon.save(ASSETS / "icon-only.png", "PNG", optimize=True)
    make_gradient(1024).save(ASSETS / "hubaish-launcher-background.png", "PNG", optimize=True)
    foreground.save(ASSETS / "hubaish-launcher-foreground.png", "PNG", optimize=True)
    create_splash(ASSETS / "splash.png", logo)
    create_splash(ASSETS / "splash-dark.png", logo)

    print("Generated Hudhud v15 favicon, PWA, maskable, Android source layers and native splash assets.")
    print(f"Brand palette: background={BACKGROUND}; gold={GOLD}; adaptiveSafeRatio={SAFE_RATIO:.2f}.")


if __name__ == "__main__":
    main()
