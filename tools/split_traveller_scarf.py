"""Surgically separate the crimson flowing scarf from traveller1024.webp.

Uses exact connected-component extraction + morphological hole closing so:
- traveller-body.webp keeps 100% opaque cloak, hair wisps, hat, and wrapped collar
  with ZERO stray black horizontal scarf creases protruding past the shoulder.
- traveller-scarf.webp keeps 100% solid crimson cloth including dark maroon
  creases, tucked cleanly underneath the collar with ZERO white slits or grey haze.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "site" / "art" / "traveller1024.webp"
ART = ROOT / "site" / "art"

im = Image.open(SRC).convert("RGBA")
arr = np.array(im, dtype=np.float32)
h, w, _ = arr.shape
r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
yy, xx = np.mgrid[0:h, 0:w]

# Collar exit column where the free scarf ribbon departs from the neck wrap
collar_edge_x = 388
# Tuck root deep beneath the opaque collar so WebGL cloth motion never opens a gap
root_tuck_x = 340

# Scarf vertical search envelope
scarf_band = (yy >= 248) & (yy <= 455) & (xx >= root_tuck_x)

# Warm crimson + dark maroon crease pixels (inside the ribbon body)
redness = r - np.maximum(g, b)
is_red = (a > 10) & (redness > 3) & (r > b + 2)
# Far-right frayed tips get slightly cooler/darker maroon
is_red |= (a > 10) & (xx > 540) & (redness > 1.5) & (r > b + 1)

# Exact diagonal shoulder/cloak boundary below the scarf (from pixel inspection):
# Cloak fabric lies strictly to the LEFT of this diagonal line.
shoulder_x = np.where(
    yy < 318,
    340.0,
    np.where(
        yy < 352,
        358.0 + (yy - 318.0) * 1.92,
        423.0 + (yy - 352.0) * 0.72,
    ),
)
# Exclude opaque cloak strictly to the left of the shoulder boundary
is_cloak = (yy >= 316) & (xx < shoulder_x) & (redness < 14)

# Exclude neutral dark hair wisps above the scarf near the neck/head
is_hair_zone = (yy < 312) & (xx < 530) & (redness < 12)

# Candidate scarf pixels (include dark shadow creases ONLY inside the scarf ribbon)
candidate = scarf_band & is_red & (~is_cloak) & (~is_hair_zone)

# Close tiny gaps along the ribbon so dark shadow creases connect cleanly
closed = ndimage.binary_closing(candidate, structure=np.ones((5, 5)))
closed = ndimage.binary_fill_holes(closed) & (~is_cloak) & (~is_hair_zone)

# Keep only connected component(s) that touch the right free-flying tail (xx > 500)
labels, num = ndimage.label(closed)
keep_labels = []
for idx in range(1, num + 1):
    comp = labels == idx
    if np.any(comp & (xx > 500)) or (np.sum(comp) > 120 and np.any(comp & (xx > 440))):
        keep_labels.append(idx)
scarf_core = np.isin(labels, keep_labels)

# Re-include ALL opaque pixels (including dark near-black fold creases) nestled
# strictly inside the scarf ribbon bounding envelope in the shoulder-exit zone
# (xx 348..490, yy 288..385), avoiding any white slit/hole!
ribbon_fill_zone = (xx >= 348) & (xx <= 510) & (yy >= 288) & (yy <= 395) & (~is_cloak) & (~is_hair_zone)
solid_ribbon = ndimage.binary_fill_holes(scarf_core) & (a > 12) & (~is_cloak) & (~is_hair_zone)
scarf_mask_bool = scarf_core | (solid_ribbon & ribbon_fill_zone)

# Also catch any dark-red edge pixels adjacent to the scarf core (anti-aliased maroon fringe)
near_core = ndimage.binary_dilation(scarf_mask_bool, iterations=2)
fringe = near_core & (a > 8) & (redness > 1.5) & (~is_cloak) & (~is_hair_zone)
scarf_mask_bool |= fringe

# Gentle 1px smooth anti-aliased edge for the scarf sprite
scarf_alpha = np.array(
    Image.fromarray((scarf_mask_bool * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.6)),
    dtype=np.float32,
) / 255.0

# Hard-tuck fade ONLY at the far left edge x=340..346 (completely hidden behind opaque collar!)
tuck_clip = np.clip((xx - root_tuck_x) / 6.0, 0.0, 1.0)
scarf_rgba = arr.copy()
scarf_rgba[..., 3] = np.clip(a * np.maximum(scarf_mask_bool.astype(np.float32), scarf_alpha) * tuck_clip, 0, 255)
scarf_u8 = scarf_rgba.astype(np.uint8)

sy, sx = np.where(scarf_u8[..., 3] > 6)
pad_x, pad_y = 14, 72
x0 = max(0, int(sx.min()) - pad_x)
x1 = min(w, int(sx.max()) + pad_x)
y0 = max(0, int(sy.min()) - pad_y)
y1 = min(h, int(sy.max()) + pad_y)

Image.fromarray(scarf_u8[y0:y1, x0:x1], "RGBA").save(
    ART / "traveller-scarf.webp", "WEBP", quality=92, method=6
)

# --- BUILD CLEAN BODY LAYER ---
# Keep 100% opaque body, hat, hair wisps, and neck collar up to collar_edge_x.
# Past collar_edge_x, cleanly erase ALL scarf pixels + dark creases inside the scarf zone!
body_erase_zone = np.clip((xx - (collar_edge_x - 6)) / 6.0, 0.0, 1.0)
# Broadly erase anything belonging to the scarf mask past collar_edge_x
erase_mask = ndimage.binary_dilation(scarf_mask_bool, iterations=3) & (~is_cloak) & (~is_hair_zone)
# Specifically sweep the stray horizontal dark crease band right behind the shoulder (xx 388..485, yy 300..355)
stray_band = (xx >= 384) & (xx <= 510) & (yy >= 295) & (yy <= 365) & (~is_cloak) & (~is_hair_zone)
erase_mask |= stray_band

erase_soft = np.array(
    Image.fromarray((erase_mask * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.8)),
    dtype=np.float32,
) / 255.0
keep_mult = 1.0 - np.clip(erase_soft * body_erase_zone, 0.0, 1.0)

body_rgba = arr.copy()
body_rgba[..., 3] = a * keep_mult

# Final cleanup: drop tiny disconnected stray flecks right of the collar (xx > 395, yy 295..410, sz < 1200)
b_alpha = body_rgba[..., 3] > 20
b_labels, b_num = ndimage.label(b_alpha)
if b_num > 0:
    sizes = ndimage.sum(b_alpha, b_labels, range(1, b_num + 1))
    keep_b = np.zeros_like(b_alpha)
    for idx, sz in enumerate(sizes, start=1):
        comp = b_labels == idx
        if sz >= 1500:
            keep_b |= comp
        else:
            ys, xs = np.where(comp)
            # Keep natural fine hair wisps near the hat (yy < 292, xx < 540)
            if ys.max() < 292 and xs.min() < 540 and sz >= 10:
                keep_b |= comp
    body_rgba[..., 3] = np.where(keep_b, body_rgba[..., 3], 0)

Image.fromarray(np.clip(body_rgba, 0, 255).astype(np.uint8), "RGBA").save(
    ART / "traveller-body.webp", "WEBP", quality=92, method=6
)

# Pin anchor for WebGL vertex shader (normalized u,v inside scarf crop box)
near_pin = scarf_mask_bool & (xx >= collar_edge_x - 4) & (xx <= collar_edge_x + 20)
anchor_y = float(np.mean(yy[near_pin])) if np.any(near_pin) else float(np.mean(sy))
pin_u = float(np.clip((collar_edge_x - x0) / max(1, x1 - x0), 0.0, 0.25))
pin_v = float(np.clip((anchor_y - y0) / max(1, y1 - y0), 0.0, 1.0))

rig = {
    "fullWidth": w,
    "fullHeight": h,
    "scarfBox": {
        "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0,
        "leftPct": round(x0 / w * 100, 3),
        "topPct": round(y0 / h * 100, 3),
        "widthPct": round((x1 - x0) / w * 100, 3),
        "heightPct": round((y1 - y0) / h * 100, 3),
    },
    "pinAnchorNorm": {
        "u": round(pin_u, 4),
        "v": round(pin_v, 4),
    },
}
(ART / "traveller-rig.json").write_text(json.dumps(rig, indent=2))
print("Clean scarf split complete:")
print(json.dumps(rig, indent=2))

# Save verification composite crop around collar/scarf
comp_img = Image.new("RGBA", (w, h), (245, 244, 240, 255))
scarf_layer = Image.open(ART / "traveller-scarf.webp").convert("RGBA")
body_layer = Image.open(ART / "traveller-body.webp").convert("RGBA")
comp_img.alpha_composite(scarf_layer, (x0, y0))
comp_img.alpha_composite(body_layer, (0, 0))
out_preview = ROOT / "review" / "_scarf_verify.jpg"
comp_img.crop((240, 180, 960, 520)).convert("RGB").save(out_preview, quality=92)
print("Saved preview:", out_preview)
