from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
INSP = ROOT / "review" / "certs_inspect"
MEDIA = ROOT / "site" / "media"
PORTRAIT_SRC = Path(r"C:\Users\Joshua Jomon\.gemini\antigravity\brain\f0e17e84-4709-4e5a-82a1-742ce77256ca\.user_uploaded\media_1797763237739_de669dc5.jpg")


def extract_portrait():
    im = Image.open(PORTRAIT_SRC).convert("RGB")
    arr = np.array(im, dtype=np.float32)
    h, w, _ = arr.shape
    # Flood-fill white background from borders using brightness + low chroma so eyes/teeth/shirt highlights stay 100% intact!
    gray = arr.mean(axis=2)
    sat = arr.max(axis=2) - arr.min(axis=2)
    is_bg_cand = (gray > 236) & (sat < 22)

    from collections import deque
    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg_cand[0, x]:
            bg[0, x] = True; q.append((0, x))
        if is_bg_cand[h - 1, x]:
            bg[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if is_bg_cand[y, 0]:
            bg[y, 0] = True; q.append((y, 0))
        if is_bg_cand[y, w - 1]:
            bg[y, w - 1] = True; q.append((y, w - 1))

    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_bg_cand[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    # Feather 1-2px around boundary against white for ultra-clean hair edges
    from PIL import ImageFilter
    alpha_im = Image.fromarray((~bg).astype(np.uint8) * 255, "L")
    alpha_soft = alpha_im.filter(ImageFilter.GaussianBlur(radius=0.85))
    alpha_arr = np.array(alpha_soft, dtype=np.float32) / 255.0
    # Un-premultiply edge fringe softly
    fg_lum = gray
    # Refine fringe pixels where background touches hair/shirt
    edge = (alpha_arr > 0.04) & (alpha_arr < 0.96)
    alpha_arr[edge] = np.clip((248.0 - fg_lum[edge]) / 120.0, 0.0, 1.0) * 0.65 + alpha_arr[edge] * 0.35

    # Editorial monochrome film grading (crisp skin tones, rich blacks, silver highlights)
    bw = ImageOps.grayscale(im)
    bw = ImageEnhance.Contrast(bw).enhance(1.16)
    bw_arr = np.array(bw, dtype=np.uint8)

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., 0] = bw_arr
    rgba[..., 1] = np.clip(bw_arr.astype(np.int16) - 1, 0, 255).astype(np.uint8)
    rgba[..., 2] = np.clip(bw_arr.astype(np.int16) - 4, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(alpha_arr * 255.0, 0, 255).astype(np.uint8)

    out = Image.fromarray(rgba, "RGBA")
    # Crop neatly keeping full head/hair/shoulders
    out = out.crop((0, int(h * 0.10), w, h))
    out.thumbnail((1080, 1300), Image.Resampling.LANCZOS)
    out.save(MEDIA / "portrait-cutout.webp", "WEBP", quality=92, method=6)
    print(f"Saved portrait-cutout.webp ({out.width}x{out.height})")


def build_cert_sheets():
    files = sorted(INSP.glob("*.*"))
    tw, th = 420, 300
    cols = 4
    def make_sheet(batch, out_name):
        rows = (len(batch) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * tw, rows * (th + 26)), (28, 28, 28))
        draw = ImageDraw.Draw(sheet)
        for idx, fp in enumerate(batch):
            r, c = divmod(idx, cols)
            x, y = c * tw, r * (th + 26)
            im = Image.open(fp).convert("RGB")
            im.thumbnail((tw - 12, th - 12), Image.Resampling.LANCZOS)
            sheet.paste(im, (x + (tw - im.width) // 2, y + 4))
            draw.text((x + 8, y + th + 4), fp.name[:44], fill=(235, 235, 235))
        sheet.save(ROOT / "review" / out_name, "JPEG", quality=85)
        print(f"Saved {out_name} ({len(batch)} items)")

    make_sheet(files[:12], "certs_sheet_1.jpg")
    make_sheet(files[12:], "certs_sheet_2.jpg")


if __name__ == "__main__":
    extract_portrait()
    build_cert_sheets()
