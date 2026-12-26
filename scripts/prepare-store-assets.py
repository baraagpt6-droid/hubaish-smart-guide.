from pathlib import Path
import hashlib
import math
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
import arabic_reshaper
from bidi.algorithm import get_display

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "play-store" / "assets"
SOURCE_ICON = ASSETS / "original-backup-2026-12-22" / "ar" / "icon-512.png"
EXPECTED_SHA = "c3e3ca33b7d6d4bc9dd4109abef6389616bdb42b2cd929f34d70501c8b54dbeb"
assert hashlib.sha256(SOURCE_ICON.read_bytes()).hexdigest() == EXPECTED_SHA, "The original Play icon changed; refusing to build from an unknown source."

# Crop only the existing emerald artwork around the original mark. No emblem,
# lettering, bird, dagger, plant, or brand color is redrawn or recolored.
source = Image.open(SOURCE_ICON).convert("RGB")
crop = source.crop((84, 95, 408, 419)).resize((512, 512), Image.Resampling.LANCZOS)
crop = crop.filter(ImageFilter.UnsharpMask(radius=1.15, percent=125, threshold=2))

# Add a restrained champagne edge separation to the existing crimson strokes.
# The original red pixels remain on top and unchanged.
pixels = np.asarray(crop).astype(np.uint8)
red = (pixels[:, :, 0].astype(np.int16) > pixels[:, :, 1].astype(np.int16) * 1.28) & \
      (pixels[:, :, 0].astype(np.int16) > pixels[:, :, 2].astype(np.int16) * 1.3) & \
      (pixels[:, :, 0] > 75)
mask = Image.fromarray((red.astype(np.uint8) * 255))
expanded = mask.filter(ImageFilter.MaxFilter(5))
ring = Image.fromarray(np.maximum(np.asarray(expanded).astype(np.int16) -
                                  np.asarray(mask).astype(np.int16), 0).astype(np.uint8))
ring = ring.filter(ImageFilter.GaussianBlur(1.0))
gold_layer = Image.new("RGBA", (512, 512), (199, 168, 106, 0))
gold_layer.putalpha(ring.point(lambda value: int(value * 0.34)))
icon = crop.convert("RGBA")
icon = Image.alpha_composite(icon, gold_layer)
# Re-composite the crisp original mark over its edge glow.
icon = Image.alpha_composite(icon, Image.new("RGBA", icon.size, (0, 0, 0, 0)))
icon = icon.convert("RGB")
icon = ImageEnhance.Contrast(icon).enhance(1.035)
icon = icon.filter(ImageFilter.UnsharpMask(radius=0.65, percent=70, threshold=3))
icon_path = ASSETS / "ar" / "icon-512.png"
icon.save(icon_path, format="PNG", optimize=True)
(ASSETS / "en-US" / "icon-512.png").write_bytes(icon_path.read_bytes())

FONT_DIR = Path(r"C:\Windows\Fonts")
AR_TITLE = ImageFont.truetype(str(FONT_DIR / "NotoKufiArabic-Bold.ttf"), 50)
AR_TAG = ImageFont.truetype(str(FONT_DIR / "NotoSansArabic-Bold.ttf"), 27)
AR_SUB = ImageFont.truetype(str(FONT_DIR / "NotoSansArabic-Regular.ttf"), 23)
AR_META = ImageFont.truetype(str(FONT_DIR / "NotoSansArabic-Regular.ttf"), 17)
EN_TITLE = ImageFont.truetype(str(FONT_DIR / "NotoSans-Bold.ttf"), 48)
EN_TAG = ImageFont.truetype(str(FONT_DIR / "NotoSans-Bold.ttf"), 25)
EN_SUB = ImageFont.truetype(str(FONT_DIR / "NotoSans-Regular.ttf"), 22)
EN_META = ImageFont.truetype(str(FONT_DIR / "NotoSans-Regular.ttf"), 17)

def shape_ar(value):
    return get_display(arabic_reshaper.reshape(value), base_dir="R")

