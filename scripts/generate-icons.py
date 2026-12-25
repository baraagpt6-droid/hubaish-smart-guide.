#!/usr/bin/env python3
"""Generate Hubaish launcher, PWA, favicon and native splash artwork from Hudhud v15."""
from __future__ import annotations

import base64
import math
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
LOGO_PATH = ROOT / "www/assets/images/ali-ahmad-qasim/hubaish-new-logo.webp"
OUTPUT = ROOT / "www/icons"
ASSETS = ROOT / "assets"

BACKGROUND = "#0A192F"
BACKGROUND_DARK = "#0A192F"
BACKGROUND_GLOW = "#102746"
SPLASH_BACKGROUND = "#063B2C"
GOLD = "#D4AF37"
GOLD_LIGHT = "#F0D98B"
RESAMPLE = Image.Resampling.LANCZOS
SAFE_RATIO = 0.68


def hex_rgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip("#")
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


def make_radial_gradient(size: int, base_color: str, glow_color: str,
                         center_y_ratio: float = 0.44, radius_ratio: float = 0.78) -> Image.Image:
    """Build a smooth radial field on a 256px canvas, then upscale with Lanczos."""
    sample = min(size, 256)
    base = hex_rgb(base_color)
    glow = hex_rgb(glow_color)
    pixels = bytearray(sample * sample * 3)
    center_x = sample * 0.5
    center_y = sample * center_y_ratio
    radius = sample * radius_ratio
    position = 0
    for y in range(sample):
        for x in range(sample):
            distance = math.sqrt((x-center_x)**2 + (y-center_y)**2) / radius
            amount = max(0.0, 1.0-min(1.0,distance)) ** 1.65
            amount = 0.12 + amount * 0.88
            for channel in range(3):
                pixels[position] = round(base[channel] + (glow[channel]-base[channel])*amount)
                position += 1
    image = Image.frombytes("RGB",(sample,sample),bytes(pixels))
    return image if sample == size else image.resize((size,size),RESAMPLE)


def make_gradient(size: int) -> Image.Image:
    """Create the branded navy radial background used by launcher and store icons."""
    return make_radial_gradient(size, BACKGROUND_DARK, BACKGROUND_GLOW)


def load_logo() -> Image.Image:
    if not LOGO_PATH.is_file():
        raise SystemExit(f"Missing current Hubaish brand logo: {LOGO_PATH}")
    source = Image.open(LOGO_PATH).convert("RGB")
    # The supplied logo is delivered on #0A192F. Key only the navy field so
    # the white HOBEISH lettering and all original vector artwork stay intact.
    keyed = Image.new("RGBA", source.size, (0, 0, 0, 0))
    source_pixels = source.load()
    target_pixels = keyed.load()
    key = (10, 25, 47)
    for y in range(source.height):
        for x in range(source.width):
            r, g, b = source_pixels[x, y]
            distance = math.sqrt((r-key[0])**2 + (g-key[1])**2 + (b-key[2])**2)
            alpha = max(0, min(255, round((distance - 22) * 255 / 34)))
            if alpha:
                target_pixels[x, y] = (r, g, b, alpha)
    bbox = keyed.getchannel("A").point(lambda value: 255 if value > 8 else 0).getbbox()
    if not bbox:
        raise SystemExit("The supplied Hubaish logo has no artwork outside its navy background.")
    return keyed.crop(bbox)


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
    center = size / 2
    outer_radius = size * 0.337
    inner_radius = size * 0.318
    draw = ImageDraw.Draw(layer)

    # A navy circular seal keeps the white HOBEISH lettering legible on all launchers.
    draw.ellipse(
        (round(center-inner_radius), round(center-inner_radius),
         round(center+inner_radius), round(center+inner_radius)),
        fill=(*hex_rgb(BACKGROUND), 255),
    )
    draw.ellipse(
        (round(center-outer_radius), round(center-outer_radius),
         round(center+outer_radius), round(center+outer_radius)),
        outline=(*hex_rgb(GOLD_LIGHT), 225), width=max(2, size // 190),
    )
    inner_line_radius = size * 0.309
    draw.ellipse(
        (round(center-inner_line_radius), round(center-inner_line_radius),
         round(center+inner_line_radius), round(center+inner_line_radius)),
        outline=(*hex_rgb(GOLD), 88), width=max(1, size // 420),
    )

    # Four restrained gold points reproduce the original splash seal.
    dot_radius = max(2, size // 170)
    dot_distance = size * 0.327
    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        x = round(center + dx * dot_distance)
        y = round(center + dy * dot_distance)
        draw.ellipse((x-dot_radius, y-dot_radius, x+dot_radius, y+dot_radius),
                     fill=(*hex_rgb(GOLD_LIGHT), 240))

    position = ((size-logo.width)//2, (size-logo.height)//2)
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


def compose_store_icon(size: int) -> Image.Image:
    """Use 10–12% outer margins for the square Play Store/PWA artwork."""
    background = make_gradient(size).convert("RGBA")
    mark = create_foreground(size)
    scale = 1.16
    expanded = mark.resize((round(size*scale), round(size*scale)), RESAMPLE)
    left = (expanded.width-size)//2
    top = (expanded.height-size)//2
    cropped = expanded.crop((left,top,left+size,top+size))
    background.alpha_composite(cropped)
    return background.convert("RGB")


def make_splash_gradient(size: int) -> Image.Image:
    return make_radial_gradient(size, SPLASH_BACKGROUND, "#0D573B",
                                center_y_ratio=0.46, radius_ratio=0.82)


def create_splash(path: Path, logo: Image.Image) -> None:
    size = 2732
    base = make_splash_gradient(1024).resize((size, size), RESAMPLE).convert("RGBA")
    seal = create_foreground(1024).resize((size, size), RESAMPLE)
    base.alpha_composite(seal)
    base.convert("RGB").save(path, "PNG", compress_level=6)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    ASSETS.mkdir(parents=True, exist_ok=True)
    logo = load_logo()
    foreground = create_foreground(1024)
    icon = compose_store_icon(1024)
    maskable_icon = compose_icon(1024, foreground)
    icon512 = icon.resize((512, 512), RESAMPLE)
    maskable512 = maskable_icon.resize((512, 512), RESAMPLE)

    for size, filename in (
        (32, "favicon-32.png"),
        (180, "apple-touch-icon.png"),
        (192, "icon-192.png"),
        (512, "icon-512.png"),
    ):
        icon.resize((size, size), RESAMPLE).save(OUTPUT / filename, "PNG", optimize=True)

    # The maskable image keeps the adaptive foreground inside its 68% safe circle.
    maskable512.save(OUTPUT / "icon-512-maskable.png", "PNG", optimize=True)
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

    print("Generated Hubaish navy seal favicon, PWA, maskable, Android source layers and emerald native splash assets.")
    print(f"Brand palette: background={BACKGROUND}; gold={GOLD}; adaptiveSafeRatio={SAFE_RATIO:.2f}.")


if __name__ == "__main__":
    main()
