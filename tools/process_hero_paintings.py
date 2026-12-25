"""Extract clean un-premultiplied RGBA WebP assets from pure-white sumi-e paintings.

Produces:
- site/art/maple-tree-hero.webp   (1100px max, crisp dark bark + vivid crimson leaves)
- site/art/maple-tree-hero-sm.webp (640px max, mobile-ready)
- site/art/pagoda-clean.webp      (960px max, pure sumi-e 5-story pagoda, no torii)
- site/art/mist-valley-range.webp (1600px max, ethereal mid-far valley ridge)
- site/art/fog-veil.webp          (1024x320 ultra-soft warm porcelain mist, zero edge seams)
"""
from pathlib import Path
import numpy as np
from PIL import Image

BRAIN = Path(r"C:\Users\Joshua Jomon\.gemini\antigravity\brain\e5466d3d-1253-42d1-a4ab-993903f5d188")
OUT = Path("site/art")

def extract_white_bg_rgba(src_path: Path, threshold_white: float = 248.0, soft_edge: float = 18.0,
                          color_boost: float = 1.0, crop_tight: bool = False,
                          feather_bottom: float = 0.0, feather_sides: float = 0.0,
                          pad: int = 8) -> Image.Image:
    rgb = np.array(Image.open(src_path).convert("RGB"), dtype=np.float32)
    h, w, _ = rgb.shape

    # Estimate paper background color from top corners (nearly pure #FFFFFF)
    corners = np.concatenate([
        rgb[:16, :16].reshape(-1, 3),
        rgb[:16, -16:].reshape(-1, 3),
    ], axis=0)
    bg = np.clip(np.percentile(corners, 85, axis=0), 245.0, 255.0)

    # Distance from paper white (use max channel drop so vivid red leaves stay fully solid!)
    diff = bg[None, None, :] - rgb  # >= 0 for darker/colored pixels
    max_diff = np.max(diff, axis=2)

    # Luminance-preserving matte alpha:
    # - very close to white (< bg - threshold_white) -> 0
    # - smoothly ramps across soft_edge
    low = max(2.0, 255.0 - threshold_white)
    alpha = np.clip((max_diff - low) / max(1.0, 255.0 - soft_edge - low), 0.0, 1.0)
    # Stronger opacity for rich ink/pigment so delicate watercolor doesn't look washed out
    alpha = np.power(alpha, 0.85)

    # Un-premultiply RGB against background paper color so NO white fringes remain
    safe_a = np.maximum(alpha[:, :, None], 1e-3)
    unpre = (rgb - (1.0 - alpha[:, :, None]) * bg[None, None, :]) / safe_a
    unpre = np.clip(unpre, 0.0, 255.0)

    if color_boost != 1.0:
        # Gently boost crimson chroma relative to pixel luminance
        lum = (0.299 * unpre[:, :, 0] + 0.587 * unpre[:, :, 1] + 0.114 * unpre[:, :, 2])[:, :, None]
        unpre = np.clip(lum + (unpre - lum) * color_boost, 0.0, 255.0)

    # Optional edge feathering (prevents any hard crop line when camera pans)
    if feather_bottom > 0:
        fb = int(h * feather_bottom)
        ramp = np.linspace(1.0, 0.0, fb, dtype=np.float32)
        alpha[-fb:, :] *= ramp[:, None]
    if feather_sides > 0:
        fs = int(w * feather_sides)
        ramp_l = np.linspace(0.0, 1.0, fs, dtype=np.float32)
        alpha[:, :fs] *= ramp_l[None, :]
        alpha[:, -fs:] *= ramp_l[::-1][None, :]

    # Always force top row transparent for sky-open layers
    alpha[0, :] = 0.0

    rgba = np.dstack([unpre.astype(np.uint8), (alpha * 255.0).round().astype(np.uint8)])

    if crop_tight:
        ys, xs = np.where(rgba[:, :, 3] > 8)
        if len(xs) and len(ys):
            x0 = max(0, int(xs.min()) - pad)
            y0 = max(0, int(ys.min()) - pad)
            x1 = min(w, int(xs.max()) + pad + 1)
            y1 = min(h, int(ys.max()) + pad + 1)
            rgba = rgba[y0:y1, x0:x1]

    return Image.fromarray(rgba, mode="RGBA")


