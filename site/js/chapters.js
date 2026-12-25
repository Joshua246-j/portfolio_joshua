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

      // Sculpted horizon dividers (draw crisp vermilion hairline thread — zero noisy splatter dots)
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
              },
            },
          );
        }
      });

      // Clean calligraphic heading reveals + kinetic letter-spacing settle + vermilion underlines
      document.querySelectorAll('.brush-heading').forEach((heading) => {
        gsap.fromTo(
          heading,
          { clipPath: 'inset(-8% 100% -8% -2%)', x: -12, letterSpacing: '0.03em' },
          {
            clipPath: 'inset(-8% -2% -8% -2%)',
            x: 0,
            letterSpacing: '-0.028em',
            duration: 0.56,
            ease: 'power3.out',
            clearProps: 'clipPath,transform,letterSpacing',
            scrollTrigger: {
              trigger: heading,
              start: 'top 96%',
              toggleActions: 'play none none none',
              once: true,
            },
          },
        );
      });
      // Subtle kinetic scrub on project lead copy & snapshot strip
      document.querySelectorAll('#projects article').forEach((article) => {
        const lead = article.querySelector('.copy .lead');
        const snap = article.querySelector('.proj-snap');
        if (lead) {
          gsap.fromTo(
            lead,
            { opacity: 0.35, y: 14 },
            {
              opacity: 1,
              y: 0,
              duration: 0.52,
              ease: 'power3.out',
              clearProps: 'opacity,transform',
              scrollTrigger: { trigger: lead, start: 'top 95%', toggleActions: 'play none none none', once: true },
            },
          );
        }
        if (snap) {
          gsap.fromTo(
            snap,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.42,
              ease: 'power2.out',
              clearProps: 'opacity,transform',
              scrollTrigger: { trigger: snap, start: 'top 95%', toggleActions: 'play none none none', once: true },
            },
          );
        }
      });
      // Scroll-drawn crimson horizon progress lines under each Experience milestone
      document.querySelectorAll('.exp-item').forEach((item) => {
        gsap.fromTo(
          item,
          { '--exp-line': 0 },
          {
            '--exp-line': 1,
            ease: 'none',
            scrollTrigger: {
              trigger: item,
              start: 'top 92%',
              end: 'top 46%',
              scrub: desktop ? 0.35 : true,
            },
          },
        );
      });
      // Scrubbed inner parallax depth on About portrait composition
      if (desktop && document.querySelector('#about .about-portrait')) {
        track('#about', 'top bottom', 'bottom top')
          .fromTo('.portrait-sun', { yPercent: -6 }, { yPercent: 8 }, 0)
          .fromTo('.alias', { yPercent: 8 }, { yPercent: -8 }, 0)
          .fromTo('.portrait-img', { yPercent: -3 }, { yPercent: 4 }, 0);
      }
      // Subtle scroll-linked hero caption baseline lift on first load (no permanent hiding)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && scrollY < 80) {
        gsap.fromTo(
          '.hero-caption .role-main',
          { clipPath: 'inset(0 0 100% 0)', y: 10 },
          { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.62, delay: 0.16, ease: 'power3.out', clearProps: 'clipPath,transform' },
        );
      }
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

      // About portrait & editorial spread reveal (settles immediately so crimson sun is always framed!)
      gsap.fromTo(
        '.about-portrait',
        { clipPath: 'inset(0 12% 0 0)' },
        {
          clipPath: 'inset(0 0% 0 0)',
          duration: 0.52,
          ease: 'power3.out',
          clearProps: 'clipPath',
          scrollTrigger: { trigger: '#about', start: 'top 95%', toggleActions: 'play none none none', once: true },
        },
      );
      gsap.from('.portrait-sun', {
        yPercent: 6,
        scale: 0.94,
        duration: 0.65,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#about', start: 'top 95%', toggleActions: 'play none none none', once: true },
      });
      gsap.from('.portrait-img', {
        scale: 1.05,
        yPercent: 2,
        duration: 0.65,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#about', start: 'top 95%', toggleActions: 'play none none none', once: true },
      });
      gsap.from('.alias', {
        xPercent: -10,
        duration: 0.62,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#about', start: 'top 95%', toggleActions: 'play none none none', once: true },
      });
      gsap.from('.portrait-rule', {
        scaleX: 0,
        transformOrigin: 'left',
        duration: 0.48,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#about', start: 'top 95%', toggleActions: 'play none none none', once: true },
      });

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

      // Additional GitHub Engineering Work cards crisp stagger
      if (document.querySelector('.more-work-grid')) {
        gsap.from('.mw-card', {
          opacity: 0,
          y: 14,
          stagger: 0.05,
          duration: 0.34,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: '.more-work-grid', start: 'top 95%', toggleActions: 'play none none none', once: true },
        });
      }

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
