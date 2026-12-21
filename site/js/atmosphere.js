// Cinematic Canvas 2D VFX:
// 1. Hero atmosphere: 3-depth tumbling momiji maple leaves, flapping distant ink birds,
//    layered drifting mist ribbons & floating sumi-e/crimson dust motes.
// 2. Subtle full-site ambient dust canvas connecting chapters seamlessly.
// Automatically pauses offscreen and when tab is hidden; respects prefers-reduced-motion.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const isMobile = () => innerWidth <= 760;

  // --- HERO ATMOSPHERE ---
  const canvas = document.getElementById('hero-atmosphere');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0,
      h = 0,
      dpr = 1,
      raf = 0,
      running = true,
      lastT = performance.now(),
      scrollBoost = 0,
      windBias = 0,
      lastScrollY = scrollY;

    function resize() {
      dpr = Math.min(isMobile() ? 1.5 : 2, window.devicePixelRatio || 1);
      w = canvas.clientWidth || innerWidth;
      h = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Organic 5-lobe Japanese momiji maple leaf
    function drawMomijiLeaf(c, size, color, alpha, rot, flipX, vein) {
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
      if (vein) {
        c.strokeStyle = 'rgba(255,210,200,0.22)';
        c.lineWidth = 0.06;
        c.beginPath();
        c.moveTo(0, 0.3);
        c.lineTo(0, -0.72);
        c.stroke();
      }
      c.restore();
    }

    // Minimal sumi-e ink brush bird silhouette (graceful flapping wings)
    function drawInkBird(c, b, now) {
      const flap = Math.sin(now * 0.0042 * b.flapSpeed + b.phase);
      const wingY = flap * b.span * 0.42;
      c.save();
      c.translate(b.x, b.y);
      c.scale(b.dir, 1);
      c.globalAlpha = b.alpha;
      c.strokeStyle = '#141413';
      c.lineWidth = b.thickness;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-b.span, wingY);
      c.quadraticCurveTo(-b.span * 0.38, -Math.abs(wingY) * 0.3 - b.span * 0.2, 0, 0);
      c.quadraticCurveTo(b.span * 0.38, -Math.abs(wingY) * 0.3 - b.span * 0.2, b.span, wingY * 0.9);
      c.stroke();
      c.restore();
    }

      // Load real Blender 5.3 3D tumbling maple leaf 16-frame sprite sheet (4x4)
    const mapleSheet = new Image();
    mapleSheet.decoding = 'async';
    let mapleSheetReady = false;
    mapleSheet.onload = () => {
      mapleSheetReady = true;
    };
    mapleSheet.src = 'art/maple-flutter-sheet.webp';

    // Load 8-frame advected volumetric fog sprite sheet (4x2)
    const fogSheet = new Image();
    fogSheet.decoding = 'async';
    let fogSheetReady = false;
    fogSheet.onload = () => {
      fogSheetReady = true;
    };
    fogSheet.src = 'art/fog-frames-sheet.webp';

    const palette = ['#8a1020', '#b81529', '#d71932', '#6e0d19', '#c91b31', '#a31325'];
    const leaves = [];
    const motes = [];
    const ribbons = [];
    const birds = [];
    const inkDrops = [];

    // Adaptive quality profile based on viewport & hardware concurrency
    const lowSpec = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || isMobile();

    function spawnBrushBurst(xNorm, yNorm, count = 14, color = '#121211') {
      if (reduced.matches) return;
      const cx = xNorm * w;
      const cy = yNorm * h;
      const n = lowSpec ? Math.ceil(count * 0.55) : count;
      for (let i = 0; i < n; i++) {
        const ang = (Math.random() - 0.5) * Math.PI * 1.4 - 0.15;
        const spd = 28 + Math.random() * 145;
        inkDrops.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: cy + (Math.random() - 0.5) * 44,
          vx: Math.cos(ang) * spd + 24,
          vy: Math.sin(ang) * spd - 12,
          r: 1.0 + Math.random() * 2.8,
          life: 1.0,
          decay: 1.15 + Math.random() * 0.85,
          color,
        });
      }
    }
    window.CrimsonAtmosphere = { brushBurst: spawnBrushBurst };

    function initParticles() {
      leaves.length = 0;
      motes.length = 0;
      ribbons.length = 0;
      birds.length = 0;

      const leafCount = isMobile() ? 14 : lowSpec ? 22 : 34;
      for (let i = 0; i < leafCount; i++) {
        const depth = i < leafCount * 0.34 ? 0 : i < leafCount * 0.78 ? 1 : 2;
        leaves.push({
          x: Math.random() * (w + 180) - 90,
          y: Math.random() * (h + 120) - 60,
          depth,
          size: depth === 0 ? 5.5 + Math.random() * 3.5 : depth === 1 ? 9 + Math.random() * 6 : 15 + Math.random() * 10,
          vx: -(16 + depth * 18 + Math.random() * 18),
          vy: 13 + depth * 10 + Math.random() * 14,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 1.35,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.65 + Math.random() * 1.05,
          tumble: Math.random() * Math.PI * 2,
          tumbleSpeed: 0.95 + Math.random() * 1.7,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: depth === 0 ? 0.36 : depth === 1 ? 0.78 : 0.88,
        });
      }

      const moteCount = isMobile() ? 22 : 52;
      for (let i = 0; i < moteCount; i++) {
        motes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.6 + Math.random() * 1.9,
          vx: -(5 + Math.random() * 14),
          vy: (Math.random() - 0.38) * 7,
          alpha: 0.1 + Math.random() * 0.25,
          crimson: Math.random() < 0.3,
          phase: Math.random() * Math.PI * 2,
        });
      }

      for (let i = 0; i < 3; i++) {
        ribbons.push({
          x: Math.random() * w,
          y: h * (0.5 + i * 0.12),
          rw: w * (0.5 + i * 0.16),
          rh: 52 + i * 26,
          vx: (i % 2 === 0 ? -1 : 1) * (9 + i * 4.5),
          alpha: 0.09 + i * 0.035,
        });
      }

      // Small flock of 5 distant ink mountain birds drifting across the sky/sun
      const birdCount = isMobile() ? 3 : 5;
      const baseY = h * 0.24;
      for (let i = 0; i < birdCount; i++) {
        birds.push({
          x: w * (0.58 + i * 0.055 + Math.random() * 0.03),
          y: baseY + (i - 2) * 16 + (Math.random() - 0.5) * 12,
          vx: -(9 + Math.random() * 5),
          vy: (Math.random() - 0.52) * 2.2,
          span: 6.5 + Math.random() * 5,
          thickness: 1.0 + Math.random() * 0.55,
          flapSpeed: 0.8 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.38 + Math.random() * 0.24,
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

      const dy = scrollY - lastScrollY;
      lastScrollY = scrollY;
      scrollBoost = scrollBoost * 0.92 + Math.min(95, Math.abs(dy) * 1.8) * 0.08;
      const gust = Math.sin(now * 0.00052) * 16 + windBias * 24;

      ctx.clearRect(0, 0, w, h);

      // 1. Multi-frame advected volumetric fog wisps (8-frame sheet) or radial gradient fallback
      if (fogSheetReady) {
        const fIdx = Math.floor(now * 0.0022) % 8;
        const fc = fIdx % 4;
        const fr = Math.floor(fIdx / 4);
        const fw = fogSheet.naturalWidth / 4;
        const fh = fogSheet.naturalHeight / 2;
        for (const r of ribbons) {
          r.x += r.vx * dt;
          if (r.x < -r.rw) r.x = w + 60;
          if (r.x > w + 60) r.x = -r.rw;
          ctx.save();
          ctx.globalAlpha = r.alpha * 3.8;
          ctx.drawImage(fogSheet, fc * fw, fr * fh, fw, fh, r.x, r.y - r.rh, r.rw, r.rh * 2.2);
          ctx.restore();
        }
      } else {
        for (const r of ribbons) {
          r.x += r.vx * dt;
          if (r.x < -r.rw) r.x = w + 60;
          if (r.x > w + 60) r.x = -r.rw;
          const grad = ctx.createRadialGradient(
            r.x + r.rw * 0.5,
            r.y,
            10,
            r.x + r.rw * 0.5,
            r.y,
            r.rw * 0.52,
          );
          grad.addColorStop(0, `rgba(245, 244, 240, ${r.alpha})`);
          grad.addColorStop(1, 'rgba(245, 244, 240, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(r.x, r.y - r.rh, r.rw, r.rh * 2);
        }
      }

      // 2. Distant flapping ink mountain birds
      for (const b of birds) {
        b.x += (b.vx - scrollBoost * 0.08) * dt;
        b.y += b.vy * dt + Math.sin(now * 0.001 + b.phase) * 0.08;
        if (b.x < -40) {
          b.x = w + 50 + Math.random() * 140;
          b.y = h * (0.14 + Math.random() * 0.22);
        }
        drawInkBird(ctx, b, now);
      }

      // 3. Subtle floating sumi-e ink & sunlit crimson dust motes
      for (const m of motes) {
        m.phase += dt * 1.35;
        m.x += (m.vx + gust * 0.18 - scrollBoost * 0.35) * dt;
        m.y += (m.vy + Math.sin(m.phase) * 3.8) * dt;
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;
        if (m.y < -10) m.y = h + 10;
        if (m.y > h + 10) m.y = -10;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.crimson
          ? `rgba(215, 25, 50, ${m.alpha})`
          : `rgba(20, 20, 19, ${m.alpha * 0.65})`;
        ctx.fill();
      }

      // 4. Layered tumbling Japanese momiji maple leaves
      for (const l of leaves) {
        l.sway += l.swaySpeed * dt;
        l.tumble += l.tumbleSpeed * dt;
        l.rot += (l.vrot + scrollBoost * 0.014) * dt;
        const dm = 0.55 + l.depth * 0.44;
        l.x += (l.vx + gust * dm - scrollBoost * dm * 1.1) * dt;
        l.y += (l.vy + Math.sin(l.sway) * 13 + scrollBoost * 0.24) * dt;

        if (l.x < -60) {
          l.x = w + 40 + Math.random() * 80;
          l.y = Math.random() * h * 0.82 - 20;
        } else if (l.x > w + 120) {
          l.x = -40;
        }
        if (l.y > h + 50) {
          l.y = -30 - Math.random() * 50;
          l.x = Math.random() * (w + 160);
        }

        if (mapleSheetReady) {
          // Stamp real Blender 5.3 3D tumbling crimson momiji leaf frame (4x4 sheet)
          const fIdx = Math.abs(Math.floor(l.tumble * 2.55)) % 16;
          const fc = fIdx % 4;
          const fr = Math.floor(fIdx / 4);
          const cw = mapleSheet.naturalWidth / 4;
          const ch = mapleSheet.naturalHeight / 4;
          const drawSize = l.size * 2.75;
          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.rotate(l.rot * 0.45);
          ctx.globalAlpha = l.alpha;
          ctx.drawImage(mapleSheet, fc * cw, fr * ch, cw, ch, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
          ctx.restore();
        } else {
          const flipX = Math.cos(l.tumble) * 0.74 + (Math.cos(l.tumble) >= 0 ? 0.26 : -0.26);
          ctx.save();
          ctx.translate(l.x, l.y);
          drawMomijiLeaf(ctx, l.size, l.color, l.alpha, l.rot, flipX, l.depth === 2);
          ctx.restore();
        }
      }

      // 5. Transient synchronized brush-stroke ink droplets & seal flecks
      for (let i = inkDrops.length - 1; i >= 0; i--) {
        const d = inkDrops[i];
        d.life -= d.decay * dt;
        if (d.life <= 0) {
          inkDrops.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 120 * dt;
        d.vx *= 0.96;
        ctx.save();
        ctx.globalAlpha = Math.max(0, d.life * 0.82);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * (0.4 + d.life * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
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

    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        windBias = (e.clientX / innerWidth - 0.5) * 2;
      },
      { passive: true },
    );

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
  }

  // --- SUBTLE FULL-SITE AMBIENT DUST (lightweight continuity across chapters) ---
  const ambCanvas = document.getElementById('ambient-atmosphere');
  if (ambCanvas && !isMobile()) {
    const actx = ambCanvas.getContext('2d');
    let aw = 0,
      ah = 0,
      araf = 0,
      arun = true,
      alast = performance.now();
    const ambMotes = [];

    function aResize() {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      aw = innerWidth;
      ah = innerHeight;
      ambCanvas.width = Math.round(aw * dpr);
      ambCanvas.height = Math.round(ah * dpr);
      actx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ambMotes.length = 0;
      for (let i = 0; i < 18; i++) {
        ambMotes.push({
          x: Math.random() * aw,
          y: Math.random() * ah,
          r: 0.9 + Math.random() * 1.4,
          vx: -(4 + Math.random() * 9),
          vy: 2 + Math.random() * 5,
          alpha: 0.14 + Math.random() * 0.18,
          red: Math.random() < 0.38,
        });
      }
    }

    function aStep(now) {
      if (!arun || reduced.matches || document.hidden) {
        araf = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - alast) / 1000));
      alast = now;
      actx.clearRect(0, 0, aw, ah);
      // Only show gently past the hero
      if (scrollY > innerHeight * 0.85) {
        const darkHeader = document.getElementById('site-header')?.classList.contains('on-dark');
        for (const m of ambMotes) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.x < -8) m.x = aw + 8;
          if (m.y > ah + 8) {
            m.y = -8;
            m.x = Math.random() * aw;
          }
          actx.beginPath();
          actx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          actx.fillStyle = m.red
            ? `rgba(215, 25, 50, ${m.alpha})`
            : darkHeader
              ? `rgba(245, 244, 240, ${m.alpha * 0.55})`
              : `rgba(20, 20, 19, ${m.alpha * 0.45})`;
          actx.fill();
        }
      }
      araf = requestAnimationFrame(aStep);
    }

    addEventListener('resize', aResize);
    document.addEventListener('visibilitychange', () => {
      arun = !document.hidden && !reduced.matches;
      if (arun && !araf) {
        alast = performance.now();
        araf = requestAnimationFrame(aStep);
      }
    });
    aResize();
    araf = requestAnimationFrame(aStep);
  }
})();
