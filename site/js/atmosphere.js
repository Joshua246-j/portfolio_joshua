// Cinematic Canvas 2D VFX — Ultra-Smooth Frame-Rate-Independent Atmosphere:
// 1. Multi-layer volumetric valley smoke with silky sub-pixel motion & mouse wake repulsion.
// 2. Dual-frame smoothstep-crossfaded 8-frame advected fog sheet & 16-frame 3D momiji leaves.
// 3. Distant flapping ink birds, floating sumi/crimson dust motes & cursor ink wisps.
// 4. Synchronized brush-stroke ink droplets & subtle full-site ambient continuity.
// Pauses cleanly offscreen / hidden tab; respects prefers-reduced-motion.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const isMobile = () => innerWidth <= 760;
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  // --- HERO ATMOSPHERE ---
  const canvas = document.getElementById('hero-atmosphere');
  if (canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let w = 0,
      h = 0,
      dpr = 1,
      raf = 0,
      running = true,
      lastT = performance.now(),
      scrollBoost = 0,
      windBias = 0,
      smoothWind = 0,
      extraGust = 0,
      lastScrollY = scrollY;

    // Live mouse coordinates for smoke wake & subtle ink wisp trail
    let mouseX = -9999,
      mouseY = -9999,
      prevMouseX = -9999,
      prevMouseY = -9999,
      mouseVx = 0,
      mouseVy = 0,
      mouseActive = false;

    function resize() {
      dpr = Math.min(isMobile() ? 1.5 : 2, window.devicePixelRatio || 1);
      w = canvas.clientWidth || innerWidth;
      h = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Organic 5-lobe Japanese momiji maple leaf (fallback before sprite sheet decodes)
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

    // Minimal sumi-e ink brush bird silhouette (graceful sinusoidal flapping wings)
    function drawInkBird(c, b, now) {
      const flap = Math.sin(now * 0.0044 * b.flapSpeed + b.phase);
      const wingY = flap * b.span * 0.44;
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

    // Pre-render ultra-soft multi-octave volumetric smoke puff sprites ONCE (zero runtime cost!)
    function createSmokeSprite(size, tone = 'warm') {
      const oc = document.createElement('canvas');
      oc.width = size;
      oc.height = Math.round(size * 0.54);
      const octx = oc.getContext('2d');
      const cx = oc.width * 0.5;
      const cy = oc.height * 0.5;
      const rgb =
        tone === 'warm'
          ? '249,247,242'
          : tone === 'ink'
            ? '38,37,35'
            : '236,234,228';
      const blobs = [
        { ox: -0.34, oy: 0.09, r: 0.36, a: 0.19 },
        { ox: -0.18, oy: -0.05, r: 0.46, a: 0.26 },
        { ox: -0.02, oy: -0.10, r: 0.52, a: 0.30 },
        { ox: 0.14, oy: -0.01, r: 0.47, a: 0.27 },
        { ox: 0.28, oy: 0.06, r: 0.40, a: 0.20 },
        { ox: 0.36, oy: 0.12, r: 0.30, a: 0.14 },
        { ox: -0.08, oy: 0.15, r: 0.42, a: 0.18 },
        { ox: 0.10, oy: 0.14, r: 0.38, a: 0.16 },
      ];
      for (const b of blobs) {
        const bx = cx + b.ox * oc.width * 0.72;
        const by = cy + b.oy * oc.height * 0.72;
        const br = b.r * oc.height;
        const g = octx.createRadialGradient(bx, by, br * 0.04, bx, by, br);
        const peak = tone === 'ink' ? b.a * 0.32 : b.a;
        g.addColorStop(0, `rgba(${rgb}, ${peak.toFixed(3)})`);
        g.addColorStop(0.38, `rgba(${rgb}, ${(peak * 0.62).toFixed(3)})`);
        g.addColorStop(0.72, `rgba(${rgb}, ${(peak * 0.20).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        octx.fillStyle = g;
        octx.beginPath();
        octx.arc(bx, by, br, 0, Math.PI * 2);
        octx.fill();
      }
      return oc;
    }

    const smokeWarm = createSmokeSprite(420, 'warm');
    const smokeCool = createSmokeSprite(380, 'cool');
    const smokeInk = createSmokeSprite(340, 'ink');

    // Load 16-frame 3D tumbling crimson momiji leaf sprite sheet (4x4)
    const mapleSheet = new Image();
    mapleSheet.decoding = 'async';
    let mapleSheetReady = false;
    mapleSheet.onload = () => {
      mapleSheetReady = true;
    };
    mapleSheet.src = 'art/maple-flutter-sheet.webp';

    // Load 8-frame advected volumetric fog sprite sheet (4x2) — continuously crossfaded!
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
    const smokePuffs = [];
    const birds = [];
    const inkDrops = [];
    const cursorWisps = [];

    const lowSpec = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || isMobile();

    function spawnBrushBurst(xNorm, yNorm, count = 14, color = '#121211') {
      if (reduced.matches) return;
      const cx = xNorm * w;
      const cy = yNorm * h;
      const n = lowSpec ? Math.ceil(count * 0.6) : count;
      for (let i = 0; i < n; i++) {
        const ang = (Math.random() - 0.5) * Math.PI * 1.45 - 0.15;
        const spd = 28 + Math.random() * 155;
        inkDrops.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: cy + (Math.random() - 0.5) * 40,
          vx: Math.cos(ang) * spd + 22,
          vy: Math.sin(ang) * spd - 14,
          r: 1.0 + Math.random() * 2.9,
          life: 1.0,
          decay: 1.05 + Math.random() * 0.8,
          color,
        });
      }
    }

    function windGust(amount = 0.8) {
      extraGust = Math.min(1.6, extraGust + amount);
    }

    window.CrimsonAtmosphere = {
      brushBurst: spawnBrushBurst,
      windGust,
    };

    function initParticles() {
      leaves.length = 0;
      motes.length = 0;
      ribbons.length = 0;
      smokePuffs.length = 0;
      birds.length = 0;

      const leafCount = isMobile() ? 15 : lowSpec ? 24 : 38;
      for (let i = 0; i < leafCount; i++) {
        const depth = i < leafCount * 0.34 ? 0 : i < leafCount * 0.78 ? 1 : 2;
        leaves.push({
          x: Math.random() * (w + 180) - 90,
          y: Math.random() * (h + 120) - 60,
          depth,
          size:
            depth === 0
              ? 5.5 + Math.random() * 3.5
              : depth === 1
                ? 9 + Math.random() * 6
                : 15 + Math.random() * 10,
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

      const moteCount = isMobile() ? 24 : 58;
      for (let i = 0; i < moteCount; i++) {
        motes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.6 + Math.random() * 1.9,
          vx: -(5 + Math.random() * 14),
          vy: (Math.random() - 0.38) * 7,
          alpha: 0.1 + Math.random() * 0.25,
          crimson: Math.random() < 0.34,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // 5 overlapping crossfaded volumetric fog ribbons
      for (let i = 0; i < 5; i++) {
        ribbons.push({
          x: (i / 5) * (w + 260) - 220,
          y: h * (0.45 + i * 0.10),
          rw: w * (0.58 + (i % 2) * 0.20),
          rh: 60 + i * 24,
          vx: (i % 2 === 0 ? -1 : 1) * (9 + i * 3.6),
          phase: i * 1.35,
          alpha: 0.08 + i * 0.022,
        });
      }

      // 26 silky sub-pixel volumetric smoke plumes across 3 depth layers + mouse wake physics
      const puffCount = isMobile() ? 12 : lowSpec ? 18 : 26;
      for (let i = 0; i < puffCount; i++) {
        const layer = i % 3; // 0: far ridge haze, 1: mid valley drift, 2: foreground cloak wisps
        const tone = i % 7 === 0 && layer !== 2 ? 'ink' : Math.random() < 0.56 ? 'warm' : 'cool';
        smokePuffs.push({
          x: Math.random() * (w + 460) - 230,
          baseY:
            h * (layer === 0 ? 0.48 : layer === 1 ? 0.63 : 0.77) +
            (Math.random() - 0.5) * h * 0.13,
          offX: 0,
          offY: 0,
          pw:
            (layer === 0 ? 0.46 : layer === 1 ? 0.38 : 0.33) *
            Math.max(w, 420) *
            (0.78 + Math.random() * 0.52),
          layer,
          tone,
          vx: (layer === 0 ? -1 : layer === 1 ? 1 : -1) * (8 + layer * 6 + Math.random() * 9),
          bobAmp: 7 + layer * 5 + Math.random() * 7,
          bobSpeed: 0.28 + Math.random() * 0.28,
          rot: (Math.random() - 0.5) * 0.16,
          rotAmp: 0.03 + Math.random() * 0.04,
          phase: Math.random() * Math.PI * 2,
          scalePulse: 0.045 + Math.random() * 0.055,
          alpha:
            (layer === 0 ? 0.24 : layer === 1 ? 0.28 : 0.22) *
            (0.8 + Math.random() * 0.42),
        });
      }

      // Small flock of distant flapping ink birds drifting past the crimson sun
      const birdCount = isMobile() ? 3 : 5;
      const baseY = h * 0.24;
      for (let i = 0; i < birdCount; i++) {
        birds.push({
          x: w * (0.58 + i * 0.055 + Math.random() * 0.03),
          y: baseY + (i - 2) * 16 + (Math.random() - 0.5) * 12,
          vx: -(9 + Math.random() * 5.5),
          vy: (Math.random() - 0.52) * 2.2,
          span: 6.5 + Math.random() * 5,
          thickness: 1.0 + Math.random() * 0.55,
          flapSpeed: 0.8 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.36 + Math.random() * 0.24,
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
      // Strict refresh-rate-independent exponential damping (identical feel on 60/120/144Hz!)
      const boostLerp = 1 - Math.exp(-5.0 * dt);
      scrollBoost = scrollBoost * (1 - boostLerp) + Math.min(130, Math.abs(dy) * 2.5) * boostLerp;
      extraGust *= Math.exp(-2.1 * dt);
      const windLerp = 1 - Math.exp(-3.8 * dt);
      smoothWind += (windBias - smoothWind) * windLerp;
      mouseVx *= Math.exp(-6.0 * dt);
      mouseVy *= Math.exp(-6.0 * dt);

      const tSec = now * 0.001;
      const gust =
        Math.sin(tSec * 0.52) * 14 +
        Math.sin(tSec * 1.32) * 6 +
        smoothWind * 32 +
        extraGust * 48;

      ctx.clearRect(0, 0, w, h);

      // 1a. Continuous dual-frame smoothstep-crossfaded advected volumetric fog (ZERO frame pop!)
      if (fogSheetReady) {
        const fExact = (tSec * 0.92) % 8;
        const f0 = Math.floor(fExact);
        const f1 = (f0 + 1) % 8;
        const frac = fExact - f0;
        const s0 = frac * frac * (3 - 2 * frac);
        const fw = fogSheet.naturalWidth / 4;
        const fh = fogSheet.naturalHeight / 2;
        for (const r of ribbons) {
          r.x +=
            (r.vx + smoothWind * 18 + extraGust * 26 - Math.sign(dy || 1) * scrollBoost * 0.16) * dt;
          const bobY = Math.sin(tSec * 0.36 + r.phase) * 10;
          if (r.x < -r.rw) r.x = w + 80;
          if (r.x > w + 80) r.x = -r.rw;
          ctx.save();
          ctx.globalAlpha = r.alpha * 3.0 * (1 - s0);
          ctx.drawImage(
            fogSheet,
            (f0 % 4) * fw,
            Math.floor(f0 / 4) * fh,
            fw,
            fh,
            r.x,
            r.y - r.rh + bobY,
            r.rw,
            r.rh * 2.3,
          );
          ctx.globalAlpha = r.alpha * 3.0 * s0;
          ctx.drawImage(
            fogSheet,
            (f1 % 4) * fw,
            Math.floor(f1 / 4) * fh,
            fw,
            fh,
            r.x,
            r.y - r.rh + bobY,
            r.rw,
            r.rh * 2.3,
          );
          ctx.restore();
        }
      }

      // 1b. Silky sub-pixel volumetric smoke plumes with interactive mouse wake repulsion!
      const wakeLerp = 1 - Math.exp(-3.4 * dt);
      const wakeReturn = Math.exp(-1.9 * dt);
      for (const s of smokePuffs) {
        const breeze = smoothWind * (11 + s.layer * 15) + extraGust * (16 + s.layer * 20);
        const scrollPart = scrollBoost * (0.14 + s.layer * 0.18) * (s.x < w * 0.5 ? -1 : 1);
        s.x += (s.vx + breeze + scrollPart) * dt;
        const margin = s.pw * 0.65;
        if (s.x < -margin) s.x = w + margin * 0.85;
        if (s.x > w + margin) s.x = -margin * 0.85;

        const bob = Math.sin(tSec * s.bobSpeed + s.phase) * s.bobAmp;
        // Interactive cursor wake parting the smoke gently around the pointer
        if (mouseActive && !isMobile()) {
          const dx = s.x - mouseX;
          const dyM = s.baseY + bob - mouseY;
          const dist = Math.hypot(dx, dyM);
          const radius = s.pw * 0.68;
          if (dist < radius && dist > 1) {
            const strength = (1 - dist / radius) * (0.55 + s.layer * 0.35);
            const targetOx = (dx / dist) * strength * 42 + mouseVx * 0.035 * strength;
            const targetOy = (dyM / dist) * strength * 26 + mouseVy * 0.025 * strength;
            s.offX += (targetOx - s.offX) * wakeLerp;
            s.offY += (targetOy - s.offY) * wakeLerp;
          } else {
            s.offX *= wakeReturn;
            s.offY *= wakeReturn;
          }
        } else {
          s.offX *= wakeReturn;
          s.offY *= wakeReturn;
        }

        const pulse = 1 + Math.sin(tSec * (s.bobSpeed * 0.72) + s.phase * 1.3) * s.scalePulse;
        const drawW = s.pw * pulse;
        const drawH = drawW * 0.54;
        const rot = s.rot + Math.sin(tSec * 0.24 + s.phase) * s.rotAmp;
        const sprite = s.tone === 'warm' ? smokeWarm : s.tone === 'ink' ? smokeInk : smokeCool;
        ctx.save();
        ctx.translate(s.x + s.offX, s.baseY + bob + s.offY);
        ctx.rotate(rot);
        ctx.globalAlpha = s.alpha * (0.86 + 0.14 * Math.cos(tSec * 0.38 + s.phase));
        ctx.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      }

      // 2. Subtle cursor ink-mist wisp trail (desktop fine pointer only)
      for (let i = cursorWisps.length - 1; i >= 0; i--) {
        const cw = cursorWisps[i];
        cw.life -= dt * 1.65;
        if (cw.life <= 0) {
          cursorWisps.splice(i, 1);
          continue;
        }
        cw.x += cw.vx * dt;
        cw.y += cw.vy * dt;
        cw.r += dt * 18;
        ctx.save();
        ctx.globalAlpha = cw.life * (cw.crimson ? 0.18 : 0.10);
        const cg = ctx.createRadialGradient(cw.x, cw.y, 0, cw.x, cw.y, cw.r);
        const col = cw.crimson ? '215,25,50' : '24,23,21';
        cg.addColorStop(0, `rgba(${col}, 0.85)`);
        cg.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cw.x, cw.y, cw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Distant flapping ink mountain birds
      for (const b of birds) {
        b.x += (b.vx - scrollBoost * 0.08 - extraGust * 6) * dt;
        b.y += b.vy * dt + Math.sin(tSec + b.phase) * 0.08;
        if (b.x < -40) {
          b.x = w + 50 + Math.random() * 140;
          b.y = h * (0.14 + Math.random() * 0.22);
        }
        drawInkBird(ctx, b, now);
      }

      // 4. Floating sumi-e ink & sunlit crimson dust motes
      for (const m of motes) {
        m.phase += dt * 1.35;
        m.x += (m.vx + gust * 0.2 - scrollBoost * 0.36) * dt;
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

      // 5. Dual-frame crossfaded 3D tumbling Japanese momiji maple leaves
      for (const l of leaves) {
        l.sway += l.swaySpeed * dt;
        l.tumble += l.tumbleSpeed * dt;
        l.rot += (l.vrot + scrollBoost * 0.015 + extraGust * 0.35) * dt;
        const dm = 0.55 + l.depth * 0.44;
        l.x += (l.vx + gust * dm - scrollBoost * dm * 1.1) * dt;
        l.y += (l.vy + Math.sin(l.sway) * 14 + scrollBoost * 0.24) * dt;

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
          const mExact = Math.abs(l.tumble * 2.65) % 16;
          const m0 = Math.floor(mExact);
          const m1 = (m0 + 1) % 16;
          const mFrac = mExact - m0;
          const sFrac = mFrac * mFrac * (3 - 2 * mFrac);
          const cw = mapleSheet.naturalWidth / 4;
          const ch = mapleSheet.naturalHeight / 4;
          const drawSize = l.size * 2.75;
          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.rotate(l.rot * 0.45);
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
          const flipX = Math.cos(l.tumble) * 0.74 + (Math.cos(l.tumble) >= 0 ? 0.26 : -0.26);
          ctx.save();
          ctx.translate(l.x, l.y);
          drawMomijiLeaf(ctx, l.size, l.color, l.alpha, l.rot, flipX, l.depth === 2);
          ctx.restore();
        }
      }

      // 6. Transient synchronized brush-stroke ink droplets & seal flecks
      for (let i = inkDrops.length - 1; i >= 0; i--) {
        const d = inkDrops[i];
        d.life -= d.decay * dt;
        if (d.life <= 0) {
          inkDrops.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 128 * dt;
        d.vx *= Math.pow(0.96, dt * 60);
        ctx.save();
        ctx.globalAlpha = Math.max(0, d.life * 0.86);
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

    let lastWispT = 0;
    if (finePointer.matches) {
      document.addEventListener(
        'pointermove',
        (e) => {
          if (e.pointerType !== 'mouse' || scrollY > innerHeight * 1.15) {
            mouseActive = false;
            return;
          }
          const rect = canvas.getBoundingClientRect();
          const nx = e.clientX - rect.left;
          const ny = e.clientY - rect.top;
          if (prevMouseX > -9000) {
            mouseVx = (nx - prevMouseX) * 14;
            mouseVy = (ny - prevMouseY) * 14;
          }
          prevMouseX = nx;
          prevMouseY = ny;
          mouseX = nx;
          mouseY = ny;
          mouseActive = true;
          windBias = (e.clientX / innerWidth - 0.5) * 2;

          // Spawn delicate sparse ink wisp trail along pointer movement
          const now = performance.now();
          const spd = Math.hypot(mouseVx, mouseVy);
          if (spd > 18 && now - lastWispT > 42 && cursorWisps.length < 18) {
            lastWispT = now;
            cursorWisps.push({
              x: nx,
              y: ny,
              vx: mouseVx * 0.08 + (Math.random() - 0.5) * 8,
              vy: mouseVy * 0.08 - 6,
              r: 6 + Math.min(10, spd * 0.02),
              life: 0.85,
              crimson: Math.random() < 0.35,
            });
          }
        },
        { passive: true },
      );
      document.addEventListener('pointerleave', () => {
        mouseActive = false;
      });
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
      for (let i = 0; i < 20; i++) {
        ambMotes.push({
          x: Math.random() * aw,
          y: Math.random() * ah,
          r: 0.85 + Math.random() * 1.45,
          vx: -(4 + Math.random() * 9),
          vy: 2 + Math.random() * 5,
          alpha: 0.14 + Math.random() * 0.2,
          red: Math.random() < 0.4,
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
