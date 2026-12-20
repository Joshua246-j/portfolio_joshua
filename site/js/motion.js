// Reversible multi-plane cinematic camera + Blender 3D Torii parallax + first-visit intro
(() => {
  const $ = (s) => document.querySelector(s);
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (max-height: 559px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  const hero = $('.opening');
  const scene = $('.scene');
  const [range, mistFar, mistNear, sun, torii, toro, pagoda, subject, maple, ink, thread, heroCaption, seal, jpNote, skip] = [
    '.range',
    '.mist-far',
    '.mist-near',
    '.sun',
    '.torii-3d',
    '.toro-3d',
    '.pagoda',
    '.traveller',
    '.maple',
    '.ink',
    '.thread',
    '.hero-caption',
    '.seal',
    '.hero-jp',
    '.intro-skip',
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
  let introTimeline = null;
  let ptrX = 0,
    ptrY = 0,
    tPtrX = 0,
    tPtrY = 0,
    ptrRaf = 0;

  function finishIntro() {
    if (introTimeline && introTimeline.progress() < 1) introTimeline.progress(1);
    html.classList.remove('intro-playing');
  }

  function beginIntro() {
    let seen = false;
    try {
      seen = sessionStorage.getItem('crimson-ink-v3-intro') === 'seen';
    } catch {}
    if (reduce.matches || seen || (location.hash && location.hash !== '#top') || !window.gsap) return;

    html.classList.add('intro-playing');
    introTimeline = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        html.classList.remove('intro-playing');
        gsap.set([wordJoshua, wordJomon], { clearProps: 'clipPath' });
        gsap.set([range, mistFar, sun, torii, pagoda, subject, maple, seal, jpNote, thread], {
          clearProps: 'opacity,scale,xPercent,yPercent,rotation,x,y',
        });
        try {
          sessionStorage.setItem('crimson-ink-v3-intro', 'seen');
        } catch {}
        last = -1;
        schedule();
      },
    });

    introTimeline
      .from(range, { opacity: 0.16, scale: 1.06, duration: 1.2 }, 0)
      .from(mistFar, { opacity: 0.04, yPercent: 6, duration: 1.8 }, 0.15)
      .from(sun, { opacity: 0, scale: 0.52, duration: 1.3 }, 0.4)
      .from(torii, { opacity: 0, xPercent: -10, yPercent: 4, duration: 1.35 }, 0.55)
      .from(pagoda, { opacity: 0, xPercent: 8, yPercent: 5, duration: 1.35 }, 0.65)
      .fromTo(
        wordJoshua,
        { clipPath: 'inset(-8% 102% -8% -4%)', opacity: 0.9 },
        { clipPath: 'inset(-8% -4% -8% -4%)', opacity: 1, duration: 1.0, ease: 'power2.inOut' },
        0.55,
      )
      .fromTo(
        wordJomon,
        { clipPath: 'inset(-8% 102% -8% -4%)', opacity: 0.9 },
        { clipPath: 'inset(-8% -4% -8% -4%)', opacity: 1, duration: 1.0, ease: 'power2.inOut' },
        1.05,
      )
      .from(jpNote, { opacity: 0, yPercent: -10, duration: 0.9 }, 1.45)
      .from(subject, { opacity: 0.12, yPercent: 7, scale: 0.95, duration: 1.45 }, 1.1)
      .from(maple, { opacity: 0, xPercent: 14, yPercent: -6, rotation: -6, duration: 1.45 }, 1.2)
      .from(thread, { strokeDashoffset: 1, duration: 1.15, ease: 'power2.out' }, 2.2)
      .from(seal, { opacity: 0, scale: 0.3, rotation: -18, duration: 0.5, ease: 'back.out(1.7)' }, 2.9)
      .to(skip, { autoAlpha: 0, duration: 0.25 }, 3.85);

    if (skip) skip.addEventListener('click', finishIntro, { once: true });
  }

  function paint() {
    queued = false;
    if (reduce.matches || !hero || !scene) return;
    const vh = innerHeight;
    const mobile = innerWidth <= 760;
    const p = clamp(
      -hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - scene.offsetHeight),
    );

    const push = ease(p, 0.05, 0.62);
    const split = ease(p, 0.2, 0.72);
    const wipe = ease(p, 0.42, 0.85);
    const px = mobile ? 0 : ptrX;
    const py = mobile ? 0 : ptrY;

    if (last !== p || Math.abs(px) > 0.01 || Math.abs(py) > 0.01) {
      last = p;
      // Independent multi-plane camera dolly & lateral pan
      move(range, px * -0.9, -1.6 * p + py * -0.5, 1.02 + 0.1 * push);
      move(sun, px * -1.9, -15 * push + py * -1.1, 1 + 0.14 * push);
      move(torii, px * -1.2 - 5 * push, -3 * push + py * -0.7, 1 + 0.24 * push);
      move(toro, px * 2.2 + 8 * push, 4 * push + py * 1.1, 1 + 0.28 * push);
      move(pagoda, px * -1.4 + 4 * push, -4 * push + py * -0.8, 1 + 0.18 * push);
      move(mistFar, -9 * p + px * 1.1, -5 * push, 1 + 0.22 * push);
      if (mistNear) move(mistNear, 6 * p, -2 * push, 1 + 0.08 * push);
      move(subject, (mobile ? -3 * push : 0) + px * 1.7, -6 * push + py * 0.8, 1 + push * (mobile ? 0.22 : 0.36));
      move(maple, 18 * push + px * 2.3, -24 * push + py * 1.0, 1 + 0.44 * push, -6 * p);

      if (wordJoshua) {
        const baseY = mobile ? 0 : -6;
        move(wordJoshua, -split * (mobile ? 12 : 25) + px * -0.5, baseY - 12 * push, 1 + 0.04 * push);
      }
      if (wordJomon) {
        const baseX = mobile ? 10 : 0;
        const baseY = mobile ? 0 : 8;
        move(wordJomon, baseX + split * (mobile ? 12 : 25) + px * -0.5, baseY - 12 * push, 1 + 0.04 * push);
      }
      if (seal) {
        seal.style.opacity = String(1 - ease(p, 0.22, 0.52));
        seal.style.transform = `translate3d(${-8 * split}px, ${-18 * push}px, 0) rotate(${-4 - 10 * split}deg)`;
      }
      if (jpNote) {
        jpNote.style.opacity = String(0.78 * (1 - ease(p, 0.18, 0.48)));
        jpNote.style.transform = `translate3d(${-10 * split}px, ${-18 * push}px, 0)`;
      }
      if (ink) {
        ink.style.transform = `rotate(${(-24 + 18 * wipe).toFixed(2)}deg) scale(${(2.65 * wipe).toFixed(3)})`;
      }
      if (thread) {
        thread.style.transform = `translateY(${(-28 * push).toFixed(2)}%) scaleY(${(1 - wipe).toFixed(3)})`;
      }
      if (heroCaption) {
        heroCaption.style.opacity = String(1 - ease(p, 0.14, 0.4));
        heroCaption.style.visibility = p > 0.44 ? 'hidden' : 'visible';
      }

      const arrival = ease(p, 0.5, 0.88);
      if (projects) {
        projects.style.setProperty('--entrance', arrival.toFixed(3));
        projects.style.setProperty('--lift', ((1 - arrival) * 12).toFixed(2) + 'svh');
        projects.classList.toggle('waiting', arrival < 0.08);
      }
    }

    // Chapter scroll cues (2 focused projects + contact line)
    if (fabric) {
      const r = fabric.getBoundingClientRect();
      if (r.top < vh + 80 && r.bottom > -80) {
        const prog = clamp((vh - r.top) / (vh + r.height));
        const rev = ease(prog, 0, 0.34);
        const tex = fabric.querySelector('.textile');
        if (tex) tex.style.clipPath = `inset(0 ${((1 - rev) * 44).toFixed(2)}% 0 0)`;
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
    last = -1;
    if (reduce.matches) {
      projects?.removeAttribute('style');
      [
        range,
        mistFar,
        mistNear,
        sun,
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
      introTimeline?.progress(1);
      html.classList.remove('intro-playing');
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
  beginIntro();
  // Click JJ seal to replay the calligraphic brush-painting reveal + whoosh
  const replayBtn = $('#replay-seal');
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      if (reduce.matches || !window.gsap) return;
      window.CrimsonSound?.whoosh(0.55, 0.13);
      gsap.fromTo(
        wordJoshua,
        { clipPath: 'inset(-8% 102% -8% -4%)' },
        { clipPath: 'inset(-8% -4% -8% -4%)', duration: 0.85, ease: 'power2.inOut', clearProps: 'clipPath' },
      );
      gsap.fromTo(
        wordJomon,
        { clipPath: 'inset(-8% 102% -8% -4%)' },
        { clipPath: 'inset(-8% -4% -8% -4%)', duration: 0.85, delay: 0.32, ease: 'power2.inOut', clearProps: 'clipPath', onComplete: () => window.CrimsonSound?.clack(0.11) },
      );
      gsap.fromTo(replayBtn, { scale: 0.72, rotation: -18 }, { scale: 1, rotation: -4, duration: 0.45, ease: 'back.out(1.8)' });
    });
  }

  addEventListener(
    'scroll',
    () => {
      if (scrollY > 5) finishIntro();
    },
    { passive: true, once: true },
  );
})();
