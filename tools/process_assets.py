from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
GEN = Path(r"C:\Users\Joshua Jomon\.gemini\antigravity\brain\f0e17e84-4709-4e5a-82a1-742ce77256ca")
ART = ROOT / "site" / "art"
MEDIA = ROOT / "site" / "media"
REV = ROOT / "review"
ART.mkdir(parents=True, exist_ok=True)
MEDIA.mkdir(parents=True, exist_ok=True)


def ink_to_rgba(arr, color=(11, 11, 11), lo=28, hi=238):
    """Convert black sumi-e ink on white paper to clean anti-aliased RGBA."""
    gray = arr[..., :3].mean(axis=2)
    alpha = np.clip((hi - gray) / (hi - lo), 0.0, 1.0)
    # Slight S-curve keeps crisp dry-brush bristles without grey haze
    alpha = np.power(alpha, 0.92)
    out = np.zeros((*gray.shape, 4), dtype=np.uint8)
    out[..., 0] = color[0]
    out[..., 1] = color[1]
    out[..., 2] = color[2]
    out[..., 3] = (alpha * 255).astype(np.uint8)
    return out


def trim_rgba(rgba, pad=18, thresh=10):
    ys, xs = np.where(rgba[..., 3] > thresh)
    if len(xs) == 0:
        return rgba
    h, w = rgba.shape[:2]
    y0, y1 = max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1)
    return rgba[y0:y1, x0:x1]


def split_two_lines(src_path, name1, name2):
    arr = np.array(Image.open(src_path).convert("RGB"), dtype=np.float32)
    gray = arr.mean(axis=2)
    ink = gray < 225
    row_sums = ink.sum(axis=1)
    h = len(row_sums)
    # Find minimum ink band strictly in the middle third
    mid_start, mid_end = int(h * 0.38), int(h * 0.62)
    band = row_sums[mid_start:mid_end]
    # Smooth slightly to find true valley
    kernel = np.ones(11) / 11
    smooth = np.convolve(band, kernel, mode="same")
    cut = mid_start + int(np.argmin(smooth))
    print(f"Split {src_path.name} at y={cut}/{h} (ink count={row_sums[cut]})")

    rgba_dark = ink_to_rgba(arr, color=(12, 12, 12))
    rgba_white = ink_to_rgba(arr, color=(245, 244, 240))

    for name, sl in [(name1, slice(0, cut)), (name2, slice(cut, h))]:
        dark = trim_rgba(rgba_dark[sl], pad=16)
        Image.fromarray(dark, "RGBA").save(ART / f"{name}.webp", "WEBP", quality=92, method=6)
        white = trim_rgba(rgba_white[sl], pad=16)
        Image.fromarray(white, "RGBA").save(ART / f"{name}-white.webp", "WEBP", quality=92, method=6)
        print(f"  Saved {name}.webp ({dark.shape[1]}x{dark.shape[0]}) + white variant")


