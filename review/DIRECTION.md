# Crimson Ink · 20 December 2026

[Compare the three renders](concepts.jpg) · [Desktop sequence](sequence.jpg) · [Phone sequence](mobile-sequence.jpg) · [Chapter sheet](chapters.jpg)

## Selection

**White Mountain** has the strongest relationship between name, landscape and camera movement. The hat crosses the space between words. The sun remains legible as the two words separate. On phones a stacked title frees a vertical path for the figure. **Black Wind** uses an oblique tear and reversed type with heavier contrast. The angle takes space away from the name on phones. **Editorial Ink** has a quieter page and a radically closer crop. It loses the traveller’s hat, the strongest identifying shape. These are actual browser studies of one original art set.

## Research

The [original audit](../design/RESEARCH.md) documents all seven supplied stills and twenty earlier sources. New source checks below are editorial and collection research, with adaptations proposed for this site. No third-party footage or site artwork republished. A live interaction was not independently tested on every source.

- [Taiki Sato](https://www.cssdesignawards.com/sites/taiki-sato-portfolio/47378/) · CSSDA Website of the Day, 4 May 2025. Use the independent art director’s portfolio as a reference for a concise hierarchy. Keep direct project access on narrow screens.
- [Yurumaru](https://cssdesignawards.com/sites/yurumaru/48815/) · CSSDA Website of the Day, 6 February 2026. The award description ties movement to the idea of unwinding. Here the garment expands into an ink edge. Shorten the distance on phones to avoid trapping the visitor.
- [Stefan Vitasović](https://tympanus.net/codrops/2025/03/05/case-study-stefan-vitasovic-portfolio-2025/) · offset Swiss print grid and negative space. Use oversized indices behind chapter text. Avoid a continuous shader surface.
- [Scroll-driven cube gallery](https://tympanus.net/codrops/2026/05/26/building-a-scroll-driven-3d-cube-gallery-in-webflow-with-gsap/) · separate the media from the underlying content. A shallow perspective rail retains readable course names when the camera is still. Native snap avoids a second vertical scroll controller.
- [Hoverstat.es](https://www.hoverstat.es/) and [Land-book](https://land-book.com/) were discovery sources. No award inference or copied layouts.

### Additional visual sources from The Met

- [Bokushō Shūshō - Splashed-Ink Landscape](https://www.metmuseum.org/art/collection/search/53228?searchField=All) · Keep a broken wash boundary. Bake the noise once to avoid a costly per-frame filter.
- [Attributed to Kano Chōkichi - Landscape of the Four Seasons](https://www.metmuseum.org/art/collection/search/39663) · Use the valley as breathing room between changing scales.
- [Unkoku Tōgan - Landscape of the Four Seasons](https://www.metmuseum.org/art/collection/search/53240) · Treat mountain planes as differently paced layers.
- [Rai San’yō - Autumn Landscape](https://www.metmuseum.org/art/collection/search/929175) · Reserve red for a small set of botanical forms.
- [Hirai Baisen 平井楳仙 - Secluded Hermitage](https://www.metmuseum.org/art/collection/search/853337) · Leave the person isolated against mist.
- [Painting by Ike no Taiga - Autumn Landscape](https://www.metmuseum.org/art/collection/search/897121) · Separate dense corner marks from the quiet paper field.

## Motion storyboard

|Chapter / trigger|Start to finish|Phone and fallback|
|---|---|---|
|Arrival|Live type clips open over 1 s, thread draws in 1.15 s, one staggered leaf gust settles within 4.3 s. No input gate.|Stacked name and adjusted crop. Reduced motion shows the complete frame.|
|Opening / 0–35%|Native sticky track of 115svh. Mist and mountain planes separate, sun rises, cloak pushes in. Smoothstep interpolation.|68svh on phones. Camera scale peaks at 1.24 instead of 1.42. Short landscape screens skip the sticky track.|
|35–70%|Words move in opposing directions. A deterministic rough alpha edge expands out from the cloak and rotates from −26° toward −6°.|The same mask stretches vertically. No shader or scroll lock.|
|70–100%|The work index rises through the black field. A red rule begins the first plate. Reverse scroll reconstructs the original scene.|Static pages flow directly from introduction into work.|
|Project figures enter the viewport|ScrollTrigger maps the approach to heading crops, editorial numbers and a reading rule. Fabric magnification and a scan line, StockAI image switch with retrieval stages, bridge aperture and manual comparison, rotating schematic.|Sticky media becomes in-flow below 851px. Use snap, buttons and the native range input. Direct image links remain available.|
|About / top crosses 98% to 8%|A diagonal opening reveals the monochrome portrait, initials and independent red disk. Line crosses the lower crop.|Completes at 23% on compact displays. Static cutout for reduced motion.|
|Courses / top crosses viewport to 16%|The heading settles above a tilted archive. Horizontal offset determines rotation and scale. Selecting a record opens a native dialog.|Touch momentum, arrow controls, mouse dragging, arrow keys, Escape and a list. Reduced motion removes perspective.|
|Contact / entry to bottom|The sun rises, the traveller enters and two lines of type close around an underline.|Shorter title and a bottom action row. Static composition when motion is disabled.|

## Artwork, attribution and tools

- Generated for this project with built-in Imagegen: mountains, traveller and maple. Sharp encoded the WebP variants. The traveller is an original fictional figure, not a depiction of Joshua. His real photo in About comes from the supplied résumé. Print geometry, mask generator, logo and SVG studies are local originals.
- [Fabric close up](https://commons.wikimedia.org/wiki/File:Fabric_close_up.jpg), Mia Gaitanidis, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The resized WebP and monochrome presentation remain under that license. No actual detection data.
- [StockAI](https://github.com/Joshua246-j/MICRO_PROJECT_S5) screenshots were captured locally using demo_server.py with external requests blocked. [Lumenwood](https://github.com/Joshua246-j/fantasygame/tree/HEAD/evidence/baseline/screenshots) frames 08 and 09 are from the Godot baseline. SafeWell geometry is illustrative. No certificate replicas.
- [Anton](https://github.com/google/fonts/tree/main/ofl/anton) uses the included SIL OFL. System Arial and Courier New fallbacks. [GSAP and ScrollTrigger](https://gsap.com/standard-license/) 3.15.1 are locally vendored under the standard no-charge license. Native Web Animations, CSS, SVG and HTML provide other effects.
- [Earlier capability matrix](../design/AUDIT.md) records baseline versions and alternatives. This phase added local npm GSAP and Playwright, used bundled Sharp, installed temporary audit-only Lighthouse and axe-core outside the project, and ran Chrome. No API keys or new sign-ins. No Figma writes per the local-only choice. No Three.js, Lenis or GPU renderer was needed. Blender, Inkscape, GIMP, Krita, ImageMagick and FFmpeg were not found on PATH. Additional cloud editors, browser engines and unused frameworks were not exercised.
