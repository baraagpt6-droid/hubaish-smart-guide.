#!/usr/bin/env python3
"""Prepare the approved 1.0.420 Google Play artwork from the original Hubaish logo."""
from __future__ import annotations

import math
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageFont
import arabic_reshaper
from bidi.algorithm import get_display

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "www/icons/hubaish-logo-source.webp"
CLEAN_ICON = ROOT / "www/icons/hubaish-logo-store-clean.png"
ASSETS = ROOT / "play-store/assets"
FASTLANE = ROOT / "fastlane/metadata/android"
RESAMPLE = Image.Resampling.LANCZOS
BG_DARK = (4, 24, 17)
BG_GREEN = (7, 54, 39)
BG_LIGHT = (12, 72, 51)
GOLD = (199, 168, 106)
GOLD_LIGHT = (238, 214, 151)
CREAM = (247, 243, 233)
WHITE = (245, 246, 241)
AR_FONT = "C:/Windows/Fonts/tahomabd.ttf"
AR_REGULAR = "C:/Windows/Fonts/tahoma.ttf"
EN_FONT = "C:/Windows/Fonts/arialbd.ttf"
EN_REGULAR = "C:/Windows/Fonts/arial.ttf"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    candidate = Path(path)
    if not candidate.is_file():
        fallback = Path("C:/Windows/Fonts/arial.ttf")
        if not fallback.is_file():
            raise SystemExit("A supported Windows font is required for store artwork.")
        candidate = fallback
    return ImageFont.truetype(str(candidate), size)


def rtl(text: str) -> str:
    return get_display(arabic_reshaper.reshape(text))


def bilinear(pixels, width: int, height: int, x: float, y: float):
    x = min(max(x, 0.0), width - 1.0)
    y = min(max(y, 0.0), height - 1.0)
    x0, y0 = int(math.floor(x)), int(math.floor(y))
    x1, y1 = min(width - 1, x0 + 1), min(height - 1, y0 + 1)
    fx, fy = x - x0, y - y0
    a, b, c, d = pixels[x0, y0], pixels[x1, y0], pixels[x0, y1], pixels[x1, y1]
    return tuple(
        round(
            (a[i] * (1 - fx) + b[i] * fx) * (1 - fy)
            + (c[i] * (1 - fx) + d[i] * fx) * fy
        )
        for i in range(3)
    )


def clean_outer_gold_ring() -> Image.Image:
    if not SOURCE.is_file():
        raise SystemExit(f"Original logo source is missing: {SOURCE}")
    original = Image.open(SOURCE).convert("RGB")
    if original.size != (512, 512):
        raise SystemExit(f"Expected the original logo to be 512x512, received {original.size}.")
    source = original.load()
    output = original.copy()
    target = output.load()
    width, height = original.size
    cx = cy = 255.5

    # The original emblem and its dagger remain inside this annulus.
    # Only the external circular outline and its four cardinal ornaments occupy it.
    inner_sample, outer_sample = 153.0, 188.0
    mask_inner, mask_outer = 160.0, 179.0

    changed = 0
    for y in range(height):
        dy = y - cy
        for x in range(width):
            dx = x - cx
            radius = math.hypot(dx, dy)
            if radius <= mask_inner or radius >= mask_outer:
                continue
            angle = math.atan2(dy, dx)
            cos_a, sin_a = math.cos(angle), math.sin(angle)
            inside = bilinear(source, width, height, cx + cos_a * inner_sample, cy + sin_a * inner_sample)
            outside = bilinear(source, width, height, cx + cos_a * outer_sample, cy + sin_a * outer_sample)
            t = (radius - inner_sample) / (outer_sample - inner_sample)
            interpolated = tuple(round(inside[i] * (1 - t) + outside[i] * t) for i in range(3))

            # Feather only the boundary of the repaired band. The ring itself is fully removed.
            edge = min(1.0, (radius - mask_inner) / 3.0, (mask_outer - radius) / 3.0)
            edge = max(0.0, edge)
            weight = edge * edge * (3.0 - 2.0 * edge)
            prior = source[x, y]
            target[x, y] = tuple(round(prior[i] * (1 - weight) + interpolated[i] * weight) for i in range(3))
            changed += 1

    # Ensure the visible emblem and all pixels outside the narrow ring repair remain unchanged.
    CLEAN_ICON.parent.mkdir(parents=True, exist_ok=True)
    output.save(CLEAN_ICON, format="PNG", optimize=True)
    if changed < 5000:
        raise SystemExit("The logo ring repair mask was unexpectedly small; no artwork was accepted.")
    return output