def process_crimson_sun(src_path):
    arr = np.array(Image.open(src_path).convert("RGB"), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    # Distance from pure whitepaper background — preserves crimson depth cleanly
    dist = np.sqrt((255 - r) ** 2 + (255 - g) ** 2 + (255 - b) ** 2)
    alpha = np.clip((dist - 14.0) / 195.0, 0.0, 1.0)
    # Un-premultiply RGB from white background to kill pink halos
    a_safe = np.maximum(alpha, 0.06)[..., None]
    unm = np.clip((arr - 255.0 * (1.0 - alpha[..., None])) / a_safe, 0, 255)
    # Rich subtle crimson boost matching #D71932 palette
    rgba = np.zeros((*r.shape, 4), dtype=np.uint8)
    rgba[..., :3] = unm.astype(np.uint8)
    rgba[..., 3] = (np.clip(alpha * 1.12, 0, 1) * 255).astype(np.uint8)
    rgba = trim_rgba(rgba, pad=20, thresh=8)
    img = Image.fromarray(rgba, "RGBA")
    img.thumbnail((960, 960), Image.Resampling.LANCZOS)
    img.save(ART / "crimson-sun.webp", "WEBP", quality=92, method=6)
    print(f"Saved crimson-sun.webp ({img.width}x{img.height})")


def process_pagoda(src_path):
    arr = np.array(Image.open(src_path).convert("RGB"), dtype=np.float32)
    rgba = ink_to_rgba(arr, color=(22, 22, 22), lo=22, hi=244)
    rgba = trim_rgba(rgba, pad=12, thresh=6)
    img = Image.fromarray(rgba, "RGBA")
    if img.width > 1200:
        img.thumbnail((1200, 1200), Image.Resampling.LANCZOS)
    img.save(ART / "pagoda.webp", "WEBP", quality=90, method=6)
    print(f"Saved pagoda.webp ({img.width}x{img.height})")


def generate_paper_grain():
    rng = np.random.default_rng(42)
    size = 256
    base = rng.normal(0.0, 1.0, (size, size)).astype(np.float32)
    # Add faint horizontal washi fibers
    fibers = np.zeros((size, size), dtype=np.float32)
    for _ in range(90):
        y = int(rng.integers(0, size))
        x = int(rng.integers(0, size))
        length = int(rng.integers(14, 64))
        val = float(rng.uniform(-0.8, 0.8))
        for dx in range(length):
            fibers[y, (x + dx) % size] += val * (1 - dx / length)
    img = Image.fromarray(np.clip(128 + base * 11 + fibers * 12, 0, 255).astype(np.uint8), "L")
    img = img.filter(ImageFilter.GaussianBlur(radius=0.35))
    arr = np.array(img, dtype=np.float32)
    rgba = np.zeros((size, size, 4), dtype=np.uint8)
    dark = np.clip((128 - arr) / 50.0, 0, 1)
    rgba[..., :3] = 28
    rgba[..., 3] = (dark * 26).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(ART / "paper-grain.webp", "WEBP", quality=85, method=6)
    print("Saved paper-grain.webp (256x256 seamless subtle washi texture)")


def crop_certificate(src_path, dst_name):
    """Crop the white PDF sheet out of Chrome's dark PDF viewer screenshot."""
    im = Image.open(src_path).convert("RGB")
    arr = np.array(im)
    # Chrome viewer sidebar is left (~0..280) and toolbar is top (~0..60)
    # Mask to right of x=250 and below y=65 to isolate the sheet reliably
    h, w, _ = arr.shape
    roi = arr[60:h, 250:w]
    # Paper sheet is bright (not dark #282828/#323639 viewer background)
    bright = roi.mean(axis=2) > 95
    row_ok = bright.mean(axis=1) > 0.25
    col_ok = bright.mean(axis=0) > 0.25
    ys = np.where(row_ok)[0]
    xs = np.where(col_ok)[0]
    if len(ys) == 0 or len(xs) == 0:
        print(f"WARN: could not detect sheet bounds for {src_path.name}")
        return
    y0, y1 = 60 + ys.min(), 60 + ys.max() + 1
    x0, x1 = 250 + xs.min(), 250 + xs.max() + 1
    # Trim 2px inner anti-aliasing edge
    cropped = im.crop((x0 + 2, y0 + 2, x1 - 2, y1 - 2))
    cropped.save(MEDIA / f"{dst_name}.webp", "WEBP", quality=92, method=6)
    print(f"Saved {dst_name}.webp ({cropped.width}x{cropped.height}) from ({x0},{y0})-({x1},{y1})")


def build_wordmark_concepts_sheet():
    a = Image.open(GEN / "joshua_jomon_shodo_brush_calligraphy_1797762495982.jpg").convert("RGB")
    b = Image.open(GEN / "joshua_jomon_shodo_v2_1797762573953.jpg").convert("RGB")
    prev = Image.open(REV / "home-1440.jpg").convert("RGB")
    w, h = 900, 506
    sheet = Image.new("RGB", (w * 2, h), (245, 244, 240))
    sheet.paste(a.resize((w, h), Image.Resampling.LANCZOS), (0, 0))
    sheet.paste(b.resize((w, h), Image.Resampling.LANCZOS), (w, 0))
    sheet.save(REV / "wordmark-concepts.jpg", "JPEG", quality=90)
    print("Saved review/wordmark-concepts.jpg")


if __name__ == "__main__":
    split_two_lines(
        GEN / "joshua_jomon_shodo_brush_calligraphy_1797762495982.jpg",
        "word-joshua",
        "word-jomon",
    )
    split_two_lines(
        GEN / "get_in_touch_shodo_monumental_1797762535368.jpg",
        "word-getin",
        "word-touch",
    )
    process_crimson_sun(GEN / "crimson_sumie_sun_circle_1797762501180.jpg")
    process_pagoda(GEN / "sumie_pagoda_ridge_1797762534209.jpg")
    generate_paper_grain()
    crop_certificate(REV / "_raw_aws.png", "cert-aws")
    crop_certificate(REV / "_raw_azure.png", "cert-azure")
    crop_certificate(REV / "_raw_react.png", "cert-react")
    build_wordmark_concepts_sheet()
