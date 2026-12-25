// Unified Cinematic Camera Engine — Classic Proper Sumi-e Scenery:
// 1. Crisp, fast 0.85s silk camera settle on load (zero blurry images, zero black letterbox delay!).
// 2. Physically ordered 10-plane depth dolly on scroll + fluid-head mouse camera panning.
// 3. Nested wrapper discipline: scroll/mouse transforms NEVER fight CSS sway/breathe keyframes.
// 4. Seamless porcelain horizon dissolve straight into About. Reversible & reduced-motion safe.
(() => {
  const $ = (s) => document.querySelector(s);
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (max-height: 559px)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  const hero = $('.opening');
  const scene = $('.scene');
  const camRig = $('.cam-rig');
  const heroWash = $('#hero-wash');
  const heroBridge = $('#hero-about-bridge');
  const heroBridgeThread = heroBridge?.querySelector('.hab-thread');

  const [
    peaksFar,
    topoLines,
    range,
    forestMid,
    fgSusuki,
    pineWrap,
    mapleWrap,
    mistNear,
    sun,
    sunHalo,
    torii,
    pagoda,
    subject,
    thread,
    heroCaption,
    seal,
    jpNote,
    wordStage,
    filmFrame,
  ] = [
    '.peaks-far',
    '.topo-lines',
    '.range',
    '.forest-mid',
    '.fg-susuki',
    '.pine-wrap',
    '.maple-wrap',
    '.mist-near',
    '.sun',
    '.sun-halo',
    '.torii-sumie',
    '.pagoda',
    '.traveller',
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
  function move(node, x, y, zoom = 1, turn = 0) {
    if (!node) return;
    node.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) rotate(${turn.toFixed(2)}deg) scale(${zoom.toFixed(3)})`;
  }

  let rafId = 0;
  let lastNow = performance.now();
  let smoothP = -1;
  let ptrX = 0,
    ptrY = 0,
    tPtrX = 0,
    tPtrY = 0;

  // Crisp, fast, non-blocking loading settle (0.85s) — NO blur, NO black bar delay!
  const INTRO_DUR = 0.85;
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

    if (rawP > 0.03 && introActive) {
      introElapsed = INTRO_DUR;
    }

    let introK = 1;
    if (introActive) {
      introElapsed = Math.min(INTRO_DUR, introElapsed + dt);
      introK = outQuint(introElapsed / INTRO_DUR);
      if (introElapsed >= INTRO_DUR) {
        introActive = false;
        html.classList.remove('intro-dolly');
      }
    }
    const invIntro = 1 - introK;

    // Refresh-rate-independent scroll damping
    if (smoothP < 0 || mobile) {
      smoothP = rawP;
    } else {
      const pLerp = 1 - Math.exp(-13.0 * dt);
      smoothP += (rawP - smoothP) * pLerp;
      if (Math.abs(rawP - smoothP) < 0.0005) smoothP = rawP;
    }
    const p = smoothP;

    // Silky fluid-head mouse camera panning
    const ptrLerp = 1 - Math.exp(-5.6 * dt);
    ptrX += (tPtrX - ptrX) * ptrLerp;
    ptrY += (tPtrY - ptrY) * ptrLerp;

    const push = ease(p, 0.02, 0.68);
    const split = ease(p, 0.06, 0.58);
    const px = mobile ? 0 : ptrX;
    const py = mobile ? 0 : ptrY;

    // Unified fluid-head camera rig (gentle edge-free buffer + fast load settle)
    if (camRig) {
      const rigScale = 1 + invIntro * (mobile ? 0.045 : 0.065) + (mobile ? 0 : 0.022);
      const rigY = invIntro * 0.9;
      const rigPanX = px * -1.35;
      const rigPanY = py * -0.75;
      const rigRotY = px * 1.7;
      const rigRotX = -py * 0.95;
      camRig.style.transform = `translate3d(${rigPanX.toFixed(2)}%, ${(rigY + rigPanY).toFixed(2)}%, 0) rotateX(${rigRotX.toFixed(2)}deg) rotateY(${rigRotY.toFixed(2)}deg) scale(${rigScale.toFixed(3)})`;
    }

    if (filmFrame) {
      filmFrame.style.opacity = String((0.35 + 0.65 * introK) * (1 - ease(p, 0.34, 0.62)));
      filmFrame.style.transform = `scale(${(1.03 - 0.03 * introK).toFixed(3)})`;
    }

    // Physically ordered 10-plane depth parallax + smooth cinematic scroll dolly
    move(peaksFar, px * -0.85, -1.0 * p + py * -0.4 + invIntro * 2.2, 1.0 + 0.06 * push + invIntro * 0.04);
    move(topoLines, px * -1.4, -2.0 * p + py * -0.58 + invIntro * 2.0, 1.0 + 0.08 * push + invIntro * 0.06);
    move(
      sunHalo,
      px * -2.0,
      -9 * push + py * -1.0 + invIntro * 3.0,
      1 + 0.12 * push - invIntro * 0.08,
      10 * push - invIntro * 10,
    );
    move(
      sun,
      px * -2.35,
      -11 * push + py * -1.15 + invIntro * 3.2,
      1 + 0.12 * push - invIntro * 0.06,
    );
    move(
      range,
      px * -1.95,
      -2.2 * p + py * -0.85 + invIntro * 3.5,
      1.02 + 0.12 * push + invIntro * 0.07,
    );
    move(
      torii,
      px * -2.95 - 4.8 * push - invIntro * 2.4,
      -2.8 * push + py * -1.0 + invIntro * 3.8,
      1 + 0.2 * push + invIntro * 0.09,
    );
    move(
      pagoda,
      px * -2.75 + 3.8 * push + invIntro * 2.4,
      -3.2 * push + py * -1.05 + invIntro * 3.8,
      1 + 0.17 * push + invIntro * 0.09,
    );
    move(
      forestMid,
      px * -3.3,
      -2.6 * p + py * -1.05 + invIntro * 4.2,
      1.02 + 0.17 * push + invIntro * 0.1,
    );
    if (mistNear) {
      move(
        mistNear,
        5.0 * p + px * 1.8,
        -1.0 * push + py * 0.35 + invIntro * 2.0,
        1 + 0.1 * push,
      );
    }
    move(
      subject,
      (mobile ? -1.4 * push : 0) + px * 3.6,
      -2.2 * push + py * 1.2 + invIntro * 5.2,
      1 + push * (mobile ? 0.15 : 0.25) + invIntro * 0.1,
    );
    move(
      pineWrap,
      -18 * push + px * 4.2 - invIntro * 6,
      -14 * push + py * 1.4 - invIntro * 4,
      1 + 0.28 * push + invIntro * 0.12,
      2.6 * p,
    );
    move(
      mapleWrap,
      18 * push + px * 4.8 + invIntro * 7,
      -16 * push + py * 1.55 - invIntro * 4,
      1 + 0.32 * push + invIntro * 0.14,
      -4.0 * p,
    );
    move(
      fgSusuki,
      px * 5.6,
      10 * push + py * 1.8 + invIntro * 6.5,
      1 + 0.3 * push + invIntro * 0.14,
    );

    if (wordStage && !mobile) {
      wordStage.style.transform = `translate3d(${(px * -0.7).toFixed(2)}%, ${(py * -0.5).toFixed(2)}%, 0) rotateX(${(-py * 1.6).toFixed(2)}deg) rotateY(${(px * 2.2).toFixed(2)}deg)`;
    }

    if (wordJoshua) {
      const baseY = mobile ? 0 : -5;
      move(
        wordJoshua,
        -split * (mobile ? 18 : 32) + px * -0.55,
        baseY - 17 * push,
        1 + 0.04 * push,
      );
      wordJoshua.style.opacity = String(1 - ease(p, 0.32, 0.58));
    }
    if (wordJomon) {
      const baseX = mobile ? 10 : 0;
      const baseY = mobile ? 0 : 7;
      move(
        wordJomon,
        baseX + split * (mobile ? 18 : 32) + px * -0.55,
        baseY - 17 * push,
        1 + 0.04 * push,
      );
      wordJomon.style.opacity = String(1 - ease(p, 0.32, 0.58));
    }
    if (seal && !seal.classList.contains('seal-animating')) {
      const sealIntro = introActive ? clamp((introElapsed - 0.5) / 0.32) : 1;
      seal.style.opacity = String((1 - ease(p, 0.18, 0.42)) * (0.95 * (introActive ? sealIntro : 1)));
      seal.style.transform = `translate3d(${(-8 * split + px * -5).toFixed(1)}px, ${(-14 * push + py * -4).toFixed(1)}px, 0) rotate(${(-4 - 8 * split).toFixed(2)}deg)`;
    }
    if (jpNote) {
      jpNote.style.opacity = String(0.72 * (1 - ease(p, 0.16, 0.38)));
      jpNote.style.transform = `translate3d(${(-8 * split + px * -4).toFixed(1)}px, ${(-14 * push + py * -3).toFixed(1)}px, 0)`;
    }
    if (heroWash) {
      const dissolve = ease(p, 0.62, 0.98);
      heroWash.style.opacity = dissolve.toFixed(3);
      heroWash.style.transform = `translate3d(0, ${((1 - dissolve) * 14).toFixed(2)}%, 0)`;
    }
    if (heroBridge) {
      const lift = ease(p, 0.42, 0.94);
      heroBridge.style.opacity = lift > 0.01 ? Math.min(1, lift * 1.4).toFixed(3) : '0';
      heroBridge.style.transform = `translate3d(0, ${((1 - lift) * 102).toFixed(2)}%, 0)`;
      if (heroBridgeThread) {
        const draw = ease(p, 0.46, 0.95);
        heroBridgeThread.style.strokeDashoffset = (1 - draw).toFixed(4);
      }
    }
    if (thread) {
      thread.style.transform = `translateY(${(-20 * push).toFixed(2)}%) scaleY(${(1 - ease(p, 0.44, 0.9)).toFixed(3)})`;
    }
    if (heroCaption) {
      const capFade = 1 - ease(p, 0.04, 0.22);
      const capIntro = introActive ? clamp((introElapsed - 0.14) / 0.42) : 1;
      heroCaption.style.opacity = String(capFade * outCubic(capIntro));
      heroCaption.style.transform = `translate3d(0, ${(invIntro * 12).toFixed(1)}px, 0)`;
      heroCaption.style.visibility = p > 0.25 ? 'hidden' : 'visible';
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

    const needMore =
      introActive ||
      Math.abs(rawP - smoothP) > 0.0005 ||
      (!mobile && Math.hypot(tPtrX - ptrX, tPtrY - ptrY) > 0.0025);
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

  if (finePointer.matches) {
    document.addEventListener(
      'pointermove',
      (e) => {
        if (reduce.matches || e.pointerType !== 'mouse' || scrollY > innerHeight * 1.15) return;
        tPtrX = clamp((e.clientX / innerWidth - 0.5) * 2, -1, 1);
        tPtrY = clamp((e.clientY / innerHeight - 0.5) * 2, -1, 1);
        schedule();
      },
      { passive: true },
    );
    document.addEventListener('pointerleave', () => {
      if (reduce.matches) return;
      tPtrX = 0;
      tPtrY = 0;
      schedule();
    });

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
    if (reduce.matches) {
      introActive = false;
      html.classList.remove('intro-dolly');
      [
        camRig,
        filmFrame,
        wordStage,
        peaksFar,
        topoLines,
        range,
        forestMid,
        fgSusuki,
        pineWrap,
        mapleWrap,
        mistNear,
        sun,
        sunHalo,
        torii,
        pagoda,
        subject,
        heroWash,
        heroBridge,
        heroBridgeThread,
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
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(document.body);
  setup();
})();
