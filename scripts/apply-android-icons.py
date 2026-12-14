from pathlib import Path
from collections import deque
from PIL import Image
import math

ROOT = Path(__file__).resolve().parents[1]
source_path = ROOT / "assets" / "android-launcher-icon-approved.png"
if not source_path.is_file():
    raise SystemExit("Approved Android launcher icon asset is missing.")
source = Image.open(source_path).convert("RGBA")
if source.size != (512, 512):
    raise SystemExit(f"Expected a 512x512 approved launcher icon, received {source.size}.")

width, height = source.size
pixels = list(source.getdata())
background = pixels[0][:3]
tolerance = 22
background_mask = bytearray(width * height)
queue = deque()

def is_background(index):
    r, g, b, _ = pixels[index]
    return max(abs(r - background[0]), abs(g - background[1]), abs(b - background[2])) <= tolerance

def enqueue(x, y):
    index = y * width + x
    if not background_mask[index] and is_background(index):
        background_mask[index] = 1
        queue.append(index)

# Flood-fill only the connected navy canvas. This preserves enclosed navy
# details within the tower while making the exterior transparent.
for x in range(width):
    enqueue(x, 0)
    enqueue(x, height - 1)
for y in range(height):
    enqueue(0, y)
    enqueue(width - 1, y)

while queue:
    index = queue.popleft()
    x = index % width
    y = index // width
    if x > 0:
        enqueue(x - 1, y)
    if x + 1 < width:
        enqueue(x + 1, y)
    if y > 0:
        enqueue(x, y - 1)
    if y + 1 < height:
        enqueue(x, y + 1)

foreground = Image.new("RGBA", source.size)
cleaned = []
for index, pixel in enumerate(pixels):
    cleaned.append((pixel[0], pixel[1], pixel[2], 0 if background_mask[index] else pixel[3]))
foreground.putdata(cleaned)
bbox = foreground.getchannel("A").getbbox()
if not bbox:
    raise SystemExit("No launcher artwork remained after removing the connected background.")
if width * height - sum(background_mask) < 2000:
    raise SystemExit("The adaptive foreground mask removed nearly all artwork.")

# Android's adaptive-icon safe zone is centred. Fit the complete emblem
# inside 66% of the 432px foreground canvas so circular/squircle masks do not clip it.
crop = foreground.crop(bbox)
canvas_size = 432
safe_ratio = 0.66
target_size = int(canvas_size * safe_ratio)
scale = min(target_size / crop.width, target_size / crop.height)
new_size = (max(1, round(crop.width * scale)), max(1, round(crop.height * scale)))
art = crop.resize(new_size, Image.Resampling.LANCZOS)
adaptive_foreground = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
position = ((canvas_size - art.width) // 2, (canvas_size - art.height) // 2)
adaptive_foreground.alpha_composite(art, position)

# The source image uses a deep navy background. Keep it as an independent
# adaptive-icon background layer and leave the artwork outside it transparent.
background_hex = "#{:02X}{:02X}{:02X}".format(*background)
res = ROOT / "android" / "app" / "src" / "main" / "res"
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}

for density, size in sizes.items():
    directory = res / f"mipmap-{density}"
    directory.mkdir(parents=True, exist_ok=True)
    source.resize((size, size), Image.Resampling.LANCZOS).save(directory / "ic_launcher.png", optimize=True)
    source.resize((size, size), Image.Resampling.LANCZOS).save(directory / "ic_launcher_round.png", optimize=True)
    adaptive_foreground.resize((size, size), Image.Resampling.LANCZOS).save(
        directory / "ic_launcher_foreground.png", optimize=True
    )

drawable = res / "drawable"
drawable.mkdir(parents=True, exist_ok=True)
adaptive_foreground.save(drawable / "hubaish_launcher_foreground.png", optimize=True)

adaptive = res / "mipmap-anydpi-v26"
adaptive.mkdir(parents=True, exist_ok=True)
xml = f'''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/hubaish_launcher_bg" />
  <foreground android:drawable="@drawable/hubaish_launcher_foreground" />
</adaptive-icon>
'''
(adaptive / "ic_launcher.xml").write_text(xml, encoding="utf-8")
(adaptive / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")

values = res / "values"
values.mkdir(parents=True, exist_ok=True)
(values / "hubaish_icon_colors.xml").write_text(
    f'''<?xml version="1.0" encoding="utf-8"?>
<resources><color name="hubaish_launcher_bg">{background_hex}</color></resources>
''',
    encoding="utf-8",
)

# Verify adaptive artwork transparency, centring and the safe-zone dimensions.
verify = Image.open(drawable / "hubaish_launcher_foreground.png").convert("RGBA")
alpha_box = verify.getchannel("A").getbbox()
if not alpha_box:
    raise SystemExit("Adaptive launcher foreground is transparent.")
if alpha_box[0] < 0.12 * canvas_size or alpha_box[1] < 0.12 * canvas_size:
    raise SystemExit(f"Launcher artwork exceeds safe margins: {alpha_box}.")
if alpha_box[2] > 0.88 * canvas_size or alpha_box[3] > 0.88 * canvas_size:
    raise SystemExit(f"Launcher artwork exceeds safe margins: {alpha_box}.")

print(
    "PASS: Android launcher resources only; source=assets/android-launcher-icon-approved.png; "
    f"background={background_hex}; adaptiveSafeBox={alpha_box}; safeRatio={safe_ratio:.2f}."
)