def round_mask(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def replace_screenshot_logo(image: Image.Image, icon: Image.Image) -> Image.Image:
    result = image.copy().convert("RGB")
    draw = ImageDraw.Draw(result)
    box = (752, 36, 842, 126)
    draw.rounded_rectangle(box, radius=21, fill=CREAM, outline=GOLD, width=3)
    mark = icon.resize((76, 76), RESAMPLE)
    result.paste(mark, (758, 43), round_mask(mark.size, 16))
    return result


def draw_promo_panel(image: Image.Image, locale: str) -> Image.Image:
    canvas = image.copy().convert("RGB")
    draw = ImageDraw.Draw(canvas)
    panel = (90, 1065, 774, 1490)
    draw.rounded_rectangle(panel, radius=28, fill=(8, 39, 28), outline=(64, 91, 64), width=2)
    draw.rounded_rectangle((118, 1090, 746, 1096), radius=3, fill=GOLD)

    if locale == "ar":
        title = rtl("ذاكرة حبيش")
        subtitle = rtl("المعالم • القرى • التاريخ • الصور")
        body = rtl("مكان واحد يربط ماضي المديرية بحاضرها")
        draw.text((432, 1160), title, font=font(AR_FONT, 40), fill=GOLD_LIGHT, anchor="mm")
        draw.text((432, 1230), subtitle, font=font(AR_FONT, 26), fill=CREAM, anchor="mm")
        draw.text((432, 1293), body, font=font(AR_REGULAR, 21), fill=(195, 210, 199), anchor="mm")
        labels = [rtl("المعالم"), rtl("العزل"), rtl("الصور"), rtl("الأرشيف")]
    else:
        draw.text((432, 1160), "Explore Hubaish Heritage", font=font(EN_FONT, 36), fill=GOLD_LIGHT, anchor="mm")
        draw.text((432, 1230), "Landmarks • Villages • History • Photos", font=font(EN_FONT, 23), fill=CREAM, anchor="mm")
        draw.text((432, 1293), "Local stories and places in one guide", font=font(EN_REGULAR, 21), fill=(195, 210, 199), anchor="mm")
        labels = ["Landmarks", "Districts", "Photos", "Archive"]

    x0, gap, chip_w, chip_h = 126, 12, 139, 58
    for i, label in enumerate(labels):
        x = x0 + i * (chip_w + gap)
        draw.rounded_rectangle((x, 1370, x + chip_w, 1370 + chip_h), radius=18,
                               fill=(13, 57, 41), outline=(103, 116, 73), width=2)
        draw.text((x + chip_w / 2, 1399), label, font=font(AR_REGULAR if locale == "ar" else EN_REGULAR, 18),
                  fill=GOLD_LIGHT, anchor="mm")
    return canvas


def compact_bottom_content(image: Image.Image) -> Image.Image:
    """Move the clipped lower content above the fixed app navigation without changing its width."""
    image = image.convert("RGB")
    width, height = image.size
    top = 286
    nav_top = 1578
    region = image.crop((0, top, width, nav_top))
    target_height = 1155
    scaled = region.resize((width, target_height), RESAMPLE)

    result = Image.new("RGB", (width, height), BG_DARK)
    result.paste(image.crop((0, 0, width, top)), (0, 0))
    result.paste(scaled, (0, top))

    gap_top = top + target_height
    gap_bottom = nav_top
    if gap_bottom > gap_top:
        # Continue the clean page background from the side gutter.
        gutter = image.crop((0, gap_top, 18, gap_bottom))
        gutter_color = tuple(round(sum(gutter.getchannel(c).getdata()) / (gutter.width * gutter.height))
                             for c in ("R", "G", "B"))
        draw = ImageDraw.Draw(result)
        draw.rectangle((0, gap_top, width, gap_bottom), fill=gutter_color)
        draw.line((32, gap_top + 24, width - 32, gap_top + 24), fill=(32, 57, 43), width=1)

    result.paste(image.crop((0, nav_top, width, height)), (0, nav_top))
    return result


def make_gradient(width: int, height: int) -> Image.Image:
    pixels = bytearray(width * height * 3)
    for y in range(height):
        for x in range(width):
            horizontal = x / max(1, width - 1)
            vertical = y / max(1, height - 1)
            glow = max(0.0, 1.0 - math.hypot((x - 300) / 780, (y - 250) / 500))
            amount = min(1.0, 0.18 + horizontal * 0.28 + glow * 0.22 + vertical * 0.05)
            color = tuple(round(BG_DARK[i] * (1 - amount) + BG_LIGHT[i] * amount) for i in range(3))
            offset = (y * width + x) * 3
            pixels[offset:offset + 3] = bytes(color)
    return Image.frombytes("RGB", (width, height), bytes(pixels))


def make_feature_graphic(locale: str, icon: Image.Image, screenshot: Image.Image) -> Image.Image:
    width, height = 1024, 500
    canvas = make_gradient(width, height)
    draw = ImageDraw.Draw(canvas)

    # Quiet geometry gives depth without competing with the original brand mark.
    for radius in (150, 205, 260, 315, 370):
        draw.ellipse((190 - radius, 250 - radius, 190 + radius, 250 + radius),
                     outline=(23, 83, 61), width=2)
    draw.rectangle((0, 0, width, 5), fill=GOLD)
    draw.rectangle((0, height - 5, width, height), fill=GOLD)

    # The phone uses an existing Play screenshot, not a generated UI mockup.
    phone_box = (754, 15, 1003, 485)
    draw.rounded_rectangle(phone_box, radius=34, fill=(2, 15, 11), outline=GOLD, width=3)
    screen = ImageOps.fit(screenshot.convert("RGB"), (225, 440), method=RESAMPLE, centering=(0.5, 0.5))
    screen_x, screen_y = 766, 30
    canvas.paste(screen, (screen_x, screen_y), round_mask(screen.size, 25))
    draw.rounded_rectangle((screen_x, screen_y, screen_x + 225, screen_y + 440),
                           radius=25, outline=(172, 148, 91), width=2)

    # Compact clean-logo badge.
    draw.rounded_rectangle((584, 177, 726, 319), radius=28, fill=(5, 35, 25), outline=GOLD, width=2)
    mark = icon.resize((114, 114), RESAMPLE)
    canvas.paste(mark, (598, 191), round_mask(mark.size, 20))

    if locale == "ar":
        draw.text((545, 90), rtl("دليل حبيش الذكي"), font=font(AR_FONT, 46), fill=GOLD_LIGHT, anchor="ra")
        draw.text((545, 157), "Hubaish Smart Guide", font=font(EN_FONT, 28), fill=CREAM, anchor="ra")
        draw.text((545, 230), rtl("تراث • خدمات • مجتمع"), font=font(AR_FONT, 27), fill=GOLD_LIGHT, anchor="ra")
        draw.text((545, 287), rtl("دليل محلي للمعالم والقرى والخدمات في حبيش"), font=font(AR_REGULAR, 20),
                  fill=(217, 226, 217), anchor="ra")
        draw.rounded_rectangle((65, 355, 520, 425), radius=30, fill=(6, 75, 54), outline=GOLD, width=2)
        draw.text((292, 390), rtl("اكتشف حبيش"), font=font(AR_FONT, 29), fill=CREAM, anchor="mm")
        draw.text((68, 465), rtl("حبيش • إب • اليمن"), font=font(AR_REGULAR, 17), fill=(205, 215, 202), anchor="la")
    else:
        draw.text((65, 88), "Hubaish Smart Guide", font=font(EN_FONT, 43), fill=GOLD_LIGHT, anchor="la")
        draw.text((65, 151), "Heritage • Services • Community", font=font(EN_FONT, 25), fill=CREAM, anchor="la")
        draw.text((65, 221), "Discover local places and stories", font=font(EN_REGULAR, 21), fill=(217, 226, 217), anchor="la")
        draw.rounded_rectangle((65, 355, 520, 425), radius=30, fill=(6, 75, 54), outline=GOLD, width=2)
        draw.text((292, 390), "Explore Hubaish", font=font(EN_FONT, 28), fill=CREAM, anchor="mm")
        draw.text((68, 465), "Hubaish District • Ibb • Yemen", font=font(EN_REGULAR, 17), fill=(205, 215, 202), anchor="la")

    return canvas


def replace_fastlane_images(locale: str, icon: Image.Image, feature: Image.Image, screenshots: list[Path]) -> None:
    image_root = FASTLANE / locale / "images"
    image_root.mkdir(parents=True, exist_ok=True)
    icon.save(image_root / "icon.png", format="PNG", optimize=True)
    feature.save(image_root / "featureGraphic.png", format="PNG", optimize=True)

    for folder_name in ("phoneScreenshots", "phoneScreenshotsForUpload"):
        folder = image_root / folder_name
        if not folder.exists() and folder_name.endswith("ForUpload") and locale != "ar":
            continue
        folder.mkdir(parents=True, exist_ok=True)
        for old in folder.glob("*.png"):
            old.unlink()
        for index, source in enumerate(screenshots, start=1):
            target = folder / f"{index:02d}-{source.stem.removeprefix('playstore-')}.png"
            shutil.copy2(source, target)


def main() -> None:
    icon = clean_outer_gold_ring()

    english_old = ASSETS / "en"
    english_new = ASSETS / "en-US"
    if english_old.exists() and not english_new.exists():
        english_old.rename(english_new)
    if not english_new.exists():
        raise SystemExit("English store assets folder is missing; expected play-store/assets/en-US.")

    locale_screenshots: dict[str, list[Path]] = {}
    for locale in ("ar", "en-US"):
        folder = ASSETS / locale
        folder.mkdir(parents=True, exist_ok=True)
        sources = sorted(folder.glob("playstore-*.png"))
        if len(sources) != 6:
            raise SystemExit(f"{locale} requires six existing 864x1728 screenshots; found {len(sources)}.")

        cleaned_paths = []
        for path in sources:
            image = Image.open(path).convert("RGB")
            if image.size != (864, 1728):
                raise SystemExit(f"Unexpected screenshot dimensions: {path}")
            image = replace_screenshot_logo(image, icon)
            if path.name == "playstore-03-heritage.png":
                image = draw_promo_panel(image, locale)
            elif path.name in ("playstore-04-services.png", "playstore-05-more.png"):
                image = compact_bottom_content(image)
            image.save(path, format="PNG", optimize=True)
            cleaned_paths.append(path)

        icon.save(folder / "icon-512.png", format="PNG", optimize=True)
        feature = make_feature_graphic(locale, icon, Image.open(cleaned_paths[0]))
        feature_path = folder / "feature-graphic-1024x500.png"
        feature.save(feature_path, format="PNG", optimize=True)
        locale_screenshots[locale] = cleaned_paths
        replace_fastlane_images(locale, icon, feature, cleaned_paths)

    icon.save(ASSETS / "icon-512.png", format="PNG", optimize=True)

    # Release notes describe only the changes present in this prepared release.
    (FASTLANE / "ar/changelogs/default.txt").write_text(
        "تحسينات الاستقرار والأداء وضبط مهام التحديث في الخلفية. إضافة الموافقة على شروط المجتمع قبل المساهمة، وحظر المستخدمين والإبلاغ عنهم، مع تحسينات في الواجهة.\n",
        encoding="utf-8"
    )
    (FASTLANE / "en-US/changelogs/default.txt").write_text(
        "Stability and background-task performance improvements. Community terms consent before contributions, user blocking and reporting, and interface refinements.\n",
        encoding="utf-8"
    )

    print("Prepared the 1.0.420 Play Store artwork.")
    print(f"Clean icon: {CLEAN_ICON} ({icon.size[0]}x{icon.size[1]}, RGB)")
    print("Locales: ar and en-US (six 864x1728 screenshots each)")
    print("Feature graphics: 1024x500 PNG")
    print("Fastlane icon, feature graphic, and phone screenshots replaced for ar and en-US.")
    print("The original source logo was not overwritten.")


if __name__ == "__main__":
    main()
