// Smooth scrubbed ScrollTrigger chapter choreography (native scroll preserved)
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  const plugins = [ScrollTrigger];
  if (window.DrawSVGPlugin) plugins.push(DrawSVGPlugin);
  gsap.registerPlugin(...plugins);

  const media = gsap.matchMedia();
  media.add(
    {
      desktop: '(min-width:851px)',
      compact: '(max-width:850px)',
      motion: '(prefers-reduced-motion:no-preference)',
    },
    (context) => {
      if (!context.conditions.motion) return;
      const desktop = context.conditions.desktop;

      const track = (trigger, start = 'top 95%', end = 'top 22%') =>
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger, start, end, scrub: desktop ? 0.4 : true, invalidateOnRefresh: true },
        });

      // Selected Works (fast, crisp brush-sweep reveal so titles are never stuck clipped)
      document.querySelectorAll('#projects article').forEach((article, index) => {
        const side = index % 2 ? 1 : -1;
        const fig = article.querySelector('figure');
        track(article, 'top bottom', 'bottom top')
          .fromTo(fig, { '--read': '0%' }, { '--read': '100%' }, 0)
          .fromTo(article.querySelector('.folio'), { yPercent: 14 }, { yPercent: -16 }, 0);
        track(article, 'top 98%', 'top 74%').from(
          article.querySelector('h3'),
          { clipPath: side === 1 ? 'inset(0 0 0 18%)' : 'inset(0 18% 0 0)', xPercent: side * 2 },
          0,
        );
      });

      track('#stock', 'top 98%', 'top 68%').from('.market', {
        clipPath: 'polygon(6% 0,100% 0,94% 100%,0 100%)',
        scale: 0.97,
        rotation: desktop ? -0.8 : 0,
      });

      // Sumi-e Ink Splash section transition bridges (paint vermilion thread + trigger splash!)
      document.querySelectorAll('.ink-bridge').forEach((bridge) => {
        const path = bridge.querySelector('.bridge-thread');
        if (path) {
          gsap.fromTo(
            path,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: bridge,
                start: 'top 98%',
                end: 'top 42%',
                scrub: desktop ? 0.35 : true,
                onEnter: () => {
                  if (bridge.dataset.splashed === '1') return;
                  bridge.dataset.splashed = '1';
                  bridge.classList.add('is-splashed');
                  const r = bridge.getBoundingClientRect();
                  window.CrimsonSplash?.burst(null, r.top + r.height * 0.5, bridge.dataset.splashTone || 'ink');
                },
              },
            },
          );
        }
      });

      // Calligraphic brush-stroke heading wipes + vermilion underlines (crisp, permanent!)
      document.querySelectorAll('.brush-heading').forEach((heading) => {
        gsap.fromTo(
          heading,
          { clipPath: 'inset(-8% 100% -8% -2%)', x: -12 },
          {
            clipPath: 'inset(-8% -2% -8% -2%)',
            x: 0,
            duration: 0.48,
            ease: 'power3.out',
            clearProps: 'clipPath,transform',
            scrollTrigger: {
              trigger: heading,
              start: 'top 96%',
              toggleActions: 'play none none none',
              once: true,
              onEnter: () => {
                const r = heading.getBoundingClientRect();
                const onDark = Boolean(heading.closest('.dark'));
                window.CrimsonSplash?.burst(r.left + r.width * 0.28, r.top + r.height * 0.55, onDark ? 'paper' : 'ink');
              },
            },
          },
        );
      });
      document.querySelectorAll('.brush-underline path').forEach((path) => {
        gsap.fromTo(
          path,
          { strokeDasharray: 1, strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            duration: 0.5,
            delay: 0.14,
            ease: 'power2.out',
            scrollTrigger: { trigger: path, start: 'top 96%', toggleActions: 'play none none none', once: true },
          },
        );
      });

      // About portrait & editorial spread reveal (fast entry right after hero!)
      const about = track('#about', 'top 98%', desktop ? 'top 64%' : 'top 72%');
      about
        .fromTo(
          '.about-portrait',
          { clipPath: 'inset(0 16% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: 0.55 },
          0,
        )
        .from('.portrait-sun', { yPercent: 18, scale: 0.88, duration: 0.6 }, 0)
        .from('.portrait-img', { scale: 1.07, yPercent: 3, duration: 0.65 }, 0)
        .from('.alias', { xPercent: -14, duration: 0.65 }, 0)
        .from('.portrait-rule', { scaleX: 0, transformOrigin: 'left', duration: 0.4 }, 0.1);

      // Quick-Facts recruiter cards crisp stagger
      gsap.from('.qf-card', {
        opacity: 0,
        y: 12,
        stagger: 0.04,
        duration: 0.3,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: '.quick-facts', start: 'top 96%', toggleActions: 'play none none none', once: true },
      });

      // Layered editorial cutout shutter curtains (portrait + project plates)
      document.querySelectorAll('.shutter-curtain').forEach((curtain) => {
        gsap.fromTo(
          curtain,
          { scaleX: 1, transformOrigin: 'right center' },
          {
            scaleX: 0,
            duration: 0.72,
            ease: 'power4.inOut',
            scrollTrigger: {
              trigger: curtain.closest('.shutter-frame') || curtain,
              start: 'top 92%',
              toggleActions: 'play none none none',
              once: true,
            },
          },
        );
      });

      // Verified Core Capabilities proof cards crisp stagger
      gsap.from('.cap-card', {
        opacity: 0,
        y: 14,
        stagger: 0.06,
        duration: 0.36,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: '.cap-grid', start: 'top 95%', toggleActions: 'play none none none', once: true },
      });

      // Animated Skills & Architecture pathways (snappy, permanent once revealed!)
      document.querySelectorAll('.pathway-row').forEach((row) => {
        const line = row.querySelector('.pw-line path');
        const nodes = row.querySelectorAll('.pw-nodes li');
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: 'top 97%',
            toggleActions: 'play none none none',
            once: true,
          },
        });
        if (line) {
          tl.fromTo(
            line,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.36, ease: 'power2.out' },
            0,
          );
        }
        tl.from(
          nodes,
          { opacity: 0, y: 8, stagger: 0.018, duration: 0.24, ease: 'power2.out', clearProps: 'opacity,transform' },
          0.02,
        );
      });

      // Drifting horizontal ghost typography marquees
      document.querySelectorAll('.ghost-track').forEach((el) => {
        const dir = el.dataset.marquee === 'right' ? 1 : -1;
        track(el.closest('section'), 'top bottom', 'bottom top').fromTo(
          el,
          { xPercent: dir * -12 },
          { xPercent: dir * 6 },
        );
      });

      // Architectural SVG focus hairline rules
      document.querySelectorAll('.focus-rule path').forEach((p) => {
        gsap.fromTo(
          p,
          { strokeDasharray: 1, strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            duration: 0.72,
            ease: 'power2.out',
            scrollTrigger: { trigger: p, start: 'top 94%', toggleActions: 'play none none none', once: true },
          },
        );
      });

      // Staggered editorial Experience & Leadership rows (stay permanently visible)
      gsap.from('.exp-item', {
        opacity: 0,
        y: 12,
        stagger: 0.03,
        duration: 0.3,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: '.exp-list', start: 'top 96%', toggleActions: 'play none none none', once: true },
      });

      // Certificates 3D gallery fan-out entrance (completes fast for sharp browsing)
      track('#certifications', 'top 98%', 'top 66%')
        .from('.archive-line', { scaleX: 0.25, transformOrigin: 'left' }, 0)
        .from('.rail', { rotationX: 8, transformPerspective: 1300, yPercent: 4 }, 0);

      // Contact closing scene (sumi-e forest, Torii & drifting fog parallax)
      track('#contact', 'top bottom', 'bottom bottom')
        .from('.setting', { yPercent: 40, scale: 0.9 }, 0)
        .from('.horizon-forest', { yPercent: 12, scale: 1.03 }, 0)
        .from('.horizon-torii', { xPercent: -6, yPercent: 8 }, 0)
        .from('.horizon-traveller', { xPercent: 8, yPercent: 6, scale: 1.05 }, 0)
        .fromTo('.horizon', { backgroundPosition: '50% 0%' }, { backgroundPosition: '50% 100%' }, 0);

      gsap.from('.contact-line', {
        clipPath: 'inset(-8% 100% -8% -2%)',
        stagger: 0.07,
        duration: 0.38,
        ease: 'power2.out',
        clearProps: 'clipPath',
        scrollTrigger: {
          trigger: '#contact',
          start: 'top 96%',
          toggleActions: 'play none none none',
          once: true,
        },
      });

      const resize = new ResizeObserver(() => ScrollTrigger.refresh());
      ['#projects', '#about', '#experience', '#certifications'].forEach((sel) => {
        const el = document.querySelector(sel);
        if (el) resize.observe(el);
      });
      return () => resize.disconnect();
    },
  );

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
