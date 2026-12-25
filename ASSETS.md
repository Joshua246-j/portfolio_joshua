# Assets, Licenses & Attribution

All assets shipped inside `site/` are documented below with their source, creation method, dimensions/format, and license status.

## Original Generated Artwork & Multi-Frame VFX (`site/art/`)

| File | Description | Method | Format | License |
| --- | --- | --- | --- | --- |
| `maple-tree-hero.webp`, `maple-tree-hero-sm.webp` | Optional archived ancient crimson maple tree (*momiji*) kept in repo | Generated + un-premultiplied RGBA extraction via `tools/process_hero_paintings.py` | 830×1024 / 640×790 RGBA WebP | Original project artwork |
| `pagoda-clean.webp` | Clean distant sumi-e five-story pagoda on mossy hilltop (no duplicate torii, no obstructing trees) — active in hero | Generated + un-premultiplied RGBA extraction via `tools/process_hero_paintings.py` | 767×723 RGBA WebP | Original project artwork |
| `mist-valley-range.webp` | Optional archived mid-distant undulating silver-grey sumi-e mountain ridge kept in repo | Generated + un-premultiplied RGBA extraction via `tools/process_hero_paintings.py` | 1344×756 RGBA WebP | Original project artwork |
| `clouds-far.webp` | Archived upper-sky cloud band (removed from hero for maximum painting visibility) | Generated + ink-alpha extracted to RGBA WebP | 1344×399 RGBA WebP | Original project artwork |
| `valley-ridge-mid.webp` | Stepped stone mountain trail & mossy ridge banks grounding Torii & traveller | Generated + ink-alpha extracted to RGBA WebP | 1344×396 RGBA WebP | Original project artwork |
| `cedar-wing-left.webp`, `cedar-wing-right.webp` | Flanking weathered sumi-e cedar & pine trunks (camera dollies between them) | Generated + split & ink-alpha extracted to RGBA WebP | 382×756 / 381×756 RGBA WebP | Original project artwork |
| `peaks-far.webp` | Faint silver-grey distant mountain silhouettes | Generated + alpha extracted via `tools/process_v5_layers.py` | 1344×756 RGBA WebP | Original project artwork |
| `sun-halo.webp` | Soft rotating crimson watercolor solar aura & color spill | Procedurally generated (NumPy/Pillow) | 768×768 RGBA WebP | Original project artwork |
| `crimson-sun.webp` | Hand-painted crimson ensō sun disc | Generated for this project + un-premultiplied RGBA | 700×706 RGBA WebP | Original project artwork |
| `mountains1862.webp`, `mountains640.webp` | Primary sumi-e mountain ridge (sky converted to transparent RGBA to eliminate sun clipping) | Generated + luminance alpha extraction | 1862×845 / 640×290 RGBA WebP | Original project artwork |
| `forest-mid.webp` | Mid-ground misty cedar & pine forest valley | Generated + alpha extracted via `tools/process_v5_layers.py` | 1344×756 RGBA WebP | Original project artwork |
| `torii-sumie.webp` | Weathered vermilion sumi-e Torii gate | Generated + un-premultiplied RGBA | 564×578 RGBA WebP | Original project artwork |
| `pagoda.webp` | Archived distant pagoda (replaced in hero by cleaner `pagoda-clean.webp` without duplicate torii) | Generated + ink-alpha extracted | 642×598 RGBA WebP | Original project artwork |
| `pine-branch-left.webp` | Left-margin sumi-e black pine branch framing | Generated + ink-alpha extracted | 515×306 RGBA WebP | Original project artwork |
| `maple1000.webp`, `maple640.webp` | Right-margin crimson momiji maple branch | Generated for this project | 1000×500 / 640×320 RGBA WebP | Original project artwork |
| `fg-susuki.webp` | Foreground susuki pampas grass & ink cliff rocks | Generated + ink-alpha extracted | 1344×756 RGBA WebP | Original project artwork |
| `traveller-body.webp`, `traveller-scarf.webp` | Wandering fictional figure & tucked-root crimson scarf tail (interior shadow folds restored, zero seam) for WebGL cloth wave shader | Segmented via `tools/split_traveller_scarf.py` -> `traveller-rig.json` | 1024×1536 / 689×361 RGBA WebP | Original project artwork |
| `word-joshua.webp`, `word-jomon.webp`, `word-getin.webp`, `word-touch.webp` | Shodo dry-brush wordmarks (+ white variants) | Generated for this project + split via `tools/process_assets.py` | RGBA WebP | Original project artwork |
| `fog-veil.webp` | Ultra-soft seamless warm-porcelain valley vapor veil (strict zero alpha top/bottom) | Procedurally generated via `tools/process_hero_paintings.py` | 1024×320 RGBA WebP | Original project code |
| `fog-frames-sheet.webp` | 8-frame (4×2) advected volumetric mist loop (4-edge feathered cells) | Procedurally generated via `tools/build_vfx_sheets.py` | 2048×384 RGBA WebP | Original project code |
| `ink.webp` | High-resolution organic sumi-e ink horizon mask used in Hero → Projects transition | Generated for this project | 1024×1024 RGBA WebP | Original project artwork |
| `ink-wipe-sheet.webp` | 12-frame (4×3) organic sumi-e ink-bloom sprite sheet (kept in repo as high-res asset) | Procedurally generated via `tools/build_vfx_sheets.py` | 2560×1080 RGBA WebP | Original project code |
| `maple-flutter-sheet.webp` | 16-frame (4×4) 3D tumbling crimson momiji leaf | Rendered in **Blender 5.3** (`tools/blender_vfx_frames.py`), packed via `tools/build_vfx_sheets.py` | 512×512 RGBA WebP | Original 3D render |
| `torii-3d.webp`, `toro-3d.webp` | Archived Blender 5.3 renders (kept in repo, replaced in hero by cohesive `torii-sumie.webp`) | Rendered via `tools/blender_assets.py` | RGBA WebP | Original 3D render |
| `paper-grain.webp` | Seamless 256×256 washi paper fiber texture | Procedurally generated via `tools/process_assets.py` | 256×256 RGBA WebP | Original project code |
| `mark.svg`, `handle.svg`, `print1-4.svg`, `study.svg` | Monogram favicon, slider handle, archival prints | Local original SVG | SVG | Original project artwork |