def create_feature(language):
    width, height = 1024, 500
    # Deep emerald gradient, with the same brand hue family as the source logo.
    yy, xx = np.mgrid[0:height, 0:width]
    t = xx / (width - 1)
    base_a = np.array([5, 49, 34], dtype=np.float32)
    base_b = np.array([12, 76, 51], dtype=np.float32)
    arr = base_a[None, None, :] * (1 - t[:, :, None]) + base_b[None, None, :] * t[:, :, None]
    cx, cy = 230, 235
    glow = np.exp(-(((xx - cx) / 500) ** 2 + ((yy - cy) / 430) ** 2) * 2.1)[:, :, None]
    arr = np.clip(arr + glow * np.array([5, 9, 6], dtype=np.float32), 0, 255).astype(np.uint8)
    canvas = Image.fromarray(arr).convert("RGBA")

    # Fine, low-opacity heritage geometry. It stays behind all text/artwork.
    pattern = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pattern)
    for radius in (245, 285, 325, 365):
        pd.ellipse((cx - radius, cy - radius, cx + radius, cy + radius),
                   outline=(199, 168, 106, 24), width=2)
    for x in range(930, 1040, 26):
        pd.line((x, 18, x - 120, 138), fill=(199, 168, 106, 17), width=1)
    pd.line((28, 22, 996, 22), fill=(199, 168, 106, 115), width=2)
    pd.line((28, 478, 996, 478), fill=(199, 168, 106, 90), width=1)
    canvas = Image.alpha_composite(canvas, pattern)

    # Prominent, square-edged logo panel: same approved mark; no pre-rounded
    # mask is applied to the app icon file itself.
    tile_size = 370
    tile_x, tile_y = 54, 65
    shadow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((tile_x + 8, tile_y + 10, tile_x + tile_size + 8, tile_y + tile_size + 10),
                         radius=20, fill=(0, 0, 0, 100))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    canvas = Image.alpha_composite(canvas, shadow)
    tile = icon.resize((tile_size, tile_size), Image.Resampling.LANCZOS).convert("RGBA")
    canvas.alpha_composite(tile, (tile_x, tile_y))
    border = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    bd = ImageDraw.Draw(border)
    bd.rounded_rectangle((tile_x, tile_y, tile_x + tile_size - 1, tile_y + tile_size - 1),
                         radius=16, outline=(199, 168, 106, 220), width=2)
    canvas = Image.alpha_composite(canvas, border)
    draw = ImageDraw.Draw(canvas)

    if language == "ar":
        title = shape_ar("دليل حبيش الذكي")
        tag = shape_ar("خدمات • تجار • أخبار • ذاكرة محلية")
        sub = shape_ar("كل ما يهم حبيش في دليل واحد")
        meta = shape_ar("مديرية حبيش | محافظة إب | اليمن")
        title_font, tag_font, sub_font, meta_font = AR_TITLE, AR_TAG, AR_SUB, AR_META
    else:
        title = "Hubaish Smart Guide"
        tag = "Services • Merchants • News • Local Memory"
        sub = "Everything Hubaish, in one local guide"
        meta = "Hubaish District • Ibb Governorate • Yemen"
        title_font, tag_font, sub_font, meta_font = EN_TITLE, EN_TAG, EN_SUB, EN_META

    right = 976
    draw.text((right, 122), title, font=title_font, fill=(250, 246, 232, 255), anchor="rt")
    draw.rounded_rectangle((486, 196, right, 200), radius=2, fill=(199, 168, 106, 225))
    if language == "ar":
        x = right
        for index, word in enumerate(["خدمات", "تجار", "أخبار", "ذاكرة محلية"]):
            shaped = shape_ar(word)
            draw.text((x, 232), shaped, font=tag_font, fill=(224, 197, 130, 255), anchor="rt")
            word_width = draw.textlength(shaped, font=tag_font)
            left = x - word_width
            if index < 3:
                dot_x = left - 13
                draw.ellipse((dot_x - 3, 246, dot_x + 3, 252), fill=(220, 184, 105, 255))
                x = dot_x - 16
        assert x >= 486, "Arabic tagline exceeds the safe text area."
    else:
        draw.text((right, 232), tag, font=tag_font, fill=(224, 197, 130, 255), anchor="rt")
    draw.text((right, 302), sub, font=sub_font, fill=(239, 244, 237, 250), anchor="rt")
    draw.text((right, 398), meta, font=meta_font, fill=(206, 216, 205, 225), anchor="rt")

    out = ASSETS / ("ar" if language == "ar" else "en-US") / "feature-graphic-1024x500.png"
    canvas.convert("RGB").save(out, format="PNG", optimize=True)
    assert Image.open(out).size == (1024, 500)
    return out

ar_feature = create_feature("ar")
en_feature = create_feature("en")
assert Image.open(icon_path).size == (512, 512)
for path in [icon_path, ASSETS / "en-US" / "icon-512.png", ar_feature, en_feature]:
    print(f"{path.relative_to(ROOT).as_posix()} | {path.stat().st_size} bytes | {hashlib.sha256(path.read_bytes()).hexdigest()}")
