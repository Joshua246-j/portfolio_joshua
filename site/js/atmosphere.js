// Cinematic Canvas 2D Momiji maple leaves, drifting mist ribbons & sumi-e ink motes
(() => {
  const canvas = document.getElementById('hero-atmosphere');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;
  let running = true;
  let lastT = performance.now();
  let scrollBoost = 0;
  let windBias = 0;
  let lastScrollY = scrollY;

  const isMobile = () => innerWidth <= 760;

  function resize() {
    dpr = Math.min(isMobile() ? 1.5 : 2, window.devicePixelRatio || 1);
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Organic 5-lobe Japanese momiji maple leaf path (drawn once in normalized space)
  function drawMomijiLeaf(c, size, color, alpha, rot, flipX) {
    c.save();
    c.globalAlpha = alpha;
    c.rotate(rot);
    c.scale(size * flipX, size);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 0.85);
    c.lineTo(0.06, 0.28);
    // Lower right lobe
    c.quadraticCurveTo(0.45, 0.34, 0.72, 0.22);
    c.quadraticCurveTo(0.54, 0.08, 0.32, 0.06);
    // Mid right lobe
    c.quadraticCurveTo(0.75, -0.08, 0.96, -0.26);
    c.quadraticCurveTo(0.62, -0.28, 0.30, -0.18);
    // Upper center lobe
    c.quadraticCurveTo(0.28, -0.62, 0.0, -1.0);
    c.quadraticCurveTo(-0.28, -0.62, -0.30, -0.18);
    // Mid left lobe
    c.quadraticCurveTo(-0.62, -0.28, -0.96, -0.26);
    c.quadraticCurveTo(-0.75, -0.08, -0.32, 0.06);
    // Lower left lobe
    c.quadraticCurveTo(-0.54, 0.08, -0.72, 0.22);
    c.quadraticCurveTo(-0.45, 0.34, -0.06, 0.28);
    c.lineTo(0, 0.85);
    c.closePath();
    c.fill();
    c.restore();
  }

  const palette = ['#8f1122', '#b81529', '#d71932', '#6f0d19', '#c91b31'];
  const leaves = [];
  const motes = [];
  const ribbons = [];

  function initParticles() {
    leaves.length = 0;
    motes.length = 0;
    ribbons.length = 0;
    const leafCount = isMobile() ? 16 : 30;
    for (let i = 0; i < leafCount; i++) {
      const depth = i < leafCount * 0.35 ? 0 : i < leafCount * 0.8 ? 1 : 2;
      leaves.push({
        x: Math.random() * (w + 180) - 90,
        y: Math.random() * (h + 120) - 60,
        depth,
        size: depth === 0 ? 5.5 + Math.random() * 3.5 : depth === 1 ? 9 + Math.random() * 6 : 15 + Math.random() * 9,
        vx: -(18 + depth * 18 + Math.random() * 20),
        vy: 14 + depth * 11 + Math.random() * 16,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.4,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.7 + Math.random() * 1.1,
        tumble: Math.random() * Math.PI * 2,
        tumbleSpeed: 1.0 + Math.random() * 1.8,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: depth === 0 ? 0.38 : depth === 1 ? 0.76 : 0.86,
      });
    }

    const moteCount = isMobile() ? 22 : 46;
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.8,
        vx: -(6 + Math.random() * 14),
        vy: (Math.random() - 0.35) * 8,
        alpha: 0.12 + Math.random() * 0.24,
        crimson: Math.random() < 0.28,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 3; i++) {
      ribbons.push({
        x: Math.random() * w,
        y: h * (0.48 + i * 0.12),
        rw: w * (0.55 + i * 0.18),
        rh: 55 + i * 28,
        vx: (i % 2 === 0 ? -1 : 1) * (10 + i * 5),
        alpha: 0.12 + i * 0.04,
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

    // Gentle wind impulse from scroll & pointer
    const dy = scrollY - lastScrollY;
    lastScrollY = scrollY;
    scrollBoost = scrollBoost * 0.92 + Math.min(95, Math.abs(dy) * 1.8) * 0.08;
    const gust = Math.sin(now * 0.00055) * 18 + windBias * 26;

    ctx.clearRect(0, 0, w, h);

    // 1. Soft drifting atmospheric mist ribbons
    for (const r of ribbons) {
      r.x += r.vx * dt;
      if (r.x < -r.rw) r.x = w + 60;
      if (r.x > w + 60) r.x = -r.rw;
      const grad = ctx.createRadialGradient(r.x + r.rw * 0.5, r.y, 10, r.x + r.rw * 0.5, r.y, r.rw * 0.52);
      grad.addColorStop(0, `rgba(245, 244, 240, ${r.alpha})`);
      grad.addColorStop(1, 'rgba(245, 244, 240, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(r.x, r.y - r.rh, r.rw, r.rh * 2);
    }

    // 2. Subtle floating sumi-e ink & sunlit crimson motes
    for (const m of motes) {
      m.phase += dt * 1.4;
      m.x += (m.vx + gust * 0.2 - scrollBoost * 0.4) * dt;
      m.y += (m.vy + Math.sin(m.phase) * 4) * dt;
      if (m.x < -10) m.x = w + 10;
      if (m.x > w + 10) m.x = -10;
      if (m.y < -10) m.y = h + 10;
      if (m.y > h + 10) m.y = -10;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = m.crimson
        ? `rgba(215, 25, 50, ${m.alpha})`
        : `rgba(20, 20, 19, ${m.alpha * 0.7})`;
      ctx.fill();
    }

    // 3. Detailed tumbling Japanese momiji maple leaves
    for (const l of leaves) {
      l.sway += l.swaySpeed * dt;
      l.tumble += l.tumbleSpeed * dt;
      l.rot += (l.vrot + scrollBoost * 0.015) * dt;
      const depthMult = 0.55 + l.depth * 0.42;
      l.x += (l.vx + gust * depthMult - scrollBoost * depthMult * 1.15) * dt;
      l.y += (l.vy + Math.sin(l.sway) * 14 + scrollBoost * 0.28) * dt;

      if (l.x < -60) {
        l.x = w + 40 + Math.random() * 80;
        l.y = Math.random() * h * 0.85 - 20;
      } else if (l.x > w + 120) {
        l.x = -40;
      }
      if (l.y > h + 50) {
        l.y = -30 - Math.random() * 50;
        l.x = Math.random() * (w + 160);
      }

      const flipX = Math.cos(l.tumble) * 0.72 + (Math.cos(l.tumble) >= 0 ? 0.28 : -0.28);
      drawMomijiLeaf(ctx, l.size, l.color, l.alpha, l.rot, flipX);
    }

    raf = requestAnimationFrame(step);
  }

  // Pause automatically when hero is offscreen for crisp 60 FPS elsewhere
  const hero = document.getElementById('prologue');
  if (hero && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting;
        running = Boolean(visible) && !reduced.matches;
        if (running && !raf) {
          lastT = performance.now();
          raf = requestAnimationFrame(step);
        }
      },
      { threshold: 0.02 },
    );
    io.observe(hero);
  }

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
})();
