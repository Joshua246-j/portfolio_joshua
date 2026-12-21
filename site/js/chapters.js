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

      // Selected Works (2 focused projects)
      document.querySelectorAll('article').forEach((article, index) => {
        const side = index % 2 ? 1 : -1;
        const fig = article.querySelector('figure');
        track(article, 'top bottom', 'bottom top')
          .fromTo(fig, { '--read': '0%' }, { '--read': '100%' }, 0)
          .fromTo(article.querySelector('.folio'), { yPercent: 22 }, { yPercent: -28 }, 0);
        track(article, 'top 94%', 'top 36%').from(
          article.querySelector('h3'),
          { clipPath: side === 1 ? 'inset(0 0 0 55%)' : 'inset(0 55% 0 0)', xPercent: side * 4 },
          0,
        );
      });

      track('#stock').from('.market', {
        clipPath: 'polygon(14% 0,100% 0,86% 100%,0 100%)',
        scale: 0.94,
        rotation: desktop ? -1.5 : 0,
      });

      // About portrait & editorial spread reveal
      const about = track('#about', 'top 96%', desktop ? 'top 12%' : 'top 26%');
      about
        .fromTo(
          '.about-portrait',
          { clipPath: 'polygon(0 0,12% 0,0 28%,0 100%)' },
          { clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', duration: 0.85 },
          0,
        )
        .from('.portrait-sun', { yPercent: 40, scale: 0.7, duration: 0.9 }, 0)
        .from('.portrait-img', { scale: 1.16, yPercent: 6, duration: 1 }, 0)
        .from('.alias', { xPercent: -34, duration: 1 }, 0)
        .from('.portrait-rule', { scaleX: 0, transformOrigin: 'left', duration: 0.65 }, 0.25)
        .from('#about h2', { xPercent: desktop ? -12 : 4, duration: 0.7 }, 0.16);

      // Animated Skills & Architecture pathways
      document.querySelectorAll('.pathway-row').forEach((row, i) => {
        const line = row.querySelector('.pw-line path');
        const nodes = row.querySelectorAll('.pw-nodes li');
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: 'top 90%',
            end: 'top 58%',
            toggleActions: 'play none none reverse',
          },
        });
        if (line) {
          tl.fromTo(
            line,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.65, ease: 'power2.out' },
            i * 0.05,
          );
        }
        tl.from(
          nodes,
          { opacity: 0, y: 12, stagger: 0.05, duration: 0.38, ease: 'power2.out' },
          i * 0.05 + 0.06,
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
            duration: 0.9,
            ease: 'power2.out',
            scrollTrigger: { trigger: p, start: 'top 92%', toggleActions: 'play none none reverse' },
          },
        );
      });

      // Staggered editorial Experience & Leadership rows
      gsap.from('.exp-item', {
        opacity: 0,
        y: 20,
        stagger: 0.06,
        duration: 0.5,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.exp-list', start: 'top 88%', toggleActions: 'play none none reverse' },
      });

      // Certificates 3D gallery fan-out entrance
      track('#certifications', 'top bottom', 'top 18%')
        .from('#certifications h2', { xPercent: desktop ? 10 : 3 }, 0)
        .from('.archive-line', { scaleX: 0.05, transformOrigin: 'left' }, 0)
        .from('.rail', { rotationX: 16, transformPerspective: 1300, yPercent: 10 }, 0);

      // Contact closing scene (sumi-e forest, Torii & drifting fog parallax)
      track('#contact', 'top bottom', 'bottom bottom')
        .from('.setting', { yPercent: 55, scale: 0.86 }, 0)
        .from('.horizon-forest', { yPercent: 18, scale: 1.04 }, 0)
        .from('.horizon-torii', { xPercent: -10, yPercent: 12 }, 0)
        .from('.horizon-traveller', { xPercent: 12, yPercent: 10, scale: 1.08 }, 0)
        .fromTo('.horizon', { backgroundPosition: '50% 0%' }, { backgroundPosition: '50% 100%' }, 0);

      gsap.from('.contact-line', {
        clipPath: 'inset(-8% 100% -8% -2%)',
        stagger: 0.09,
        duration: 0.45,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#contact',
          start: 'top 92%',
          toggleActions: 'play none none reverse',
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
