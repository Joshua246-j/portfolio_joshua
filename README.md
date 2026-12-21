# Joshua Jomon · Portfolio

A static portfolio for Joshua Jomon. The site lives in [`site/`](site/), uses native HTML and CSS, and serves its motion and interactions from local JavaScript. There is no backend or runtime API dependency.

## Run locally

Use Node 22 and npm:

```sh
npm ci
npm start
```

Open `http://127.0.0.1:4181`. Run `npm test` for responsive, navigation, touch, keyboard, image, document-viewer, download, reduced-motion, and no-JavaScript checks. The test script uses an installed copy of Google Chrome and writes viewport captures to `review/`.

## Deploy with Vercel

Import this repository in Vercel and set the project root directory to `site`. The site is static, so no build command or output directory is required. [`site/vercel.json`](site/vercel.json) supplies response headers and cache rules. `.vercelignore` excludes unused demo videos from the deployment bundle.

## Project structure

- `site/index.html` contains the portfolio content and semantic links.
- `site/css/` contains the page layout, responsive styles, and motion art direction.
- `site/js/` contains the native-scroll choreography, chapter transitions, atmosphere, scarf canvas, and accessible controls.
- `site/art/` and `site/media/` contain the optimized images, fonts, project evidence, and résumé served by the page.
- `tools/` contains the local server, browser checks, and authoring utilities.

StockAI's public demo uses simulated market data. FabricVision's image is illustrative and does not represent model output.
