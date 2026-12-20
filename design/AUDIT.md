# Local UI checkpoint · 20 December 2026

The workspace initially contained only basic_references with seven JPEGs. Git reported no repository. No manifest, lockfile, README, routes, framework, installed project packages, baseline homepage, tests or build and lint commands existed. No original files changed. Windows PowerShell, Node 22.23.2, npm 10.9.8, Python 3.12, bundled Playwright 1.62.1 and local Google Chrome 159.0.8154.108 were exercised. Global npm list showed jshint 2.13.6, omniroute 3.8.48, pnpm 11.10.0, ts-node 10.9.2 and TypeScript 7.0.2. No reliable session model identifier was exposed.

Web research, shell, local file inspection, bundled Word parsing, GitHub public reads and Chrome worked. Figma identity responded with a Starter View seat. Write access untested. GitHub connector, image generation and computer-use surfaces were listed but unused. No dedicated Chrome DevTools or Playwright MCP was exposed. No new account, OAuth grant, global tool, remote design, paid action, settings change or deployment.

## Tool matrix

Official sources checked 20 December 2026 across all rows. Commands are optional references only. No package install required for this proof. “Docs” means upstream reviewed, runtime untested.

|Tool and official source|Exact job|Free terms / limits|Optional setup|Access|Evidence and decision|
|---|---|---|---|---|---|
|[CSS](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations) + [SVG](https://developer.mozilla.org/en-US/docs/Web/SVG)|Layout, crop, thread|Browser APIs|None|None|Tested static in Chrome. Use. Gate scroll timelines with @supports and leave the base layout visible.|
|[WAAPI](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API)|Small cancellable transitions|Browser API|None|None|Docs. Check Element.animate before using. Retain native controls.|
|[GSAP](https://github.com/greensock/GSAP) + [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)|Coordinate a later multi-stage reveal|Free plugins under GSAP terms, no redistribution as a competing tool|npm install gsap|None locally|Upstream and installation docs checked. Plugin page challenged the browser. Defer until justified.|
|[Motion](https://motion.dev/docs/quick-start)|Alternative UI transitions|MIT core, exclude premium extras|npm install motion|None|Docs. Skip duplicate animation runtime.|
|[Lenis](https://github.com/darkroomengineering/lenis)|Scroll interpolation|MIT|npm install lenis|None|Docs. Skip to preserve native scroll.|
|[Three.js](https://github.com/mrdoob/three.js)|One real-time scene|MIT|npm install three|None|Upstream checked. No scene needed.|
|[React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/installation)|React scene renderer|MIT, compatible React versions required|npm install three @react-three/fiber in React project|None|Docs. No React here.|
|[PixiJS](https://pixijs.com/8.x/guides/getting-started/quick-start)|GPU 2D compositing|MIT|npm install pixi.js|None|Docs. Skip for a static cutout.|
|[Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp)|Performance traces|Apache 2.0, local Chrome required|npx chrome-devtools-mcp@latest|No key for local use|Docs. Skip connection. Use Chrome Performance panel if needed.|
|[Playwright](https://playwright.dev/docs/trace-viewer) / [MCP](https://github.com/microsoft/playwright-mcp)|Screenshots, touch, keyboard, browser tests|Apache 2.0|Bundled library or npx @playwright/mcp@latest|None locally|Library tested, MCP untested. Use library with installed Chrome. Action trace differs from a performance trace.|
|[Penpot](https://penpot.app/pricing)|Shared design handoff|Free hosted plan with storage limits|Hosted web editor|Account for cloud editing|Docs. Skip cloud.|
|[Figma](https://www.figma.com/pricing/)|Editable frames|Starter limited by seat and product quotas|Existing connector|Existing identity only|Connected, read tested. Keep local per decision.|
|[Blender](https://github.com/blender/blender)|Model an original object|GPL, asset rights separate|Optional desktop installer|None locally|Upstream checked, executable absent from PATH. Skip.|
|[Remotion](https://www.remotion.dev/license)|Render a future reel only|Free for individuals and companies up to three people|npx create-video@latest|No cloud credentials for eligible local use|Docs. No reel or rendering skills required.|

## Verification and files

From the workspace run `python -m http.server 4173 --bind 127.0.0.1 --directory design` then open http://127.0.0.1:4173/. Alternatively open design/index.html directly. Open design/review/board.html directly from disk so its sibling reference directory is available. The server intentionally serves only design.

- design/index.html, style.css, resume.html and lumenwood.html are a disposable static proof. assets holds the original extracted photo, Anton with OFL and two original game captures. RESEARCH.md contains source links and rationale. review holds the board and screenshots.
- .agents/skills/portfolio-review/SKILL.md is workspace-local. The supplied validator could not import PyYAML. No global package was added.
- Headless Chrome on Windows, default CPU and network settings, no throttling. Homepage widths 320, 390, 600, 768, 1024, 1440 showed no horizontal overflow. Requested viewports 390×844, 768×1024 and 1440×900. JavaScript disabled and reduced motion requested. Keyboard Tab showed focus and Enter operated a disclosure. Touch emulation with scripting enabled confirmed Work and Research scope. Separate page checks confirmed both 1280px captures, back links, résumé navigation and no overflow at the three widths. The homepage requested zero bridge files after revision. Public repository data was read. LinkedIn destination and mail delivery untested.
- review/first-*.png, second-*.png and final-*.png are matching iterations, not a pre-existing website. First capture included a missing phone portrait and a line across the face. Second changed loading and geometry. Final refined the silhouette and checked internal navigation. page-*.png contains full pages. paper-* and catalog-* are hero alternatives. The first phone image is a capture observation, not a proven browser defect.
- No real device, Safari, Firefox, screen reader, complete WCAG audit, trace, FPS, layout-shift or stutter measurements. No effect implemented, so an on/off comparison would be misleading. No motion storyboard or implementation plan until UI approval. No production integration until an actual project is supplied or initialized.

