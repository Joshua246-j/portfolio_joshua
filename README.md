# Crimson Ink · Joshua Jomon

A local, static portfolio with a layered illustration, reversible scroll sequences and accessible native links. Open [the site](site/index.html) directly, or run `npm start` with Node from this folder and visit [localhost](http://127.0.0.1:4181). No login, keys, build service, backend or global installation required. The local server binds only to loopback. Only **site/** belongs in a future static deployment.

## Folder map

- **site/index.html** contains all five sections and the actual copy. Native disclosures, links, the image pair, résumé and course text are present before scripts load.
- **site/art/** has independent WebP layers, vector prints, font, ink alpha mask and favicon. **site/media/** has the real project images, textile study and portrait. **site/vendor/** contains pinned GSAP and ScrollTrigger distribution files with license headers.
- **site/css/** separates typography and navigation, hero landscape, exhibition layout and art direction for each chapter.
- **site/js/motion.js** maps native scroll progress to the landscape, title and wash. **chapters.js** coordinates GSAP ScrollTrigger with individual chapters and the two-screen market viewer. **controls.js** owns navigation, comparison, gallery, dialog and copy-email behavior.
- **tools/** contains the preview server, QA, measurements, artwork generators, résumé source and alternative design renderers. **review/** holds screenshots, an animated contact sheet and local results. The earlier **design/** proof and **basic_references/** remain separate and unchanged.
- [Art, motion and sources](review/DIRECTION.md) · [Test report](review/QA.md) · [Public résumé](site/Joshua-Jomon.pdf)

## Reproduce

The release already includes browser dependencies. For development use `npm ci` with Node 22 and npm. Run `npm run vendor` after an intentional GSAP update. Start the server in one terminal. Run `npm test` and `npm run profile` in another. Tests use local Google Chrome via Playwright. No browser is downloaded by the website. `node tools/concepts.cjs` regenerates the three studies. `node tools/prints.cjs` regenerates the course prints. The optional ink generator uses Sharp from the authoring environment, which is unnecessary for serving and testing the shipped files.

To update the PDF, print tools/resume.html to A4 with CSS page sizing, background graphics enabled and browser headers/footers off. Check the single page and all public details before replacing site/Joshua-Jomon.pdf. Keep source documents and personal paths out of the release.

## Content still needed

Supply an aligned FabricVision input and real model output before implementing a result comparison. Replace course records with authorized scans if available. Confirm SafeWell-360 specifications, personal responsibilities on Lumenwood and public redistribution permissions for project captures. The game comparison shows two independent camera positions. The StockAI demo uses simulated data. No contact form, analytics or external deployment is configured.
