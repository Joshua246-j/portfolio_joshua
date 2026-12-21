# Changelog

## v6 — Multi-Layer Seamless Art Integration, Scroll Choreography & Synchronized Audio

### Fixed
- **Crimson sun horizontal slice bug**: Converted `mountains1862.webp` and `mountains640.webp` from opaque RGB (cream sky box) to true transparent RGBA, completely eliminating the horizontal cut across the red sun on 768px tablet, 1440px desktop, and during scroll dolly transitions.
- **Traveller / scarf seam & shadow-fold slit**: Re-segmented `traveller1024.webp` so the scarf root tucks seamlessly *behind* `traveller-body.webp`'s opaque wrapped collar (`z-index: 1` behind `z-index: 2`), patched 1,378 interior shadow-fold pixels directly from the source artwork, and eliminated floating grey hair wisps near the neck.
- **Fog ribbon vertical box seams**: Feathered all four edges of every frame inside `fog-frames-sheet.webp` (upgraded to 2048×384 RGBA) to strict zero alpha.
- **Blurry stretched ink-wipe transition**: Replaced the stepped 640×360 sprite-sheet jump with a smooth, crisp full-resolution `ink.webp` (1024×1024) sumi-e horizon flood transition scrubbed directly by native scroll.
- **Mobile & portrait art direction**: Grounded the Torii gate and distant pagoda firmly inside forested mountain slopes on 390px and 360px phones (no floating architecture), eliminated the `JJ` seal overlap with `JOMON`, and ensured ≥44×44px touch targets on the mobile sound toggle.
- **Scroll choreography**: Faded `.hero-caption` cleanly early (`p: 0.04–0.20`) before dark silhouettes cross behind it, and parted `JOSHUA`/`JOMON` outward and upward ahead of the rising samurai.

### Added
- **Upper-sky sumi-e cloud layer** (`site/art/clouds-far.webp`, 1600×360 RGBA, 26 KB) slowly drifting behind the crimson sun.
- **Rotating watercolor solar halo** (`site/art/sun-halo.webp`, 768×768 RGBA, 39 KB) delivering soft crimson atmospheric glow behind `crimson-sun.webp`.
- **Warm sun rim-light catch** inside the WebGL cloth vertex shader (`site/js/scarf.js`) matching the crimson sun behind the traveller.
- **Synchronized ink-droplet bursts** (`window.CrimsonAtmosphere.brushBurst`) spawned on Canvas 2D directly along the active `JOSHUA JOMON` brush reveal and `JJ` seal stamp.
- **Expanded synchronized Web Audio engine** (`site/js/sound.js`) with LFO-breathing mountain wind, subtle foliage rustle, ultra-sparse distant temple bell, scroll-gust wind swelling, shaped dry-brush stroke sweeps, and muffled hanko seal stamp audio (strictly default muted).
- **Playwright QA suite** (`tools/verify_v6.cjs`) verifying all 5 target viewports (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`).

### Upgraded
- `site/art/ink-wipe-sheet.webp` upgraded from 1536×648 to 2560×1080 RGBA.
- `site/art/fog-frames-sheet.webp` upgraded from 1536×288 to 2048×384 RGBA with 4-edge cell feathering.
- Adaptive particle density scaling in `site/js/atmosphere.js` based on viewport width and `navigator.hardwareConcurrency`.
