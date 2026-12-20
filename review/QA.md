# Verification · 20 December 2026

[Motion preview](scroll.webp) · [Desktop](home-1440.jpg) · [Phone](home-390.jpg) · [Tablet](home-768.jpg) · [Chapter layouts](chapters.jpg) · [Compact layouts](small.jpg)

The animated preview is a sequence of actual browser screenshots with edited timing and cuts between sections. It is not real-time performance evidence.

## Visual passes

1. The first landscape put mountain detail under the role and the hem against the project action. A lower mist layer, revised phone crop and solid action background separate these elements.
2. A hard-edged polygon left a black interval. The replacement uses a procedural alpha texture and begins the project entrance during the wipe. See [intermediate frames](transition.jpg) and [phone sequence](mobile-sequence.jpg).
3. Compare [earlier chapter layouts](before-chapters.jpg) and [new layouts](chapters.jpg). A custom portrait silhouette replaces the rectangle, a print series identifies the courses, and the closing landscape recalls the opening. The gallery and bridge remain user controlled.
4. Corrected the logo accessible name and added a local favicon after a Lighthouse run. Retested the formatted sources and PDF.

Subjective design review, separate from measurements: originality 17/20 for the linked landscape and textile motif, hero 18/20 for the title and hat silhouette, motion 17/20 for the reversible wipe and depth, typography 9/10 for the poster hierarchy, cutouts 8/10 for the manual portrait edge, mobile 9/10 for the independent crop, recruiter access 4/5 for direct access with incomplete project evidence, performance and accessibility 4/5 for Chrome results without device coverage. Total 86/100. The largest remaining content gaps are the missing model outputs and original course scans.

## Measured checks

- Windows, installed Chrome 159.0.8154.108, Playwright 1.62.1, headless. All requested widths and heights were captured. No horizontal document overflow at 320×700, 360×800, 390×844, 430×932, 768×1024, 1024×1366, 1366×768, 1440×900, 1920×1080 and 2560×1440. Orientation resize also checked at 844×390.
- Verified 0, 10, 25, 40, 50, 65, 75, 90 and 100% opening positions in both directions by returning to the top after the forward captures. Each width has its own home screenshot. Chrome touch emulation advanced the course gallery from 01 to 02. Mouse drag, keyboard Home/Right/Enter/Escape, range keys, gallery buttons, menu navigation and StockAI swap were exercised. PDF download matched the public one-page file byte for byte. The rendered page is in resume-1.png.
- Disabled JS leaves all four articles and navigation available. Reduced motion removes the sticky track. With GSAP and the traveller blocked and font delivery delayed, the project link, menu, About, Contact and Home worked. axe-core 4.14.1 reported no violations in the tested mobile home state. This does not certify every state or assistive technology.
- [Lighthouse 13.9.1](lighthouse.json), mobile simulation on loopback: performance 96, accessibility 100, best practices 100, SEO 100. LCP 2.1 s, CLS 0, total blocking time 70 ms. No field INP.
- [Timing summary](performance.json) and filtered DevTools event traces for [normal](no-preference.json.gz) and [reduced](reduce.json.gz) motion. Both runs used an unthrottled 1440×900 browser with the same 3.8-second, 1300px out-and-back scroll. Both averaged 60 requestAnimationFrame callbacks/s with no intervals above 50 ms. The tracks differ in page geometry. Callback cadence is not a GPU presentation measurement. No real-phone, Safari, Firefox, physical trackpad, screen-reader, email delivery or production-network tests. The clipboard handler includes a manual-copy fallback. No external messages sent.
