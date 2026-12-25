// Serene Hero Atmospheric Layer (Hero ONLY — zero scrolling-time particle bursts):
// 1. Minimal distant flapping sumi-e ink mountain birds across the clear sky.
// 2. Whisper-light porcelain morning vapor hugging only the lower valley edge (crystal-clear hero visibility).
// 3. Handful of slow, painterly ambient momiji maple petals drifting on gentle breeze (NO scroll barrage).
// Pauses cleanly offscreen / hidden tab; respects prefers-reduced-motion.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const isMobile = () => innerWidth <= 760;
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  const canvas = document.getElementById('hero-atmosphere');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });

  let w = 0,
    h = 0,
    dpr = 1,
    raf = 0,
    running = true,
    lastT = performance.now(),
    windBias = 0,
    smoothWind = 0,
    extraGust = 0;

  function resize() {
    dpr = Math.min(isMobile() ? 1.5 : 2, window.devicePixelRatio || 1);
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Minimal organic 5-lobe Japanese momiji petal (used only before sprite sheet loads)
  function drawMomijiLeaf(c, size, color, alpha, rot, flipX) {
    c.save();
    c.globalAlpha = alpha;
    c.rotate(rot);
    c.scale(size * flipX, size);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 0.85);
    c.lineTo(0.06, 0.28);
    c.quadraticCurveTo(0.45, 0.34, 0.72, 0.22);
    c.quadraticCurveTo(0.54, 0.08, 0.32, 0.06);
    c.quadraticCurveTo(0.75, -0.08, 0.96, -0.26);
    c.quadraticCurveTo(0.62, -0.28, 0.30, -0.18);
    c.quadraticCurveTo(0.28, -0.62, 0.0, -1.0);
    c.quadraticCurveTo(-0.28, -0.62, -0.30, -0.18);
    c.quadraticCurveTo(-0.62, -0.28, -0.96, -0.26);
    c.quadraticCurveTo(-0.75, -0.08, -0.32, 0.06);
    c.quadraticCurveTo(-0.54, 0.08, -0.72, 0.22);
    c.quadraticCurveTo(-0.45, 0.34, -0.06, 0.28);
    c.lineTo(0, 0.85);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Traditional sumi-e ink brush bird silhouette
  function drawInkBird(c, b, now) {
    const flap = Math.sin(now * 0.0042 * b.flapSpeed + b.phase);
    const wingY = flap * b.span * 0.42;
    c.save();
    c.translate(b.x, b.y);
    c.scale(b.dir, 1);
    c.globalAlpha = b.alpha;
    c.strokeStyle = '#181816';
    c.lineWidth = b.thickness;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-b.span, wingY);
    c.quadraticCurveTo(-b.span * 0.38, -Math.abs(wingY) * 0.28 - b.span * 0.18, 0, 0);
    c.quadraticCurveTo(b.span * 0.38, -Math.abs(wingY) * 0.28 - b.span * 0.18, b.span, wingY * 0.88);
    c.stroke();
    c.restore();
  }

  // Ultra-soft pure warm-porcelain valley vapor sprite (ZERO grey smudge, ZERO hard edge)
  function createPorcelainMistSprite(size) {
    const oc = document.createElement('canvas');
    oc.width = size;
    oc.height = Math.round(size * 0.44);
    const octx = oc.getContext('2d');
    const cx = oc.width * 0.5;
    const cy = oc.height * 0.5;
    const blobs = [
      { ox: -0.28, oy: 0.05, r: 0.40, a: 0.18 },
      { ox: -0.06, oy: -0.06, r: 0.48, a: 0.24 },
      { ox: 0.14, oy: 0.02, r: 0.44, a: 0.20 },
      { ox: 0.30, oy: 0.08, r: 0.34, a: 0.14 },
    ];
    for (const b of blobs) {
      const bx = cx + b.ox * oc.width * 0.65;
      const by = cy + b.oy * oc.height * 0.65;
      const br = b.r * oc.height;
      const g = octx.createRadialGradient(bx, by, br * 0.05, bx, by, br);
      g.addColorStop(0, `rgba(249, 248, 244, ${b.a.toFixed(3)})`);
      g.addColorStop(0.5, `rgba(246, 245, 241, ${(b.a * 0.42).toFixed(3)})`);
      g.addColorStop(1, 'rgba(245, 244, 240, 0)');
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(bx, by, br, 0, Math.PI * 2);
      octx.fill();
    }
    return oc;
  }

  const mistSprite = createPorcelainMistSprite(460);

  // Load 16-frame 3D tumbling crimson momiji leaf sprite sheet (4x4)
  const mapleSheet = new Image();
  mapleSheet.decoding = 'async';
  let mapleSheetReady = false;
  mapleSheet.onload = () => {
    mapleSheetReady = true;
  };
  mapleSheet.src = 'art/maple-flutter-sheet.webp';

  const palette = ['#9b1426', '#be182d', '#d71932', '#7a0f1d'];
  const leaves = [];
  const mistWisps = [];
  const birds = [];

  function windGust(amount = 0.5) {
    extraGust = Math.min(0.85, extraGust + amount);
  }

  window.CrimsonAtmosphere = {
    windGust,
  };

  function initParticles() {
    leaves.length = 0;
    mistWisps.length = 0;
    birds.length = 0;

    // Restrained, serene ambient maple leaves originating near the right-side maple tree
    // (NO scroll-time burst or clutter over typography)
    const leafCount = isMobile() ? 3 : 6;
    for (let i = 0; i < leafCount; i++) {
      const depth = i % 2;
      leaves.push({
        x: w * (0.55 + Math.random() * 0.52),
        y: h * (0.12 + Math.random() * 0.56),
        depth,
        size: depth === 0 ? 7 + Math.random() * 3 : 10 + Math.random() * 4,
        vx: -(12 + depth * 8 + Math.random() * 9),
        vy: 8 + depth * 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.65,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.48 + Math.random() * 0.45,
        tumble: Math.random() * Math.PI * 2,
        tumbleSpeed: 0.65 + Math.random() * 0.65,
        color: palette[i % palette.length],
        alpha: depth === 0 ? 0.5 : 0.72,
      });
    }

    // Whisper-light warm porcelain vapor strictly along the low valley base (high visibility!)
    const wispCount = isMobile() ? 3 : 6;
    for (let i = 0; i < wispCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      mistWisps.push({
        x: (i / wispCount) * (w + 340) - 170,
        baseY: h * (0.69 + (i % 3) * 0.065),
        pw: (0.36 + (i % 2) * 0.14) * Math.max(w, 420),
        vx: side * (5 + (i % 3) * 2.5),
        bobAmp: 3 + (i % 2) * 3,
        bobSpeed: 0.22 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
        alpha: isMobile() ? 0.16 : 0.22, // Translucent bright porcelain vapor (~0.05 effective pixel opacity!)
      });
    }

    // Small, poetic flock of distant ink birds across the upper-right sky near the sun
    const birdCount = isMobile() ? 3 : 5;
    const baseY = h * 0.25;
    for (let i = 0; i < birdCount; i++) {
      birds.push({
        x: w * (0.62 + i * 0.052 + Math.random() * 0.02),
        y: baseY + (i - 2) * 14 + (Math.random() - 0.5) * 8,
        vx: -(7 + Math.random() * 4.5),
        vy: (Math.random() - 0.52) * 1.6,
        span: 5.8 + Math.random() * 4.2,
        thickness: 1.0 + Math.random() * 0.45,
        flapSpeed: 0.72 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.34 + Math.random() * 0.2,
        dir: 1,
      });
    }
  }

  function step(now) {
    if (!running) {
      raf = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    extraGust *= Math.exp(-1.8 * dt);
    const windLerp = 1 - Math.exp(-3.0 * dt);
    smoothWind += (windBias - smoothWind) * windLerp;

    const tSec = now * 0.001;
    const breeze = Math.sin(tSec * 0.42) * 6 + smoothWind * 14 + extraGust * 26;

    ctx.clearRect(0, 0, w, h);

    // 1. Subtle low-valley porcelain morning vapor (zero dark smudge, full crisp mountain visibility)
    for (const s of mistWisps) {
      s.x += (s.vx + smoothWind * 8 + extraGust * 14) * dt;
      const margin = s.pw * 0.6;
      if (s.x < -margin) s.x = w + margin * 0.8;
      if (s.x > w + margin) s.x = -margin * 0.8;
      const bob = Math.sin(tSec * s.bobSpeed + s.phase) * s.bobAmp;
      const dw = s.pw;
      const dh = dw * 0.44;
      ctx.save();
      ctx.globalAlpha = s.alpha * (0.88 + 0.12 * Math.sin(tSec * 0.3 + s.phase));
      ctx.drawImage(mistSprite, s.x - dw * 0.5, s.baseY + bob - dh * 0.5, dw, dh);
      ctx.restore();
    }

    // 2. Distant flapping ink mountain birds
    for (const b of birds) {
      b.x += (b.vx - extraGust * 4) * dt;
      b.y += b.vy * dt + Math.sin(tSec * 0.9 + b.phase) * 0.06;
      if (b.x < -40) {
        b.x = w + 50 + Math.random() * 140;
        b.y = h * (0.14 + Math.random() * 0.2);
      }
      drawInkBird(ctx, b, now);
    }

    // 3. Few ultra-gentle, painterly ambient maple petals (completely independent of scroll speed!)
    for (const l of leaves) {
      l.sway += l.swaySpeed * dt;
      l.tumble += l.tumbleSpeed * dt;
      l.rot += (l.vrot + extraGust * 0.18) * dt;
      const dm = 0.65 + l.depth * 0.35;
      l.x += (l.vx + breeze * dm * 0.6) * dt;
      l.y += (l.vy + Math.sin(l.sway) * 8) * dt;

      if (l.x < -50) {
        l.x = w + 25 + Math.random() * 60;
        l.y = h * (0.06 + Math.random() * 0.52);
      } else if (l.x > w + 90) {
        l.x = w * 0.85;
      }
      if (l.y > h * 0.9) {
        l.y = h * (0.05 + Math.random() * 0.3);
        l.x = w * (0.68 + Math.random() * 0.38);
      }

      if (mapleSheetReady) {
        const mExact = Math.abs(l.tumble * 2.1) % 16;
        const m0 = Math.floor(mExact);
        const m1 = (m0 + 1) % 16;
        const mFrac = mExact - m0;
        const sFrac = mFrac * mFrac * (3 - 2 * mFrac);
        const cw = mapleSheet.naturalWidth / 4;
        const ch = mapleSheet.naturalHeight / 4;
        const drawSize = l.size * 2.35;
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot * 0.38);
        ctx.globalAlpha = l.alpha * (1 - sFrac);
        ctx.drawImage(
          mapleSheet,
          (m0 % 4) * cw,
          Math.floor(m0 / 4) * ch,
          cw,
          ch,
          -drawSize * 0.5,
          -drawSize * 0.5,
          drawSize,
          drawSize,
        );
        if (sFrac > 0.04) {
          ctx.globalAlpha = l.alpha * sFrac;
          ctx.drawImage(
            mapleSheet,
            (m1 % 4) * cw,
            Math.floor(m1 / 4) * ch,
            cw,
            ch,
            -drawSize * 0.5,
            -drawSize * 0.5,
            drawSize,
            drawSize,
          );
        }
        ctx.restore();
      } else {
        const flipX = Math.cos(l.tumble) * 0.72 + (Math.cos(l.tumble) >= 0 ? 0.28 : -0.28);
        ctx.save();
        ctx.translate(l.x, l.y);
        drawMomijiLeaf(ctx, l.size, l.color, l.alpha, l.rot, flipX);
        ctx.restore();
      }
    }

    raf = requestAnimationFrame(step);
  }

  const hero = document.getElementById('prologue');
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting;
        running = Boolean(visible) && !reduced.matches && !document.hidden;
        if (running && !raf) {
          lastT = performance.now();
          raf = requestAnimationFrame(step);
        }
      },
      { threshold: 0.02 },
    ).observe(hero);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!reduced.matches) {
      running = true;
      if (!raf) {
        lastT = performance.now();
        raf = requestAnimationFrame(step);
      }
    }
  });

  if (finePointer.matches) {
    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse' || scrollY > innerHeight * 1.15) return;
        windBias = (e.clientX / innerWidth - 0.5) * 2;
      },
      { passive: true },
    );
  }

  addEventListener('resize', () => {
    resize();
    initParticles();
  });

  reduced.addEventListener('change', () => {
    running = !reduced.matches;
    if (!running) ctx.clearRect(0, 0, w, h);
    else if (!raf) {
      lastT = performance.now();
      raf = requestAnimationFrame(step);
    }
  });

  resize();
  initParticles();
  raf = requestAnimationFrame(step);
})();
