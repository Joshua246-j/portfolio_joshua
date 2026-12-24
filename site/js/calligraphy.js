// Authentic Japanese Shodo Dry-Brush Calligraphy Engine for JOSHUA & JOMON
// Paints the real brush wordmarks using 32 irregular horsehair filament streaks,
// kasure (flying-white dry-brush gaps), wet-ink bleeding edge, glossy drying sheen,
// vertical Japanese subtitle stroke, ink-droplet flecks, and replayable hanko seal stamp.
// Preserves semantic <img> intact for no-JS, SEO, and prefers-reduced-motion.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const masks = [...document.querySelectorAll('.word-mask')];
  if (!masks.length) return;

  // Deterministic pseudo-random helper so brush grain feels hand-crafted & repeatable
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  // 32-filament horsehair sumi-e brush head with organic dry-split hairs & wet core
  const FILAMENTS = 32;
  function makeBristles(seed) {
    const list = [];
    for (let i = 0; i < FILAMENTS; i++) {
      const t = i / (FILAMENTS - 1);
      // Thicker ink pressure in the belly of the brush, feathered dry tips at outer edges
      const edgeDist = Math.abs(t - 0.5) * 2;
      list.push({
        yNorm: t,
        lag: (hash(seed + i * 3.1) - 0.5) * 0.11 - edgeDist * 0.04,
        width: (0.028 + hash(seed + i * 7.3) * 0.042) * (1.15 - edgeDist * 0.35),
        freq: 2.8 + hash(seed + i * 11.7) * 5.8,
        phase: hash(seed + i * 13.9) * Math.PI * 2,
        amp: 0.008 + hash(seed + i * 17.3) * 0.02,
        drySplit: edgeDist > 0.56 || hash(seed + i * 19.1) > 0.68,
        kasureGap: hash(seed + i * 23.3) > 0.78,
        kasurePhase: 0.35 + hash(seed + i * 29.7) * 0.45,
      });
    }
    return list;
  }

  // Authentic shodo stroke velocity curve:
  // firm sumi brush press -> poised acceleration -> confident sweep -> feathered taper lift
  function shodoEase(t) {
    const c = Math.max(0, Math.min(1, t));
    if (c < 0.12) {
      const k = c / 0.12;
      return 0.065 * k * k;
    }
    if (c < 0.76) {
      const k = (c - 0.12) / 0.64;
      return 0.065 + 0.805 * (0.5 - 0.5 * Math.cos(Math.PI * k));
    }
    const k = (c - 0.76) / 0.24;
    return 0.87 + 0.13 * (1 - Math.pow(1 - k, 2.5));
  }

  const runners = masks
    .map((maskEl, idx) => {
      const img = maskEl.querySelector('img');
      if (!img) return null;
      const canvas = document.createElement('canvas');
      canvas.className = 'shodo-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText =
        'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0;';
      maskEl.appendChild(canvas);
      const mCanvas = document.createElement('canvas');
      return {
        maskEl,
        img,
        canvas,
        ctx: canvas.getContext('2d'),
        mCanvas,
        mCtx: mCanvas.getContext('2d'),
        bristles: makeBristles(idx * 131 + 17),
        idx,
      };
    })
    .filter(Boolean);

  let raf = 0;
  let playing = false;
  let startTime = 0;
  let delayTimer = 0;
  let burstStep = [0, 0];
  let bleedNodes = [];

  // Create subtle ink-wash bleed sheen glow element inside each wordmark container
  const heroJpRule = document.querySelector('.hero-jp .jp-rule');
  const heroJpVert = document.querySelector('.hero-jp .jp-vert');

  function sizeRunner(r) {
    const cw = Math.max(120, Math.round(r.maskEl.clientWidth || r.img.naturalWidth || 420));
    const aspect =
      r.img.naturalHeight && r.img.naturalWidth ? r.img.naturalHeight / r.img.naturalWidth : 0.3;
    const ch = Math.max(40, Math.round(cw * aspect));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(cw * dpr);
    const th = Math.round(ch * dpr);
    if (r.canvas.width !== tw || r.canvas.height !== th) {
      r.canvas.width = tw;
      r.canvas.height = th;
      r.mCanvas.width = tw;
      r.mCanvas.height = th;
    }
    return { tw, th, cw, ch };
  }

  function paintFrame(r, progress) {
    if (!r.img.complete || !r.img.naturalWidth || !r.ctx || !r.mCtx) return;
    const { tw, th } = sizeRunner(r);
    const ctx = r.ctx;
    const mCtx = r.mCtx;
    const ep = shodoEase(progress);

    // 1. Paint organic 32-hair horsehair dry-brush mask onto offscreen mCanvas
    mCtx.setTransform(1, 0, 0, 1, 0, 0);
    mCtx.clearRect(0, 0, tw, th);
    mCtx.fillStyle = '#000';

    const leadX = ep * (tw * 1.18);
    // Dense solid wet-ink body lagging behind the active filament front
    const solidW = Math.max(0, leadX - tw * 0.19);
    if (solidW > 0) {
      mCtx.fillRect(0, 0, solidW, th);
    }

    // Organic feathered brush tips & dry-brush kasure striations
    const pressureArc = Math.sin(Math.min(1, ep * 1.05) * Math.PI);
    for (const b of r.bristles) {
      // Slight diagonal slash bias (authentic Japanese brush angle ~18 deg)
      const slashBias = (0.5 - b.yNorm) * tw * 0.055;
      const tipX = leadX + slashBias + b.lag * tw * (0.45 + 0.55 * pressureArc);
      const y = b.yNorm * th;
      const wave = Math.sin(ep * b.freq * Math.PI + b.phase) * b.amp * th;
      const bh = b.width * th * (0.58 + 0.52 * pressureArc);
      const tailLen = tw * (b.drySplit ? 0.24 : 0.17);

      // Simulate brief flying-white (kasure) dry break on outer hairs during peak speed
      let kAlpha = b.drySplit ? 0.72 : 1;
      if (b.kasureGap && progress > b.kasurePhase - 0.12 && progress < b.kasurePhase + 0.12) {
        kAlpha *= 0.42;
      }

      const startX = Math.max(0, tipX - tailLen);
      mCtx.beginPath();
      mCtx.moveTo(startX, y + wave - bh * 0.78);
      mCtx.quadraticCurveTo(tipX - tailLen * 0.28, y + wave - bh * 0.56, tipX, y + wave);
      mCtx.quadraticCurveTo(tipX - tailLen * 0.28, y + wave + bh * 0.56, startX, y + wave + bh * 0.78);
      mCtx.closePath();
      mCtx.globalAlpha = kAlpha;
      mCtx.fill();

      // Tiny trailing dry-brush hair flick ahead of the main tip
      if (b.drySplit && progress > 0.08 && progress < 0.9) {
        const flickLen = tw * (0.025 + 0.02 * Math.sin(ep * 11 + b.phase));
        mCtx.globalAlpha = 0.48;
        mCtx.fillRect(tipX - 2, y + wave - Math.max(1, bh * 0.14), flickLen, Math.max(1.5, bh * 0.28));
      }
    }
    mCtx.globalAlpha = 1;

    // 2. Soft wet-ink feathered leading edge (absorbs naturally into washi paper)
    if (progress > 0.01 && progress < 0.97) {
      const fg = mCtx.createLinearGradient(
        Math.max(0, leadX - tw * 0.08),
        0,
        leadX + tw * 0.06,
        0,
      );
      fg.addColorStop(0, 'rgba(0,0,0,0.52)');
      fg.addColorStop(0.55, 'rgba(0,0,0,0.18)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      mCtx.fillStyle = fg;
      mCtx.fillRect(Math.max(0, leadX - tw * 0.08), 0, tw * 0.14, th);
    }

    // 3. Composite the real painted wordmark through the organic brush mask
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tw, th);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(r.img, 0, 0, tw, th);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(r.mCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // 4. Glossy wet-ink sumi sheen + faint warm crimson reflection along the active brush tip
    if (progress > 0.03 && progress < 0.95) {
      ctx.globalCompositeOperation = 'source-atop';
      const nibX = Math.min(tw, Math.max(0, leadX - tw * 0.04));
      const sg = ctx.createRadialGradient(nibX, th * 0.48, 0, nibX, th * 0.48, tw * 0.15);
      // JOMON sits right across the crimson sun — catch a faint ruby lacquer sheen!
      if (r.idx === 1) {
        sg.addColorStop(0, 'rgba(135, 18, 32, 0.34)');
        sg.addColorStop(0.5, 'rgba(72, 12, 20, 0.14)');
        sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        sg.addColorStop(0, 'rgba(65, 58, 52, 0.28)');
        sg.addColorStop(0.5, 'rgba(30, 26, 22, 0.10)');
        sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, tw, th);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  function finish() {
    playing = false;
    raf = 0;
    for (const r of runners) {
      r.img.style.opacity = '1';
      r.canvas.style.opacity = '0';
      r.canvas.style.transform = '';
    }
    if (heroJpRule) heroJpRule.style.clipPath = '';
    if (heroJpVert) heroJpVert.style.clipPath = '';
  }

  function stampSeal(withSound = false) {
    const seal = document.getElementById('replay-seal');
    if (!seal) return;
    const sr = seal.getBoundingClientRect();
    if (withSound) window.CrimsonSound?.sealStamp(0.14);
    window.CrimsonSplash?.burst(sr.left + sr.width * 0.5, sr.top + sr.height * 0.5, 'ink', 0.72);
    if (window.gsap) {
      seal.classList.add('seal-animating');
      gsap.fromTo(
        seal,
        { scale: 1.65, rotation: -22, opacity: 0 },
        {
          scale: 1,
          rotation: -4,
          opacity: 0.96,
          duration: 0.46,
          ease: 'back.out(2.0)',
          clearProps: 'opacity,transform',
          onComplete: () => seal.classList.remove('seal-animating'),
        },
      );
    }
    // Expanding crimson ink-bleed hanko stamp ring
    seal.classList.remove('seal-stamped');
    void seal.offsetWidth;
    seal.classList.add('seal-stamped');
  }

  // Dramatic, crisp movie-trailer timing
  const WORD_DUR = 860; // ms per brushed word
  const WORD_GAP = 250; // ms overlap between JOSHUA and JOMON
  const TOTAL_DUR = WORD_DUR + (WORD_DUR - WORD_GAP) + 80;

  function tick(now) {
    if (!playing) {
      finish();
      return;
    }
    const elapsed = now - startTime;
    const isMob = innerWidth <= 760;

    // Subtle vertical brush draw on Japanese annotation alongside first stroke
    const jpP = Math.max(0, Math.min(1, (elapsed - 160) / 680));
    if (heroJpRule) {
      heroJpRule.style.clipPath = `inset(0 0 ${((1 - jpP) * 100).toFixed(1)}% 0)`;
    }
    if (heroJpVert) {
      heroJpVert.style.clipPath = `inset(0 0 ${((1 - jpP) * 100).toFixed(1)}% 0)`;
    }

    runners.forEach((r, i) => {
      const start = i === 0 ? 0 : WORD_DUR - WORD_GAP;
      const p = Math.max(0, Math.min(1, (elapsed - start) / WORD_DUR));
      if (p <= 0) {
        r.img.style.opacity = '0';
        r.canvas.style.opacity = '1';
        r.ctx?.clearRect(0, 0, r.canvas.width, r.canvas.height);
        return;
      }
      if (p < 1) {
        r.img.style.opacity = '0';
        r.canvas.style.opacity = '1';
        paintFrame(r, p);

        // Emit subtle live ink-droplet flicks off the moving brush tip across 6 intervals
        const stepBucket = Math.floor(p * 6);
        if (stepBucket > burstStep[i] && stepBucket <= 5) {
          burstStep[i] = stepBucket;
          const rect = r.maskEl.getBoundingClientRect();
          const ep = shodoEase(p);
          const xNorm = (rect.left + rect.width * ep) / innerWidth;
          const yNorm =
            (rect.top + rect.height * (0.44 + (Math.random() - 0.5) * 0.34)) / innerHeight;
          const useRed = i === 1 && p > 0.45 && Math.random() < 0.65;
          window.CrimsonAtmosphere?.brushBurst(
            xNorm,
            yNorm,
            isMob ? 3 : 5,
            useRed ? '#d71932' : '#121211',
          );
        }
      } else {
        // Cross back cleanly to razor-sharp painted wordmark once dry
        r.img.style.opacity = '1';
        r.canvas.style.opacity = '0';
      }
    });

    if (elapsed >= TOTAL_DUR) {
      finish();
      stampSeal(false);
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function startNow(withSound) {
    if (reduced.matches || !runners.length) return;
    if (raf) cancelAnimationFrame(raf);
    if (withSound) {
      window.CrimsonSound?.brushStroke(0.86, 0.14, 420, 1480);
      setTimeout(
        () => window.CrimsonSound?.brushStroke(0.84, 0.13, 490, 1580),
        WORD_DUR - WORD_GAP,
      );
    }
    // Prepare canvases hidden so there's zero flash before stroke 0
    for (const r of runners) {
      r.img.style.opacity = '0';
      r.canvas.style.opacity = '1';
      r.ctx?.clearRect(0, 0, r.canvas.width, r.canvas.height);
    }
    burstStep = [0, 0];
    playing = true;
    startTime = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function play(withSound = false, delayMs = 0) {
    if (reduced.matches || !runners.length) return;
    if (delayTimer) {
      clearTimeout(delayTimer);
      delayTimer = 0;
    }
    const ready = runners.every((r) => r.img.complete && r.img.naturalWidth > 0);
    if (!ready) {
      // Keep images ready as soon as decoded
      Promise.all(
        runners.map(
          (r) =>
            new Promise((resolve) => {
              if (r.img.complete && r.img.naturalWidth > 0) resolve();
              else r.img.addEventListener('load', resolve, { once: true });
            }),
        ),
      ).then(() => play(withSound, delayMs));
      return;
    }
    if (delayMs > 0) {
      // Hide wordmarks gently while camera pushes inward before stroke begins
      for (const r of runners) {
        r.img.style.opacity = '0';
        r.canvas.style.opacity = '1';
        r.ctx?.clearRect(0, 0, r.canvas.width, r.canvas.height);
      }
      delayTimer = setTimeout(() => {
        delayTimer = 0;
        startNow(withSound);
      }, delayMs);
    } else {
      startNow(withSound);
    }
  }

  // Bind single authoritative replay handler to the JJ hanko seal button
  const replayBtn = document.getElementById('replay-seal');
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      if (reduced.matches) return;
      const sr = replayBtn.getBoundingClientRect();
      window.CrimsonSplash?.burst(sr.left + sr.width * 0.5, sr.top + sr.height * 0.5, 'ink', 0.9);
      window.CrimsonAtmosphere?.windGust?.(0.85);
      play(true, 0);
    });
  }

  // Safety guarantee: never leave wordmarks invisible if something stalls
  function ensureVisibleIfScrolled() {
    if (scrollY > innerHeight * 0.55 && playing) {
      finish();
    }
  }
  addEventListener('scroll', ensureVisibleIfScrolled, { passive: true });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      if (delayTimer) clearTimeout(delayTimer);
      finish();
    }
  });

  window.CrimsonShodo = {
    play: (delayMs = 0) => play(false, delayMs),
    replay: () => play(true, 0),
    finish,
  };

  // Start immediately coordinated with the movie-trailer inward camera dolly
  if (scrollY < 60) {
    play(false, 260);
  }
})();