## Photography & Project Evidence (`site/media/`)

| File | Attribution | License |
| --- | --- | --- |
| `fabric.webp` | [Fabric close up](https://commons.wikimedia.org/wiki/File:Fabric_close_up.jpg) by Mia Gaitanidis (cropped, monochrome — illustrative only, no fake model detections) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `chart.webp`, `stock.webp` | Local captures from [StockAI Terminal](https://github.com/Joshua246-j/MICRO_PROJECT_S5) `demo_server.py` (simulated demo data explicitly disclosed) | Author's project |
| `portrait-cutout.webp`, `portrait.webp` | Joshua Jomon's portrait supplied by the author | Personal asset |
| `certs/*.webp` | Scans of Joshua Jomon's verified certificates (17 originals) | Personal archival records |

## Fonts (`site/art/`)

| Font | Source | License |
| --- | --- | --- |
| `anton.ttf` | [Google Fonts — Anton](https://github.com/google/fonts/tree/main/ofl/anton) | SIL Open Font License 1.1 (`site/art/OFL.txt`) |
| `dm-sans.woff2` | Google Fonts — DM Sans (self-hosted) | SIL Open Font License 1.1 |
| `ibm-plex-mono-400.woff2`, `ibm-plex-mono-500.woff2` | Google Fonts — IBM Plex Mono (self-hosted) | SIL Open Font License 1.1 |

## Libraries (`site/vendor/`)

| Package | Version | Purpose | License |
| --- | --- | --- | --- |
| `gsap.min.js`, `ScrollTrigger.min.js`, `DrawSVGPlugin.min.js` | `3.15.1` | Primary timeline & scroll-scrub orchestration | [GSAP Standard License](https://gsap.com/standard-license/) (no-charge for personal portfolios) |

## Audio (`site/js/sound.js`)

Zero external audio files downloaded. All sound effects are synthesized on demand in the browser via the Web Audio API strictly after explicit user interaction (default muted):

- **Mountain wind ambience** — bandpass-filtered noise loop with slow LFO breathing and scroll-velocity swell.
- **Pine/foliage rustle** — high-pass filtered subtle air texture responding to wind gusts.
- **Distant temple bell** — multi-partial harmonic sine synthesis triggered sparingly while sound is active.
- **Calligraphic dry-brush strokes** — shaped noise-burst sweeps synchronized directly to the `JOSHUA` and `JOMON` brush-reveal animations.
- **Hanko seal stamp** — muffled wood/ink thump + micro contact tick synchronized to the `JJ` seal stamp.
- **UI feedback** — restrained Hirajoshi pentatonic plucks and wooden clacks on navigation, filters, and certificate viewer transitions.
