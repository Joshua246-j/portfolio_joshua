// Unified Cinematic Camera Engine:
// 1. Movie-trailer inward camera dolly across all 12 depth planes on initial load.
// 2. Refresh-rate-independent (dt-damped) native scroll choreography & mouse 3D parallax.
// 3. True scroll-scrubbed Sumi-e Ink Splash transition (Hero -> About) using real ink.webp.
// 4. About portrait 3D depth parallax, subtle magnetic CTAs & chapter scroll cues.
// Preserves native scroll, semantic links, reduced-motion, and no-JS content.
(() => {
  const $ = (s) => document.querySelector(s);
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (max-height: 559px)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  const hero = $('.opening');
  const scene = $('.scene');
  const camRig = $('.cam-rig');
  const cinemaTop = $('.cinema-bar.top');
  const cinemaBot = $('.cinema-bar.bottom');
  const inkWipeCanvas = $('#hero-ink-wipe');
  const heroWash = $('#hero-wash');

  const [
    cloudsFar,
    peaksFar,
    topoLines,
    range,
    forestMid,
    fgSusuki,
    pineLeft,
    mistFar,
    mistNear,
    sun,
    sunHalo,
    torii,
    pagoda,
    subject,
    maple,
    thread,
    heroCaption,
    seal,
    jpNote,
    wordStage,
    filmFrame,
  ] = [
    '.clouds-far',
    '.peaks-far',
    '.topo-lines',
    '.range',
    '.forest-mid',
    '.fg-susuki',
    '.pine-left',
    '.mist-far',
    '.mist-near',
    '.sun',
    '.sun-halo',
    '.torii-sumie',
    '.pagoda',
    '.traveller',
    '.maple',
    '.thread',
    '.hero-caption',
    '.seal',
    '.hero-jp',
    '.wordmark-stage',
    '.film-frame',
  ].map($);
  const wordJoshua = $('.word-joshua');
  const wordJomon = $('.word-jomon');
  const fabric = $('#fabric');
  const stock = $('#stock');
  const contact = $('#contact');

  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  function ease(n, from, to) {
    const v = clamp((n - from) / (to - from));
    return v * v * (3 - 2 * v);
  }
  function outQuint(t) {
    return 1 - Math.pow(1 - clamp(t), 5);
  }
  function outCubic(t) {
    return 1 - Math.pow(1 - clamp(t), 3);
  }
  function move(node, x, y, zoom = 1, turn = 0, rx = 0, ry = 0) {
    if (!node) return;
    if (rx || ry) {
      node.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${turn.toFixed(2)}deg) scale(${zoom.toFixed(3)})`;
    } else {
      node.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) rotate(${turn.toFixed(2)}deg) scale(${zoom.toFixed(3)})`;
    }
  }

  // --- SCROLL-SCRUBBED REAL SUMI-E INK SPLASH TRANSITION (Hero -> About) ---
  // Uses pre-tinted copies of the real 1024×1024 painted art/ink.webp silhouette so
  // both the dark ink wash, vermilion accent, and warm-paper reveal have genuine
  // organic brush edges — zero geometric circles, zero loading-spinner rings!
  const inkImg = new Image();
  inkImg.decoding = 'async';
  let inkImgReady = false;
  let paperInkSprite = null;
  let redInkSprite = null;

  function makeTintedInk(src, color, size = 640) {
    const oc = document.createElement('canvas');
    oc.width = size;
    oc.height = size;
    const octx = oc.getContext('2d');
    octx.drawImage(src, 0, 0, size, size);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = color;
    octx.fillRect(0, 0, size, size);
    octx.globalCompositeOperation = 'source-over';
    return oc;
  }

  inkImg.onload = () => {
    paperInkSprite = makeTintedInk(inkImg, '#f5f4f0', 640);
    redInkSprite = makeTintedInk(inkImg, '#d71932', 512);
    inkImgReady = true;
    lastWipeP = -1;
    schedule();
  };
  inkImg.src = 'art/ink.webp';

  const inkCtx = inkWipeCanvas ? inkWipeCanvas.getContext('2d') : null;
  let lastWipeP = -1;

  // Hand-scattered organic ink splatter clusters drifting off the diagonal brush wave
  const wipeDrops = Array.from({ length: 28 }, (_, i) => {
    const s1 = Math.sin(i * 91.73 + 11.3) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 47.21 + 29.9) * 43758.5453;
    const r2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 19.67 + 71.1) * 43758.5453;
    const r3 = s3 - Math.floor(s3);
    return {
      // Scatter asymmetrically along the lower-left -> upper-right ink sweep
      bx: 0.08 + r1 * 0.84,
      by: 0.78 - r1 * 0.56 + (r2 - 0.5) * 0.34,
      dx: (r2 - 0.38) * 0.09,
      dy: -0.06 - r3 * 0.12,
      r: 1.8 + Math.pow(r3, 2.1) * 8.5,
      start: 0.06 + r1 * 0.36,
      crimson: i % 4 === 0,
    };
  });

  // Asymmetric organic brush blotches painting diagonally from bottom valley upward
  const inkLobes = [
    { x: 0.24, y: 0.78, rot: -0.35, scale: 0.92, start: 0.0, span: 0.58 },
    { x: 0.62, y: 0.72, rot: 0.85, scale: 1.0, start: 0.05, span: 0.58 },
    { x: 0.44, y: 0.50, rot: 1.75, scale: 1.06, start: 0.14, span: 0.58 },
    { x: 0.84, y: 0.38, rot: -1.15, scale: 0.92, start: 0.2, span: 0.56 },
    { x: 0.16, y: 0.32, rot: 2.45, scale: 0.9, start: 0.24, span: 0.54 },
  ];

  // Matching organic ragged warm-paper reveal stamps (uses real ink.webp silhouette!)
  const paperLobes = [
    { x: 0.48, y: 0.58, rot: 0.4, scale: 1.08, start: 0.38, span: 0.54 },
    { x: 0.18, y: 0.68, rot: -0.9, scale: 0.95, start: 0.44, span: 0.50 },
    { x: 0.82, y: 0.62, rot: 1.35, scale: 0.98, start: 0.46, span: 0.50 },
    { x: 0.32, y: 0.24, rot: 2.1, scale: 0.96, start: 0.52, span: 0.46 },
    { x: 0.76, y: 0.22, rot: -1.7, scale: 1.02, start: 0.54, span: 0.46 },
  ];

  function drawInkSplashWipe(p) {
    if (!inkWipeCanvas || !inkCtx) return;
    const wipeP = clamp((p - 0.36) / 0.62);
    if (Math.abs(wipeP - lastWipeP) < 0.001) return;
    lastWipeP = wipeP;

    const cw = inkWipeCanvas.clientWidth || innerWidth;
    const ch = inkWipeCanvas.clientHeight || innerHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const tw = Math.round(cw * dpr);
    const th = Math.round(ch * dpr);
    if (inkWipeCanvas.width !== tw || inkWipeCanvas.height !== th) {
      inkWipeCanvas.width = tw;
      inkWipeCanvas.height = th;
    }

    inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    inkCtx.clearRect(0, 0, cw, ch);
    if (wipeP <= 0.002) {
      inkWipeCanvas.style.opacity = '0';
      return;
    }
    inkWipeCanvas.style.opacity = '1';

    const maxDim = Math.hypot(cw, ch);
    // Gentle atmospheric sumi-e ink veil keeps layers evocative, never harsh flat black
    const darkAlpha = ease(wipeP, 0.0, 0.26) * (1 - ease(wipeP, 0.78, 0.98));

    if (darkAlpha > 0.01) {
      // 1. Soft translucent vermilion ink bleed hugging the advancing dark edge
      if (inkImgReady && redInkSprite) {
        inkCtx.save();
        inkCtx.globalAlpha = darkAlpha * 0.28;
        for (let i = 0; i < 3; i++) {
          const lobe = inkLobes[i];
          const lp = outCubic((wipeP - lobe.start + 0.04) / lobe.span);
          if (lp <= 0) continue;
          const size = maxDim * (0.24 + lp * 0.96) * lobe.scale;
          inkCtx.save();
          inkCtx.translate((lobe.x + 0.025) * cw, (lobe.y - 0.03) * ch);
          inkCtx.rotate(lobe.rot + 0.14);
          inkCtx.drawImage(redInkSprite, -size * 0.5, -size * 0.5, size, size);
          inkCtx.restore();
        }
        inkCtx.restore();
      }

      // 2. Layered organic sumi-e ink blotches (using real ink.webp texture)
      inkCtx.save();
      inkCtx.globalAlpha = Math.min(0.88, darkAlpha * 0.88);
      for (const lobe of inkLobes) {
        const lp = outCubic((wipeP - lobe.start) / lobe.span);
        if (lp <= 0) continue;
        const size = maxDim * (0.22 + lp * 0.92) * lobe.scale;
        inkCtx.save();
        inkCtx.translate(lobe.x * cw, lobe.y * ch);
        inkCtx.rotate(lobe.rot + lp * 0.08);
        if (inkImgReady) {
          inkCtx.drawImage(inkImg, -size * 0.5, -size * 0.5, size, size);
        } else {
          inkCtx.fillStyle = '#0f0f0e';
          inkCtx.beginPath();
          inkCtx.arc(0, 0, size * 0.36, 0, Math.PI * 2);
          inkCtx.fill();
        }
        inkCtx.restore();
      }
      inkCtx.restore();

      // 3. Delicate scattered organic ink flecks off the diagonal wave edge
      inkCtx.save();
      for (const d of wipeDrops) {
        const dp = outCubic((wipeP - d.start) / 0.48);
        if (dp <= 0) continue;
        const fade = 1 - ease(wipeP, 0.58, 0.94);
        if (fade <= 0.01) continue;
        const dx = (d.bx + d.dx * dp) * cw;
        const dy = (d.by + d.dy * dp) * ch;
        const rr = d.r * (0.55 + 0.45 * dp);
        inkCtx.globalAlpha = (d.crimson ? 0.72 : 0.62) * fade * Math.min(1, dp * 2);
        inkCtx.fillStyle = d.crimson ? '#d71932' : '#111110';
        inkCtx.beginPath();
        inkCtx.arc(dx, dy, rr, 0, Math.PI * 2);
        inkCtx.fill();
      }
      inkCtx.restore();
    }

    // 4. Organic ragged warm rice-paper (#f5f4f0) blooming directly through the ink!
    if (wipeP > 0.36) {
      inkCtx.save();
      for (const lobe of paperLobes) {
        const lp = outCubic((wipeP - lobe.start) / lobe.span);
        if (lp <= 0) continue;
        const size = maxDim * (0.24 + lp * 1.16) * lobe.scale;
        inkCtx.save();
        inkCtx.globalAlpha = Math.min(1, lp * 1.25);
        inkCtx.translate(lobe.x * cw, lobe.y * ch);
        inkCtx.rotate(lobe.rot - lp * 0.06);
        if (inkImgReady && paperInkSprite) {
          inkCtx.drawImage(paperInkSprite, -size * 0.5, -size * 0.5, size, size);
        } else {
          inkCtx.fillStyle = '#f5f4f0';
          inkCtx.beginPath();
          inkCtx.arc(0, 0, size * 0.44, 0, Math.PI * 2);
          inkCtx.fill();
        }
        inkCtx.restore();
      }
      inkCtx.restore();
    }

    // 5. Final silk blend directly into exact #f5f4f0 so #about joins seamlessly
    if (wipeP > 0.78) {
      inkCtx.save();
      inkCtx.globalAlpha = ease(wipeP, 0.78, 0.99);
      inkCtx.fillStyle = '#f5f4f0';
      inkCtx.fillRect(0, 0, cw, ch);
      inkCtx.restore();
    }
  }

  // --- UNIFIED TIMELINE STATE ---
  let rafId = 0;
  let lastNow = performance.now();
  let smoothP = -1;
  let ptrX = 0,
    ptrY = 0,
    tPtrX = 0,
    tPtrY = 0;

  // Movie-trailer inward camera pan timeline (runs immediately on initial load if at top)
  const INTRO_DUR = 1.5; // seconds
  let introActive = scrollY < 60 && !reduce.matches;
  let introElapsed = 0;
  if (introActive) {
    html.classList.add('intro-dolly');
  }

  function paint(now) {
    rafId = 0;
    if (reduce.matches || !hero || !scene) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    const vh = innerHeight;
    const mobile = innerWidth <= 760;
    const rawP = clamp(
      -hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - scene.offsetHeight),
    );

    // Cancel remaining intro blur/bars smoothly if user scrolls right away
    if (rawP > 0.04 && introActive) {
      introElapsed = INTRO_DUR;
    }

    // Advance inward camera dolly timeline
    let introK = 1; // 0 = wide pulled-back trailer frame, 1 = settled hero composition
    if (introActive) {
      introElapsed = Math.min(INTRO_DUR, introElapsed + dt);
      introK = outQuint(introElapsed / INTRO_DUR);
      if (introElapsed >= INTRO_DUR) {
        introActive = false;
        html.classList.remove('intro-dolly');
        if (pineLeft) pineLeft.style.filter = '';
        if (maple) maple.style.filter = '';
        if (fgSusuki) fgSusuki.style.filter = '';
      }
    }
    const invIntro = 1 - introK; // 1 -> 0

    // Refresh-rate-independent smooth scroll damping (identical speed on 60/120/144Hz!)
    if (smoothP < 0 || mobile) {
      smoothP = rawP;
    } else {
      const pLerp = 1 - Math.exp(-12.5 * dt);
      smoothP += (rawP - smoothP) * pLerp;
      if (Math.abs(rawP - smoothP) < 0.0005) smoothP = rawP;
    }
    const p = smoothP;

    // Smooth mouse parallax damping (dt-independent)
    const ptrLerp = 1 - Math.exp(-6.5 * dt);
    ptrX += (tPtrX - ptrX) * ptrLerp;
    ptrY += (tPtrY - ptrY) * ptrLerp;

    const push = ease(p, 0.03, 0.62);
    const split = ease(p, 0.07, 0.56);
    const px = mobile ? 0 : ptrX;
    const py = mobile ? 0 : ptrY;

    // Movie-trailer letterbox bars parting gracefully on load
    if (cinemaTop && cinemaBot) {
      const barK = invIntro;
      cinemaTop.style.transform = `translate3d(0, ${(-100 * (1 - barK)).toFixed(2)}%, 0)`;
      cinemaBot.style.transform = `translate3d(0, ${(100 * (1 - barK)).toFixed(2)}%, 0)`;
      cinemaTop.style.opacity = barK > 0.02 ? String(Math.min(1, barK * 1.35)) : '0';
      cinemaBot.style.opacity = barK > 0.02 ? String(Math.min(1, barK * 1.35)) : '0';
    }

    // Subtle overall camera rack-in dolly on initial load
    if (camRig) {
      const rigScale = 1 + invIntro * (mobile ? 0.08 : 0.14);
      const rigY = invIntro * 1.4;
      camRig.style.transform = `translate3d(0, ${rigY.toFixed(2)}%, 0) scale(${rigScale.toFixed(3)})`;
    }

    // Film frame ticks subtly tighten in as camera locks focus
    if (filmFrame) {
      filmFrame.style.opacity = String((0.3 + 0.7 * introK) * (1 - ease(p, 0.35, 0.62)));
      filmFrame.style.transform = `scale(${(1.06 - 0.06 * introK).toFixed(3)})`;
    }

    // Independent multi-plane camera dolly + 3D mouse depth + inward opening sweep
    move(cloudsFar, -5 * p + px * -0.25, -0.5 * p - invIntro * 3, 1.0 + 0.03 * push + invIntro * 0.06);
    move(peaksFar, px * -0.45, -0.8 * p + py * -0.25 + invIntro * 4, 1.0 + 0.05 * push + invIntro * 0.08);
    move(topoLines, px * -0.65, -2.2 * p + py * -0.35 + invIntro * 3, 1.0 + 0.08 * push + invIntro * 0.12);
    move(
      sunHalo,
      px * -1.0,
      -11 * push + py * -0.65 + invIntro * 5,
      1 + 0.15 * push - invIntro * 0.16,
      12 * push - invIntro * 18,
    );
    move(
      sun,
      px * -1.15,
      -13 * push + py * -0.75 + invIntro * 5.5,
      1 + 0.14 * push - invIntro * 0.14,
    );
    move(
      range,
      px * -0.95,
      -1.8 * p + py * -0.5 + invIntro * 5.5,
      1.02 + 0.11 * push + invIntro * 0.14,
    );
    move(
      torii,
      px * -1.4 - 5 * push - invIntro * 4.5,
      -3.2 * push + py * -0.65 + invIntro * 6,
      1 + 0.21 * push + invIntro * 0.18,
    );
    move(
      pagoda,
      px * -1.3 + 4 * push + invIntro * 4.5,
      -3.8 * push + py * -0.75 + invIntro * 6.5,
      1 + 0.17 * push + invIntro * 0.16,
    );
    move(
      mistFar,
      -8 * p + px * 0.95,
      -4.5 * push + invIntro * 4,
      1 + 0.18 * push + invIntro * 0.12,
    );
    move(
      forestMid,
      px * -1.65,
      -2.5 * p + py * -0.75 + invIntro * 8,
      1.01 + 0.17 * push + invIntro * 0.2,
    );
    if (mistNear) {
      move(
        mistNear,
        7 * p + px * 1.5,
        -2 * push + invIntro * 5,
        1 + 0.11 * push + invIntro * 0.18,
      );
    }
    move(
      subject,
      (mobile ? -3 * push : 0) + px * 2.0,
      -3.5 * push + py * 0.85 + invIntro * 12,
      1 + push * (mobile ? 0.18 : 0.29) + invIntro * 0.22,
    );
    move(
      pineLeft,
      -16 * push + px * 2.2 - invIntro * 16,
      -18 * push + py * 0.95 - invIntro * 10,
      1 + 0.34 * push + invIntro * 0.32,
      4 * p - invIntro * 4,
    );
    move(
      maple,
      18 * push + px * 2.5 + invIntro * 18,
      -22 * push + py * 1.05 - invIntro * 10,
      1 + 0.4 * push + invIntro * 0.36,
      -6 * p + invIntro * 4,
    );
    move(
      fgSusuki,
      px * 3.0,
      10 * push + py * 1.15 + invIntro * 16,
      1 + 0.33 * push + invIntro * 0.34,
    );

    // Subtle rack-focus depth-of-field blur settling on outermost foreground branches during intro
    if (introActive && !mobile) {
      const blurPx = (invIntro * 4.2).toFixed(2);
      const val = invIntro > 0.02 ? `blur(${blurPx}px)` : '';
      if (pineLeft) pineLeft.style.filter = val;
      if (maple) maple.style.filter = val;
      if (fgSusuki) fgSusuki.style.filter = val;
    }

    // Subtle 3D perspective tilt on the painted calligraphy wordmark container
    if (wordStage && !mobile) {
      wordStage.style.transform = `translate3d(${(px * -0.4).toFixed(2)}%, ${(py * -0.35).toFixed(2)}%, 0) rotateX(${(-py * 1.4).toFixed(2)}deg) rotateY(${(px * 1.8).toFixed(2)}deg)`;
    }

    if (wordJoshua) {
      const baseY = mobile ? 0 : -6;
      move(
        wordJoshua,
        -split * (mobile ? 18 : 34) + px * -0.55,
        baseY - 18 * push,
        1 + 0.04 * push,
      );
      wordJoshua.style.opacity = String(1 - ease(p, 0.3, 0.56));
    }
    if (wordJomon) {
      const baseX = mobile ? 10 : 0;
      const baseY = mobile ? 0 : 8;
      move(
        wordJomon,
        baseX + split * (mobile ? 18 : 34) + px * -0.55,
        baseY - 18 * push,
        1 + 0.04 * push,
      );
      wordJomon.style.opacity = String(1 - ease(p, 0.3, 0.56));
    }
    if (seal && !seal.classList.contains('seal-animating')) {
      const sealIntro = introActive ? clamp((introElapsed - 0.85) / 0.45) : 1;
      seal.style.opacity = String((1 - ease(p, 0.14, 0.38)) * (0.96 * (introActive ? sealIntro : 1)));
      seal.style.transform = `translate3d(${(-8 * split).toFixed(1)}px, ${(-18 * push).toFixed(1)}px, 0) rotate(${(-4 - 10 * split).toFixed(2)}deg)`;
    }
    if (jpNote) {
      jpNote.style.opacity = String(0.84 * (1 - ease(p, 0.14, 0.36)));
      jpNote.style.transform = `translate3d(${(-10 * split).toFixed(1)}px, ${(-18 * push).toFixed(1)}px, 0)`;
    }
    if (heroWash) {
      // Soft backup wash only if canvas unavailable; canvas carries primary sumi-e splash!
      const dissolve = inkCtx ? ease(p, 0.78, 0.99) : ease(p, 0.42, 0.96);
      heroWash.style.opacity = dissolve.toFixed(3);
      heroWash.style.transform = `translate3d(0, ${((1 - dissolve) * 14).toFixed(2)}%, 0)`;
    }
    // Paint scroll-scrubbed real sumi-e ink splash transition -> About
    drawInkSplashWipe(p);

    if (thread) {
      thread.style.transform = `translateY(${(-22 * push).toFixed(2)}%) scaleY(${(1 - ease(p, 0.42, 0.92)).toFixed(3)})`;
    }
    if (heroCaption) {
      const capFade = 1 - ease(p, 0.03, 0.18);
      const capIntro = introActive ? clamp((introElapsed - 0.35) / 0.55) : 1;
      heroCaption.style.opacity = String(capFade * outCubic(capIntro));
      heroCaption.style.transform = `translate3d(0, ${(invIntro * 18).toFixed(1)}px, 0)`;
      heroCaption.style.visibility = p > 0.22 ? 'hidden' : 'visible';
    }

    // Chapter scroll cues (FabricVision, StockAI RAG flow, Contact line)
    if (fabric) {
      const r = fabric.getBoundingClientRect();
      if (r.top < vh + 80 && r.bottom > -80) {
        const prog = clamp((vh - r.top) / (vh + r.height));
        const rev = ease(prog, 0, 0.14);
        const tex = fabric.querySelector('.textile');
        if (tex) tex.style.clipPath = `inset(0 ${((1 - rev) * 20).toFixed(2)}% 0 0)`;
      }
    }
    if (stock) {
      const r = stock.getBoundingClientRect();
      if (r.top < vh + 80 && r.bottom > -80) {
        const prog = clamp((vh - r.top) / (vh + r.height));
        stock.querySelectorAll('.flow li').forEach((li, n) => {
          li.classList.toggle('active', prog > 0.1 + 0.11 * n);
        });
      }
    }
    if (contact) {
      const r = contact.getBoundingClientRect();
      if (r.top < vh + 80 && r.bottom > -80) {
        const prog = clamp((vh - r.top) / (vh + r.height));
        contact.style.setProperty('--line', ease(prog, 0.08, 0.42).toFixed(3));
      }
    }

    // Keep looping smoothly until intro, scroll damping, and mouse damping all settle!
    const needMore =
      introActive ||
      Math.abs(rawP - smoothP) > 0.0005 ||
      (!mobile && Math.hypot(tPtrX - ptrX, tPtrY - ptrY) > 0.003);
    if (needMore) {
      schedule();
    }
  }

  function schedule() {
    if (!rafId && !reduce.matches) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(paint);
    }
  }

  // Smooth mouse tracking for Hero 12-plane 3D parallax
  if (finePointer.matches) {
    document.addEventListener(
      'pointermove',
      (e) => {
        if (reduce.matches || e.pointerType !== 'mouse' || scrollY > innerHeight * 1.15) return;
        tPtrX = (e.clientX / innerWidth - 0.5) * 2;
        tPtrY = (e.clientY / innerHeight - 0.5) * 2;
        schedule();
      },
      { passive: true },
    );

    // Subtle 3D layered depth tilt on the About portrait (protects eyes & sharp edges)
    const portrait = $('.about-portrait');
    if (portrait) {
      const pSun = portrait.querySelector('.portrait-sun');
      const pImg = portrait.querySelector('.portrait-img');
      const pAlias = portrait.querySelector('.alias');
      portrait.addEventListener(
        'pointermove',
        (e) => {
          if (reduce.matches || e.pointerType !== 'mouse') return;
          const r = portrait.getBoundingClientRect();
          const mx = (e.clientX - r.left) / r.width - 0.5;
          const my = (e.clientY - r.top) / r.height - 0.5;
          if (pSun) pSun.style.transform = `translate3d(${(mx * -18).toFixed(1)}px, ${(my * -14).toFixed(1)}px, 0)`;
          if (pAlias) pAlias.style.transform = `translate3d(${(mx * -10).toFixed(1)}px, ${(my * -6).toFixed(1)}px, 0)`;
          if (pImg) pImg.style.transform = `translate3d(${(mx * 8).toFixed(1)}px, ${(my * 5).toFixed(1)}px, 0) scale(1.015)`;
        },
        { passive: true },
      );
      portrait.addEventListener('pointerleave', () => {
        [pSun, pAlias, pImg].forEach((el) => {
          if (el) el.style.transform = '';
        });
      });
    }

    // Subtle magnetic hover pull on primary CTAs & hanko seal
    document.querySelectorAll('.view, .cta-resume, #replay-seal').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        if (reduce.matches || e.pointerType !== 'mouse') return;
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.16;
        const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.2;
        btn.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.translate = '';
      });
    });
  }

  function setup() {
    html.classList.toggle('cinematic', !reduce.matches);
    smoothP = -1;
    lastWipeP = -1;
    if (reduce.matches) {
      introActive = false;
      html.classList.remove('intro-dolly');
      [
        camRig,
        cinemaTop,
        cinemaBot,
        inkWipeCanvas,
        filmFrame,
        wordStage,
        cloudsFar,
        peaksFar,
        topoLines,
        range,
        forestMid,
        fgSusuki,
        pineLeft,
        mistFar,
        mistNear,
        sun,
        sunHalo,
        torii,
        pagoda,
        subject,
        maple,
        heroWash,
        thread,
        heroCaption,
        seal,
        jpNote,
        wordJoshua,
        wordJomon,
        fabric?.querySelector('.textile'),
        contact,
      ].forEach((el) => el?.removeAttribute('style'));
    } else {
      schedule();
    }
  }

  reduce.addEventListener('change', setup);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => {
    lastWipeP = -1;
    schedule();
  });
  addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(document.body);
  setup();
})();
