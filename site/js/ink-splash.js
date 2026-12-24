// Lightweight GPU-friendly Sumi-e Ink Splash & Vermilion Flick VFX
// Fires once per section bridge / heading entry & interactive bursts; sleeps at 0% CPU when idle.
// Automatically disabled under prefers-reduced-motion.
(() => {
  const canvas = document.getElementById('ink-splash-canvas');
  if (!canvas) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isMobile = () => innerWidth <= 760;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;
  let lastT = performance.now();
  const drops = [];
  const blooms = [];
  const streaks = [];
  const rings = [];

  function resize() {
    dpr = Math.min(isMobile() ? 1.5 : 2, window.devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function startLoop() {
    if (raf || reduced.matches) return;
    lastT = performance.now();
    raf = requestAnimationFrame(step);
  }

  // Spawn an authentic horizontal sumi-e ink splash sweep + expanding bleed ring + droplets
  function splashBand(yScreen, tone = 'ink', originX = null, scale = 1.0) {
    if (reduced.matches) return;
    const mobile = isMobile();
    const cx =
      originX !== null
        ? originX
        : w * (mobile ? 0.25 + Math.random() * 0.5 : 0.18 + Math.random() * 0.64);
    const primary = tone === 'ink' ? '14,14,13' : '245,244,240';
    const crimson = '215,25,50';

    // 1. Soft radial wet-ink bloom blotches
    const bloomCount = Math.round((mobile ? 3 : 6) * Math.min(1.5, scale));
    for (let i = 0; i < bloomCount; i++) {
      const bx = cx + (Math.random() - 0.5) * w * (mobile ? 0.45 : 0.36) * scale;
      const by = yScreen + (Math.random() - 0.5) * 34 * scale;
      const isRed = i === bloomCount - 1 || (i === 0 && Math.random() < 0.3);
      blooms.push({
        x: bx,
        y: by,
        r: (mobile ? 7 : 10) * scale,
        maxR: ((isRed ? 28 : 42) + Math.random() * (mobile ? 20 : 38)) * scale,
        life: 1.0,
        decay: 0.85 + Math.random() * 0.38,
        color: isRed ? crimson : primary,
        alpha: isRed ? 0.26 : tone === 'ink' ? 0.2 : 0.22,
      });
    }

    // 2. Delicate expanding sumi-e ink-ring ripple (like wet ink hitting washi paper)
    rings.push({
      x: cx,
      y: yScreen,
      r: 8 * scale,
      maxR: (mobile ? 64 : 110) * scale,
      life: 1.0,
      decay: 1.05,
      color: Math.random() < 0.5 ? crimson : primary,
    });

    // 3. Tapered dry-brush sweep streak
    streaks.push({
      x: cx - w * (mobile ? 0.28 : 0.24) * scale,
      y: yScreen + (Math.random() - 0.5) * 14,
      len: w * (mobile ? 0.52 : 0.46) * scale,
      progress: 0,
      speed: 2.9,
      life: 1.0,
      decay: 1.2,
      thickness: (mobile ? 2.4 : 3.4) * Math.min(1.4, scale),
      color: Math.random() < 0.62 ? crimson : primary,
    });

    // 4. Flicked ink droplets radiating across the paper edge
    const dropCount = Math.round((mobile ? 16 : 28) * Math.min(1.5, scale));
    for (let i = 0; i < dropCount; i++) {
      const spreadX = (Math.random() - 0.5) * w * (mobile ? 0.65 : 0.52) * scale;
      const ang = (Math.random() - 0.5) * Math.PI * 1.15;
      const spd = (32 + Math.random() * (mobile ? 120 : 175)) * Math.sqrt(scale);
      const isRed = Math.random() < 0.36;
      drops.push({
        x: cx + spreadX * 0.32,
        y: yScreen + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1) * 0.72,
        vy: Math.sin(ang) * spd - 40 - Math.random() * 44,
        r: ((isRed ? 1.8 : 1.4) + Math.random() * (mobile ? 3.2 : 4.4)) * Math.min(1.3, scale),
        stretch: 1 + Math.random() * 0.9,
        life: 1.0,
        decay: 1.0 + Math.random() * 0.62,
        color: isRed ? crimson : primary,
        maxAlpha: isRed ? 0.8 : tone === 'ink' ? 0.54 : 0.48,
      });
    }
    startLoop();
  }

  function step(now) {
    if (reduced.matches) {
      ctx.clearRect(0, 0, w, h);
      raf = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    ctx.clearRect(0, 0, w, h);

    // Paint wet-ink blooms
    for (let i = blooms.length - 1; i >= 0; i--) {
      const b = blooms[i];
      b.life -= b.decay * dt;
      if (b.life <= 0) {
        blooms.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(b.life, 2.2);
      const rad = b.r + (b.maxR - b.r) * ease;
      const g = ctx.createRadialGradient(b.x, b.y, rad * 0.1, b.x, b.y, rad);
      const a = Math.max(0, b.alpha * b.life);
      g.addColorStop(0, `rgba(${b.color}, ${a.toFixed(3)})`);
      g.addColorStop(0.62, `rgba(${b.color}, ${(a * 0.44).toFixed(3)})`);
      g.addColorStop(1, `rgba(${b.color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Paint delicate expanding ink rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.life -= rg.decay * dt;
      if (rg.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      const e = 1 - Math.pow(rg.life, 2.4);
      const rad = rg.r + (rg.maxR - rg.r) * e;
      ctx.save();
      ctx.strokeStyle = `rgba(${rg.color}, ${(rg.life * 0.28).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, 2.2 * rg.life);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Paint tapered dry-brush sweep streaks
    for (let i = streaks.length - 1; i >= 0; i--) {
      const s = streaks[i];
      s.progress = Math.min(1, s.progress + s.speed * dt);
      s.life -= s.decay * dt;
      if (s.life <= 0) {
        streaks.splice(i, 1);
        continue;
      }
      const curLen = s.len * (1 - Math.pow(1 - s.progress, 3));
      const a = Math.max(0, 0.58 * s.life);
      const grad = ctx.createLinearGradient(s.x, s.y, s.x + curLen, s.y);
      grad.addColorStop(0, `rgba(${s.color}, 0)`);
      grad.addColorStop(0.25, `rgba(${s.color}, ${a.toFixed(3)})`);
      grad.addColorStop(0.85, `rgba(${s.color}, ${(a * 0.65).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${s.color}, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo(s.x + curLen * 0.5, s.y - 6, s.x + curLen, s.y + 2);
      ctx.stroke();
    }

    // Paint flying ink droplets with gravity & kinetic elongation
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.life -= d.decay * dt;
      if (d.life <= 0) {
        drops.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.pow(0.94, dt * 60);
      d.vy += 175 * dt;
      const a = Math.max(0, d.maxAlpha * Math.min(1, d.life * 1.4));
      const ang = Math.atan2(d.vy, d.vx);
      const rx = d.r * (0.45 + 0.55 * d.life) * d.stretch;
      const ry = d.r * (0.45 + 0.55 * d.life);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(${d.color}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (blooms.length || rings.length || streaks.length || drops.length) {
      raf = requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, w, h);
      raf = 0;
    }
  }

  // Trigger ink splash when each sculpted section bridge enters view
  const bridges = document.querySelectorAll('.ink-bridge[data-splash-tone]');
  if (bridges.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          if (el.dataset.splashed === '1') continue;
          el.dataset.splashed = '1';
          el.classList.add('is-splashed');
          const r = el.getBoundingClientRect();
          splashBand(r.top + r.height * 0.5, el.dataset.splashTone || 'ink', null, 1.05);
        }
      },
      { threshold: 0.25 },
    );
    bridges.forEach((b) => io.observe(b));
  }

  // Public helper for interactive triggers (JJ seal replay, CTAs, chapter entrances)
  window.CrimsonSplash = {
    burst: (x, y, tone = 'ink', scale = 1.0) => splashBand(y, tone, x, scale),
  };

  addEventListener('resize', resize, { passive: true });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      blooms.length = 0;
      rings.length = 0;
      streaks.length = 0;
      drops.length = 0;
      ctx.clearRect(0, 0, w, h);
    }
  });
  resize();
})();