def save_resized(img: Image.Image, path: Path, max_w: int, quality: int = 86):
    w, h = img.size
    if w > max_w:
        nh = int(round(h * (max_w / w)))
        out_img = img.resize((max_w, nh), Image.Resampling.LANCZOS)
    else:
        out_img = img
    out_img.save(path, "WEBP", quality=quality, method=6)
    a = np.array(out_img)[:, :, 3]
    print(f"Saved {path.name:28s} {out_img.size[0]}x{out_img.size[1]:4d}  "
          f"{path.stat().st_size/1024:6.1f} KB  alpha(t={a[0].max():3d}, b={a[-1].max():3d}, l={a[:,0].max():3d}, r={a[:,-1].max():3d})")


def build_clean_mist_veil(path: Path, w: int = 1024, h: int = 320):
    """Build ultra-soft seamless warm porcelain vapor veil with strict zero alpha top/bottom."""
    rng = np.random.default_rng(42)
    # Periodic horizontal multi-octave FBM noise (tiles seamlessly!)
    y = np.linspace(-1.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 2.0 * np.pi, w, endpoint=False, dtype=np.float32)[None, :]

    noise = np.zeros((h, w), dtype=np.float32)
    for freq, amp in [(1, 0.42), (2, 0.28), (4, 0.16), (7, 0.09), (11, 0.05)]:
        ph = rng.uniform(0, 2 * np.pi)
        ph2 = rng.uniform(0, 2 * np.pi)
        yv = rng.uniform(1.0, 2.8)
        wave = 0.5 + 0.5 * np.sin(freq * x + ph + 0.55 * np.sin(yv * y * np.pi + ph2))
        noise += wave * amp

    # Vertical smooth bell curve strictly zero at top and bottom borders
    env_y = np.power(np.clip(1.0 - y * y, 0.0, 1.0), 2.4)
    alpha = np.clip((noise - 0.34) / 0.58, 0.0, 1.0) * env_y
    alpha = np.power(alpha, 1.35) * 0.52  # Soft porcelain haze (scaled further down in CSS)
    alpha[0:6, :] = 0.0
    alpha[-6:, :] = 0.0

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, 0] = 247
    rgba[:, :, 1] = 246
    rgba[:, :, 2] = 242
    rgba[:, :, 3] = (alpha * 255.0).round().astype(np.uint8)
    Image.fromarray(rgba, mode="RGBA").save(path, "WEBP", quality=82, method=6)
    print(f"Saved {path.name:28s} {w}x{h:4d}  {path.stat().st_size/1024:6.1f} KB  max_alpha={rgba[:,:,3].max()}")


def main():
    # 1. Ancient Japanese crimson maple tree (momiji)
    maple_src = BRAIN / "japanese_maple_sumie_1798192431693.jpg"
    maple = extract_white_bg_rgba(
        maple_src, threshold_white=249.0, soft_edge=185.0,
        color_boost=1.18, crop_tight=True, feather_bottom=0.04, pad=4
    )
    save_resized(maple, OUT / "maple-tree-hero.webp", max_w=1024, quality=88)
    save_resized(maple, OUT / "maple-tree-hero-sm.webp", max_w=640, quality=84)

    # 2. Clean distant sumi-e 5-story pagoda (no duplicate torii, no big trees)
    pagoda_src = BRAIN / "sumie_five_story_pagoda_hilltop_1798192467194.jpg"
    pagoda = extract_white_bg_rgba(
        pagoda_src, threshold_white=247.0, soft_edge=175.0,
        crop_tight=True, feather_bottom=0.06, feather_sides=0.04, pad=8
    )
    save_resized(pagoda, OUT / "pagoda-clean.webp", max_w=880, quality=86)

    # 3. Ethereal mid-distant valley mountain ridge layer
    ridge_src = BRAIN / "sumie_midground_valley_ridge_1798192433296.jpg"
    ridge = extract_white_bg_rgba(
        ridge_src, threshold_white=250.0, soft_edge=210.0,
        crop_tight=False, feather_bottom=0.08, feather_sides=0.05
    )
    save_resized(ridge, OUT / "mist-valley-range.webp", max_w=1600, quality=84)

    # 4. Ultra-soft porcelain fog veil (replaces harsh band)
    build_clean_mist_veil(OUT / "fog-veil.webp")


if __name__ == "__main__":
    main()
