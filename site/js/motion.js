// Reversible multi-plane cinematic camera + frame-crossfaded ink wipe
(() => {
  const $ = (s) => document.querySelector(s);
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (max-height: 559px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  const hero = $('.opening');
  const scene = $('.scene');
  const heroWash = $('#hero-wash');
  const inkCanvas = $('#ink-wipe-canvas');
  const [cloudsFar, peaksFar, topoLines, range, forestMid, fgSusuki, pineLeft, mistFar, mistNear, sun, sunHalo, torii, pagoda, subject, maple, ink, thread, heroCaption, seal, jpNote] = [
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
    '.ink',
    '.thread',
    '.hero-caption',
    '.seal',
    '.hero-jp',
  ].map($);
  const wordJoshua = $('.word-joshua');
  const wordJomon = $('.word-jomon');
  const projects = $('#projects');
  const fabric = $('#fabric');
  const stock = $('#stock');
  const contact = $('#contact');

  const clamp = (n) => Math.max(0, Math.min(1, n));
  function ease(n, from, to) {
    const v = clamp((n - from) / (to - from));
    return v * v * (3 - 2 * v);
  }
  function move(node, x, y, zoom = 1, turn = 0) {
    if (!node) return;
    node.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) rotate(${turn.toFixed(2)}deg) scale(${zoom.toFixed(3)})`;
  }

  let queued = false;
  let last = -1;

  let ptrX = 0,
    ptrY = 0,
    tPtrX = 0,
    tPtrY = 0,
    ptrRaf = 0;

  // --- 12-FRAME ORGANIC SUMI-E INK WIPE CANVAS (smooth dual-frame crossfade) ---
  const inkSheet = new Image();
  inkSheet.decoding = 'async';
  let inkSheetReady = false;
  let inkCtx = null;
  let inkW = 0;
  let inkH = 0;
  if (inkCanvas) {
    inkCtx = inkCanvas.getContext('2d');
    inkSheet.onload = () => {
      inkSheetReady = true;
      last = -1;
      schedule();
    };
    inkSheet.src = 'art/ink-wipe-sheet.webp';
  }
  function paintInkWipe(fill) {
    if (!ink || !inkCtx || !inkCanvas) return;
    if (fill <= 0.004) {
      ink.style.opacity = '0';
      return;
    }
    const cw = inkCanvas.clientWidth || innerWidth;
    const ch = inkCanvas.clientHeight || innerHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const tw = Math.round(cw * dpr);
    const th = Math.round(ch * dpr);
    if (inkCanvas.width !== tw || inkCanvas.height !== th) {
      inkCanvas.width = tw;
      inkCanvas.height = th;
      inkW = cw;
      inkH = ch;
    }
    inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    inkCtx.clearRect(0, 0, cw, ch);
    ink.style.opacity = '1';

    if (!inkSheetReady || fill >= 0.992) {
      inkCtx.globalAlpha = fill >= 0.992 ? 1 : Math.min(1, fill * 1.15);
      const grad = inkCtx.createLinearGradient(0, ch * (1 - fill * 1.35), 0, ch);
      grad.addColorStop(0, 'rgba(9,9,9,0)');
      grad.addColorStop(0.45, 'rgba(9,9,9,0.75)');
      grad.addColorStop(1, '#090909');
      inkCtx.fillStyle = fill >= 0.992 ? '#090909' : grad;
      inkCtx.fillRect(0, 0, cw, ch);
      inkCtx.globalAlpha = 1;
      return;
    }

    const total = 12;
    const cols = 4;
    const fw = inkSheet.naturalWidth / 4;
    const fh = inkSheet.naturalHeight / 3;
    const exact = fill * (total - 1);
    const i0 = Math.floor(exact);
    const i1 = Math.min(total - 1, i0 + 1);
    const frac = exact - i0;

    // Crossfade two adjacent sprite frames for silky organic ink-bloom reveal
    const drawCell = (idx, alpha) => {
      const c = idx % cols;
      const r = Math.floor(idx / cols);
      inkCtx.globalAlpha = alpha;
      inkCtx.drawImage(inkSheet, c * fw, r * fh, fw, fh, 0, 0, cw, ch);
    };
    inkCtx.globalCompositeOperation = 'lighter';
    drawCell(i0, 1 - frac);
    if (i1 !== i0) drawCell(i1, frac);
    inkCtx.globalCompositeOperation = 'source-over';
    if (fill > 0.88) {
      inkCtx.globalAlpha = ease(fill, 0.88, 0.992);
      inkCtx.fillStyle = '#090909';
      inkCtx.fillRect(0, 0, cw, ch);
    }
    inkCtx.globalAlpha = 1;
  }

  let smoothP = -1;
  function paint() {
    queued = false;
    if (reduce.matches || !hero || !scene) return;
    const vh = innerHeight;
    const mobile = innerWidth <= 760;
    const rawP = clamp(
      -hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - scene.offsetHeight),
    );
    // Gentle velocity-damped glide on desktop (native scrollbar untouched)
    let p = rawP;
    if (!mobile && smoothP >= 0 && Math.abs(rawP - smoothP) < 0.35 && Math.abs(rawP - smoothP) > 0.0006) {
      smoothP += (rawP - smoothP) * 0.22;
      p = smoothP;
      schedule();
    } else {
      smoothP = rawP;
    }

    const push = ease(p, 0.04, 0.62);
    const split = ease(p, 0.08, 0.56);
    const wipe = ease(p, 0.40, 0.99);
    const px = mobile ? 0 : ptrX;
    const py = mobile ? 0 : ptrY;

    if (last !== p || Math.abs(px) > 0.01 || Math.abs(py) > 0.01) {
      last = p;
      // Independent multi-plane camera dolly, depth separation & lateral breeze pan
      move(cloudsFar, -5 * p + px * -0.25, -0.5 * p, 1.0 + 0.03 * push);
      move(peaksFar, px * -0.45, -0.8 * p + py * -0.25, 1.0 + 0.05 * push);
      move(topoLines, px * -0.65, -2.2 * p + py * -0.35, 1.0 + 0.08 * push);
      move(sunHalo, px * -0.95, -11 * push + py * -0.6, 1 + 0.14 * push, 12 * push);
      move(sun, px * -1.1, -13 * push + py * -0.7, 1 + 0.13 * push);
      move(range, px * -0.9, -1.8 * p + py * -0.5, 1.02 + 0.1 * push);
      move(torii, px * -1.35 - 5 * push, -3.2 * push + py * -0.65, 1 + 0.2 * push);
      move(pagoda, px * -1.25 + 4 * push, -3.8 * push + py * -0.75, 1 + 0.16 * push);
      move(mistFar, -8 * p + px * 0.9, -4.5 * push, 1 + 0.18 * push);
      move(forestMid, px * -1.55, -2.5 * push + py * -0.7, 1.01 + 0.16 * push);
      if (mistNear) move(mistNear, 7 * p + px * 1.4, -2 * push, 1 + 0.1 * push);
      move(subject, (mobile ? -3 * push : 0) + px * 1.85, -3.5 * push + py * 0.85, 1 + push * (mobile ? 0.18 : 0.28));
      move(pineLeft, -16 * push + px * 2.1, -18 * push + py * 0.9, 1 + 0.34 * push, 4 * p);
      move(maple, 18 * push + px * 2.4, -22 * push + py * 1.0, 1 + 0.4 * push, -6 * p);
      move(fgSusuki, px * 2.8, 10 * push + py * 1.1, 1 + 0.32 * push);

      if (wordJoshua) {
        const baseY = mobile ? 0 : -6;
        move(wordJoshua, -split * (mobile ? 18 : 34) + px * -0.5, baseY - 18 * push, 1 + 0.04 * push);
        wordJoshua.style.opacity = String(1 - ease(p, 0.34, 0.62));
      }
      if (wordJomon) {
        const baseX = mobile ? 10 : 0;
        const baseY = mobile ? 0 : 8;
        move(wordJomon, baseX + split * (mobile ? 18 : 34) + px * -0.5, baseY - 18 * push, 1 + 0.04 * push);
        wordJomon.style.opacity = String(1 - ease(p, 0.34, 0.62));
      }
      if (seal) {
        seal.style.opacity = String(1 - ease(p, 0.16, 0.42));
        seal.style.transform = `translate3d(${-8 * split}px, ${-18 * push}px, 0) rotate(${-4 - 10 * split}deg)`;
      }
      if (jpNote) {
        jpNote.style.opacity = String(0.78 * (1 - ease(p, 0.14, 0.38)));
        jpNote.style.transform = `translate3d(${-10 * split}px, ${-18 * push}px, 0)`;
      }
      if (ink) {
        // Hide noisy streaked overlay; use silky warm-paper horizon mist dissolve into #about
        ink.style.opacity = '0';
      }
      if (heroWash) {
        const dissolve = ease(p, 0.42, 0.96);
        heroWash.style.opacity = dissolve.toFixed(3);
        heroWash.style.transform = `translate3d(0, ${((1 - dissolve) * 18).toFixed(2)}%, 0)`;
      }
      if (thread) {
        thread.style.transform = `translateY(${(-22 * push).toFixed(2)}%) scaleY(${(1 - ease(p, 0.45, 0.95)).toFixed(3)})`;
      }
      if (heroCaption) {
        // Fade cleanly early before silhouettes rise over the caption text
        heroCaption.style.opacity = String(1 - ease(p, 0.03, 0.18));
        heroCaption.style.visibility = p > 0.22 ? 'hidden' : 'visible';
      }

    }

    // Chapter scroll cues (2 focused projects + contact line)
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
  }

  function schedule() {
    if (!queued && !reduce.matches) {
      queued = true;
      requestAnimationFrame(paint);
    }
  }

  if (finePointer.matches) {
    document.addEventListener(
      'pointermove',
      (e) => {
        if (reduce.matches || e.pointerType !== 'mouse' || scrollY > innerHeight * 1.15) return;
        tPtrX = (e.clientX / innerWidth - 0.5) * 2;
        tPtrY = (e.clientY / innerHeight - 0.5) * 2;
        if (!ptrRaf) {
          const step = () => {
            ptrX += (tPtrX - ptrX) * 0.065;
            ptrY += (tPtrY - ptrY) * 0.065;
            paint();
            if (Math.hypot(tPtrX - ptrX, tPtrY - ptrY) > 0.004) ptrRaf = requestAnimationFrame(step);
            else ptrRaf = 0;
          };
          ptrRaf = requestAnimationFrame(step);
        }
      },
      { passive: true },
    );
  }

  function setup() {
    html.classList.toggle('cinematic', !reduce.matches);
    last = smoothP = -1;
    if (reduce.matches) {
      projects?.removeAttribute('style');
      [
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
        ink,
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
    last = -1;
    schedule();
  });
  addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(document.body);
  setup();
  function runBrushIntro() {
    if (reduce.matches || !window.gsap || scrollY > 40) return;
    if (wordJoshua && wordJomon) {
      gsap.fromTo(
        wordJoshua,
        { clipPath: 'inset(-8% 102% -8% -4%)' },
        { clipPath: 'inset(-8% -4% -8% -4%)', duration: 0.56, ease: 'power3.out', clearProps: 'clipPath' },
      );
      gsap.fromTo(
        wordJomon,
        { clipPath: 'inset(-8% 102% -8% -4%)' },
        {
          clipPath: 'inset(-8% -4% -8% -4%)',
          duration: 0.56,
          delay: 0.18,
          ease: 'power3.out',
          clearProps: 'clipPath',
          onComplete: () => window.CrimsonAtmosphere?.brushBurst(0.84, 0.34, 7, '#d71932'),
        },
      );
    }
    if (seal) {
      gsap.fromTo(
        seal,
        { scale: 1.38, rotation: -16, opacity: 0 },
        { scale: 1, rotation: -4, opacity: 0.96, duration: 0.42, delay: 0.46, ease: 'back.out(1.7)', clearProps: 'opacity,transform' },
      );
    }
  }

  // Click JJ seal to replay the synchronized calligraphic brush-painting reveal + ink flecks
  const replayBtn = $('#replay-seal');
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      if (reduce.matches || !window.gsap) return;
      window.CrimsonSound?.brushStroke(0.86, 0.13, 440, 1460);
      window.CrimsonAtmosphere?.brushBurst(0.14, 0.30, 12, '#0d0d0c');
      gsap.fromTo(
        wordJoshua,
        { clipPath: 'inset(-8% 102% -8% -4%)' },
        {
          clipPath: 'inset(-8% -4% -8% -4%)',
          duration: 0.62,
          ease: 'power2.inOut',
          clearProps: 'clipPath',
          onComplete: () => window.CrimsonAtmosphere?.brushBurst(0.45, 0.32, 8, '#0d0d0c'),
        },
      );
      gsap.fromTo(
        wordJomon,
        { clipPath: 'inset(-8% 102% -8% -4%)' },
        {
          clipPath: 'inset(-8% -4% -8% -4%)',
          duration: 0.62,
          delay: 0.22,
          ease: 'power2.inOut',
          clearProps: 'clipPath',
          onStart: () => {
            window.CrimsonSound?.brushStroke(0.82, 0.12, 480, 1520);
            window.CrimsonAtmosphere?.brushBurst(0.56, 0.34, 12, '#0d0d0c');
          },
          onComplete: () => {
            window.CrimsonSound?.sealStamp(0.12);
            window.CrimsonAtmosphere?.brushBurst(0.88, 0.34, 9, '#d71932');
          },
        },
      );
      gsap.fromTo(replayBtn, { scale: 0.72, rotation: -18 }, { scale: 1, rotation: -4, duration: 0.42, ease: 'back.out(1.8)' });
    });
  }
  runBrushIntro();
})();
