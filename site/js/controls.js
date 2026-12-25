(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

  // --- Mobile menu ---
  const menu = $('.menu'),
    nav = $('#links'),
    header = $('#site-header');
  const setMenu = (open) => {
    if (nav.classList.contains('open') === open) return;
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
  };
  matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));
  header.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  menu.onclick = () => setMenu(!nav.classList.contains('open'));
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && !nav.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  $$('#links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  // --- Scroll-linked crimson progress thread + adaptive header & mobile dock contrast ---
  const progressFill = $('#progress-fill');
  const mobileDock = $('#mobile-dock');
  const chapterHud = $('#chapter-hud');
  const hudNum = $('#hud-num');
  const hudLabel = $('#hud-label');
  const chapterLabels = {
    about: ['01', 'About'],
    skills: ['01', 'Skills'],
    projects: ['02', 'Projects'],
    experience: ['03', 'Experience'],
    certifications: ['04', 'Certificates'],
    contact: ['05', 'Contact'],
  };
  const chapters = ['about', 'skills', 'projects', 'experience', 'certifications', 'contact']
    .map((id) => ({ id, el: document.getElementById(id), dark: id === 'projects' || id === 'certifications' }))
    .filter((c) => c.el);
  const navLinks = $$('[data-nav]');
  let chromeQueued = false;
  function updateChrome() {
    chromeQueued = false;
    const docMax = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    if (progressFill) progressFill.style.transform = `scaleX(${Math.max(0, Math.min(1, scrollY / docMax)).toFixed(4)})`;

    const probeY = Math.min(header.offsetHeight + 24, innerHeight * 0.25);
    const dockProbeY = innerHeight - 40;
    let currentId = '';
    let onDark = false;
    let dockDark = false;
    for (const c of chapters) {
      const r = c.el.getBoundingClientRect();
      if (r.top <= probeY && r.bottom >= probeY) {
        currentId = c.id;
        onDark = c.dark;
      }
      if (r.top <= dockProbeY && r.bottom >= dockProbeY) {
        dockDark = c.dark;
      }
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 40) {
      currentId = 'contact';
      dockDark = false;
    }
    header.classList.toggle('on-dark', onDark);
    if (mobileDock) mobileDock.classList.toggle('on-dark', dockDark);
    navLinks.forEach((a) => a.classList.toggle('active', a.dataset.nav === currentId));
    if (chapterHud) {
      const showHud = Boolean(currentId) && scrollY > innerHeight * 0.45;
      chapterHud.classList.toggle('is-visible', showHud);
      chapterHud.classList.toggle('on-dark', dockDark);
      if (currentId && chapterLabels[currentId]) {
        if (hudNum) hudNum.textContent = chapterLabels[currentId][0];
        if (hudLabel) hudLabel.textContent = chapterLabels[currentId][1];
      }
    }
  }
  function scheduleChrome() {
    if (!chromeQueued) {
      chromeQueued = true;
      requestAnimationFrame(updateChrome);
    }
  }
  addEventListener('scroll', scheduleChrome, { passive: true });
  addEventListener('resize', scheduleChrome, { passive: true });
  updateChrome();

  // --- Interactive FabricVision beam sweep on hover/touch ---
  const textile = $('.textile');
  const fabricArticle = $('#fabric');
  if (textile && fabricArticle) {
    const moveBeam = (clientX) => {
      const r = textile.getBoundingClientRect();
      const pct = Math.max(3, Math.min(97, ((clientX - r.left) / r.width) * 100));
      fabricArticle.style.setProperty('--scan', pct.toFixed(1) + '%');
    };
    textile.addEventListener('pointermove', (e) => moveBeam(e.clientX), { passive: true });
  }

  // --- StockAI screen tabs synced with horizontal swipe ---
  const market = $('.market');
  const marketTabs = $$('.market-tabs button');
  const swap = $('.swap');
  if (market) {
    const setScreen = (idx) => {
      market.scrollTo({
        left: idx === 1 ? market.clientWidth : 0,
        behavior: reduced.matches ? 'instant' : 'smooth',
      });
    };
    marketTabs.forEach((btn) => btn.addEventListener('click', () => setScreen(Number(btn.dataset.screen))));
    if (swap) swap.onclick = () => setScreen(market.scrollLeft > market.clientWidth / 2 ? 0 : 1);
    market.addEventListener(
      'scroll',
      () => {
        const idx = market.scrollLeft > market.clientWidth / 2 ? 1 : 0;
        marketTabs.forEach((b, i) => b.setAttribute('aria-selected', String(i === idx)));
        if (swap) swap.textContent = idx === 1 ? '← Previous screen' : 'Next screen →';
      },
      { passive: true },
    );
  }

  // --- Optional Web Audio Japanese soundscape toggle ---
  const soundBtn = $('#sound-toggle');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => window.CrimsonSound?.toggle(soundBtn));
  }
  $$('header a').forEach((a, idx) =>
    a.addEventListener('click', () => window.CrimsonSound?.pluck(idx, 0.08)),
  );

  // --- Interactive Reference 02 Skills Filter + Evidence Inspector + Synced Blueprint ---
  const skillFilterBtns = $$('.skill-tabs button');
  const skillRows = $$('[data-skill-row]');
  const techButtons = $$('.pw-nodes button[data-tech]');
  const evName = $('#ev-name');
  const evText = $('#ev-text');

  const bpData = {
    backend: {
      title: '01 / Backend Engineering Pipeline',
      sub: 'Verified from NeST Internship & StockAI',
      nodes: ['Client Request', 'FastAPI / Django', 'Python Logic', 'SQL / SQLite', 'JSON Response'],
      caption:
        "Used to build StockAI Terminal's API layer and practiced during my 14-day Python full-stack internship at NeST Cyber Campus, Aluva (May 2026).",
      href: '#stock',
      link: 'See in StockAI Terminal ↗',
    },
    frontend: {
      title: '02 / Frontend Interface Pipeline',
      sub: 'Verified from React Workshop & This Portfolio',
      nodes: ['Semantic HTML', 'Responsive CSS', 'JavaScript / React', 'GSAP Motion', 'Accessible UI'],
      caption:
        'Focused on crisp responsive layouts, keyboard & touch ergonomics, native scrolling, and custom SVG/Canvas/WebGL animation — strengthened at the µlearn AJC React JS Workshop.',
      href: '#projects',
      link: 'Explore Selected Works ↗',
    },
    ai: {
      title: '03 / AI & Document RAG Pipeline',
      sub: 'Verified from StockAI & FabricVision Research',
      nodes: ['Upload PDF', 'Embeddings', 'FAISS Index', 'Ollama LLM', 'Grounded Answer'],
      caption:
        'Full StockAI stack retrieves relevant document passages via FAISS before local Ollama inference; FabricVision AI explores fixed-camera weave defect detection.',
      href: '#fabric',
      link: 'See FabricVision AI ↗',
    },
    cloud: {
      title: '04 / Data, Containers & Cloud Pipeline',
      sub: 'Verified from AWS / Azure Certificates & Docker Demo',
      nodes: ['NumPy / Pandas', 'Docker Build', 'AWS Lambda', 'Azure Cloud', 'Deployment'],
      caption:
        'Backed by AWS Academy Cloud Foundations (20 hrs), Infosys Springboard Serverless AWS & Azure certifications, and Dockerized StockAI demo packaging.',
      href: '#certifications',
      link: 'Browse Cloud Certificates ↗',
    },
  };
  const bpTitle = $('#bp-title'),
    bpSub = $('#bp-sub'),
    bpStage = $('#bp-stage'),
    bpCaption = $('#bp-caption'),
    bpLink = $('#bp-link');

  function renderBlueprint(key) {
    const d = bpData[key] || bpData.backend;
    if (!bpStage) return;
    if (bpTitle) bpTitle.textContent = d.title;
    if (bpSub) bpSub.textContent = d.sub;
    if (bpCaption) bpCaption.textContent = d.caption;
    if (bpLink) {
      bpLink.href = d.href;
      bpLink.textContent = d.link;
    }
    bpStage.innerHTML = d.nodes
      .map((label, i) => {
        const node = `<div class="bp-node${i === 0 ? ' lit' : ''}"><small>0${i + 1}</small><strong>${label}</strong></div>`;
        const arrow =
          i < d.nodes.length - 1
            ? `<div class="bp-arrow" aria-hidden="true"><i class="bp-pulse" style="animation-delay:${(i * 0.35).toFixed(2)}s"></i></div>`
            : '';
        return node + arrow;
      })
      .join('');
    if (window.gsap && !reduced.matches) {
      gsap.from(bpStage.querySelectorAll('.bp-node'), {
        opacity: 0,
        y: 10,
        stagger: 0.05,
        duration: 0.32,
        ease: 'power2.out',
      });
    }
  }

  function selectSkillFilter(cat) {
    skillFilterBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.skillFilter === cat)));
    skillRows.forEach((row) => {
      const show = cat === 'all' || row.dataset.skillRow === cat;
      row.classList.toggle('is-hidden', !show);
      if (show && window.gsap && !reduced.matches) {
        gsap.fromTo(row, { opacity: 0.2, y: 8 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' });
      }
    });
    renderBlueprint(cat === 'all' ? 'backend' : cat);
    const firstTech = $(
      cat === 'all'
        ? '.pw-nodes button[data-tech]'
        : `[data-skill-row="${cat}"] .pw-nodes button[data-tech]`,
    );
    if (firstTech) showTechEvidence(firstTech);
    window.CrimsonSound?.pluck(Object.keys(bpData).indexOf(cat) + 1, 0.09);
  }

  function showTechEvidence(btn) {
    techButtons.forEach((b) => b.classList.toggle('is-selected', b === btn));
    if (evName) evName.textContent = btn.dataset.tech || '';
    if (evText) evText.textContent = btn.dataset.evidence || '';
  }

  skillFilterBtns.forEach((btn) =>
    btn.addEventListener('click', () => selectSkillFilter(btn.dataset.skillFilter)),
  );
  techButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      showTechEvidence(btn);
      const row = btn.closest('[data-skill-row]');
      if (row) renderBlueprint(row.dataset.skillRow);
      window.CrimsonSound?.clack(0.08);
    });
    btn.addEventListener('mouseenter', () => showTechEvidence(btn));
  });
  if (techButtons[0]) showTechEvidence(techButtons[0]);

  // --- Filterable Physical Certificate Gallery + Full Lightbox Viewer ---
  const rail = $('#cert-rail');
  const certSection = $('#certifications');
  const viewToggleBtns = $$('[data-cert-view]');
  const allCards = rail ? [...rail.children] : [];
  const filterBtns = $$('.cert-filters button');
  const viewer = $('#cert-viewer');
  const viewerMeta = viewer?.querySelector('.viewer-meta');
  const viewerCanvas = viewer?.querySelector('.viewer-canvas');
  const viewerNote = viewer?.querySelector('.viewer-note');
  const zoomVal = viewer?.querySelector('.zoom-val');
  const [prevBtn, nextBtn] = $$('.switch button');
  const output = $('#cert-output');
  const certBar = $('#cert-bar');

  let visibleCards = [...allCards];
  let current = 0;
  let viewerIndex = -1;
  let viewerZoom = 1;
  let drag = null;
  let suppress = false;
  let lastTrigger = null;

  const pad2 = (n) => String(n).padStart(2, '0');

  function setZoom(z) {
    viewerZoom = Math.max(1, Math.min(2.6, Math.round(z * 10) / 10));
    if (viewerCanvas) {
      viewerCanvas.style.zoom = String(viewerZoom);
      viewerCanvas.style.width = viewerZoom > 1 ? 'max-content' : '';
      viewerCanvas.style.maxWidth = viewerZoom > 1 ? 'none' : '';
    }
    if (zoomVal) zoomVal.textContent = Math.round(viewerZoom * 100) + '%';
  }

  function show(index, instant = false) {
    if (!visibleCards.length) return;
    const clamped = Math.max(0, Math.min(index, visibleCards.length - 1));
    const card = visibleCards[clamped];
    if (!card) return;
    rail.scrollTo({
      left: card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2,
      behavior: reduced.matches || instant ? 'instant' : 'smooth',
    });
  }

  function sync() {
    if (!rail || !visibleCards.length) return;
    if (rail.classList.contains('is-grid')) {
      allCards.forEach((c) => c.classList.remove('active-card'));
      return;
    }
    const center = rail.scrollLeft + rail.clientWidth / 2;
    let nearest = Infinity;
    const offsets = visibleCards.map((card) => {
      const span = Math.max(1, card.offsetWidth + 32);
      return (card.offsetLeft + card.offsetWidth / 2 - center) / span;
    });

    offsets.forEach((offset, i) => {
      const abs = Math.abs(offset);
      if (abs < nearest) {
        current = i;
        nearest = abs;
      }
    });

    offsets.forEach((offset, i) => {
      const abs = Math.min(2.2, Math.abs(offset));
      const style = visibleCards[i].style;
      const angle = reduced.matches ? 0 : Math.max(-32, Math.min(32, -offset * 18));
      const zoom = reduced.matches ? 1 : Math.max(0.72, 1 - abs * 0.15);
      const dip = reduced.matches ? 0 : Math.min(34, abs * 20);
      const alpha = reduced.matches ? 1 : Math.max(0.55, 1 - abs * 0.23);
      style.setProperty('--angle', angle.toFixed(2) + 'deg');
      style.setProperty('--zoom', zoom.toFixed(3));
      style.setProperty('--dip', dip.toFixed(1) + 'px');
      style.setProperty('--alpha', alpha.toFixed(2));
      visibleCards[i].classList.toggle('active-card', i === current);
    });

    const total = visibleCards.length;
    const label = `${pad2(current + 1)} / ${pad2(total)}`;
    if (output && output.value !== label) output.value = label;
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === total - 1;
    if (certBar) certBar.style.transform = `scaleX(${((current + 1) / total).toFixed(4)})`;
  }

  function applyFilter(cat) {
    filterBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.certFilter === cat)));
    allCards.forEach((c) => {
      const match = cat === 'all' || c.dataset.cat === cat;
      c.classList.toggle('is-filtered-out', !match);
      c.classList.remove('active-card');
    });
    visibleCards = allCards.filter((c) => !c.classList.contains('is-filtered-out'));
    current = 0;
    rail.scrollLeft = 0;
    requestAnimationFrame(() => {
      show(0, true);
      sync();
    });
  }

  filterBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.certFilter);
      window.CrimsonSound?.clack(0.09);
    }),
  );

  // Gallery <-> Grid view toggle for recruiter-friendly credential scanning
  viewToggleBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const gridMode = btn.dataset.certView === 'grid';
      viewToggleBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (rail) rail.classList.toggle('is-grid', gridMode);
      if (certSection) certSection.classList.toggle('view-grid', gridMode);
      if (!gridMode) {
        requestAnimationFrame(() => {
          show(current, true);
          sync();
        });
      }
      window.CrimsonSound?.clack(0.09);
    }),
  );

  function openCertViewer(index, triggerEl) {
    const card = visibleCards[index];
    if (!card || !viewer) return;
    viewerIndex = index;
    lastTrigger = triggerEl || card;
    setZoom(1);
    const title = card.dataset.certTitle || '';
    const issuer = card.dataset.certIssuer || '';
    const date = card.dataset.certDate || '';
    const note = card.dataset.certNote || '';
    const src = card.dataset.certSrc;

    viewerMeta.textContent = `${pad2(index + 1)} / ${pad2(visibleCards.length)} · ${title}`;
    viewerNote.textContent = `${issuer} · ${date} — ${note}`;

    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = `${title} certificate issued by ${issuer}`;
      viewerCanvas.replaceChildren(img);
    } else {
      const plate = card.querySelector('.sheet-type').cloneNode(true);
      plate.style.width = 'min(84vw, 680px)';
      plate.style.aspectRatio = '1.414 / 1';
      viewerCanvas.replaceChildren(plate);
    }
    viewer.querySelector('.viewer-prev').style.display = visibleCards.length > 1 ? '' : 'none';
    viewer.querySelector('.viewer-next').style.display = visibleCards.length > 1 ? '' : 'none';
    if (!viewer.open) {
      viewer.showModal();
      window.CrimsonSound?.whoosh(0.28, 0.09);
    }
  }

  function openImageZoom(src, title, note, triggerEl) {
    if (!viewer) return;
    viewerIndex = -1;
    lastTrigger = triggerEl;
    setZoom(1);
    viewerMeta.textContent = title;
    viewerNote.textContent = note;
    const img = document.createElement('img');
    img.src = src;
    img.alt = title;
    viewerCanvas.replaceChildren(img);
    viewer.querySelector('.viewer-prev').style.display = 'none';
    viewer.querySelector('.viewer-next').style.display = 'none';
    if (!viewer.open) {
      viewer.showModal();
      window.CrimsonSound?.whoosh(0.28, 0.09);
    }
  }

  $$('[data-zoom-src]').forEach((btn) =>
    btn.addEventListener('click', () =>
      openImageZoom(btn.dataset.zoomSrc, btn.dataset.zoomTitle, btn.dataset.zoomNote, btn),
    ),
  );

  if (prevBtn) prevBtn.onclick = () => { show(current - 1); window.CrimsonSound?.whoosh(0.22, 0.06); };
  if (nextBtn) nextBtn.onclick = () => { show(current + 1); window.CrimsonSound?.whoosh(0.22, 0.06); };

  if (rail) {
    rail.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const idx =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? visibleCards.length - 1
            : Math.max(0, Math.min(visibleCards.length - 1, current + (e.key === 'ArrowRight' ? 1 : -1)));
      visibleCards[idx]?.focus({ preventScroll: true });
      show(idx);
    });

    // Velocity-tracked mouse drag with momentum snap
    rail.addEventListener('pointerdown', (e) => {
      suppress = false;
      if (e.pointerType === 'mouse' && e.button === 0) {
        drag = {
          x: e.clientX,
          lastX: e.clientX,
          lastT: performance.now(),
          vx: 0,
          left: rail.scrollLeft,
          start: current,
        };
      }
    });
    rail.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastT);
      drag.vx = (drag.lastX - e.clientX) / dt;
      drag.lastX = e.clientX;
      drag.lastT = now;
      const dx = drag.x - e.clientX;
      if (Math.abs(dx) > 6 && !suppress) {
        suppress = true;
        rail.setPointerCapture(e.pointerId);
        rail.classList.add('drag');
      }
      if (suppress) rail.scrollLeft = drag.left + dx;
    });
    function release(e) {
      if (!drag) return;
      const dx = drag.x - e.clientX;
      const flick = Math.abs(drag.vx) > 0.32 ? Math.sign(drag.vx) : 0;
      let target = current;
      if (suppress) {
        if (flick !== 0 && current === drag.start) target = current + flick;
        else if (Math.abs(dx) > 46 && current === drag.start) target = current + Math.sign(dx);
      }
      drag = null;
      rail.classList.remove('drag');
      if (suppress) show(target);
    }
    window.addEventListener('pointerup', release);
    rail.addEventListener('pointercancel', release);

    allCards.forEach((card) => {
      const item = document.createElement('li');
      item.textContent = `${card.dataset.certTitle} · ${card.dataset.certIssuer} · ${card.dataset.certDate}`;
      $('.list ol')?.append(item);
      card.addEventListener('click', (e) => {
        if (suppress && e.detail) return;
        const visIdx = visibleCards.indexOf(card);
        if (visIdx >= 0) {
          show(visIdx);
          openCertViewer(visIdx, card);
        }
      });
    });

    rail.addEventListener('scroll', sync, { passive: true });
    reduced.addEventListener('change', sync);
    new ResizeObserver(sync).observe(rail);
  }

  if (viewer) {
    viewer.querySelector('.close').onclick = () => viewer.close();
    viewer.querySelector('.zoom-in').onclick = () => setZoom(viewerZoom + 0.4);
    viewer.querySelector('.zoom-out').onclick = () => setZoom(viewerZoom - 0.4);
    function stepDocument(delta) {
      const count = visibleCards.length;
      if (viewerIndex < 0 || count < 2) return;
      const next = (viewerIndex + delta + count) % count;
      show(next, true);
      openCertViewer(next, visibleCards[next]);
    }
    viewer.querySelector('.viewer-prev').onclick = () => stepDocument(-1);
    viewer.querySelector('.viewer-next').onclick = () => stepDocument(1);
    viewer.addEventListener('keydown', (e) => {
      if (viewerIndex < 0 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      stepDocument(e.key === 'ArrowRight' ? 1 : -1);
    });
    const stage = viewer.querySelector('.viewer-stage');
    let start;
    stage.addEventListener('touchstart', (e) => {
      start = e.touches.length === 1 && viewerZoom === 1 ? e.touches[0] : null;
    }, { passive: true });
    stage.addEventListener('touchcancel', () => { start = null; });
    stage.addEventListener('touchend', (e) => {
      const origin = start;
      start = null;
      if (!origin || e.touches.length || viewerZoom !== 1 || window.visualViewport?.scale > 1) return;
      const dx = e.changedTouches[0].clientX - origin.clientX;
      const dy = e.changedTouches[0].clientY - origin.clientY;
      if (Math.abs(dx) > Math.max(42, 1.6 * Math.abs(dy))) stepDocument(dx < 0 ? 1 : -1);
    }, { passive: true });
    viewer.addEventListener('click', (e) => {
      if (e.target === viewer) viewer.close();
    });
    viewer.addEventListener('close', () => {
      lastTrigger?.focus({ preventScroll: true });
    });
  }

  // --- Copy email ---
  const copyBtn = $('.clipboard');
  if (copyBtn) {
    copyBtn.onclick = async () => {
      const address = $('.email').href.replace(/^mailto:/, '');
      try {
        await navigator.clipboard.writeText(address);
        copyBtn.textContent = 'Email copied';
      } catch {
        window.prompt('Copy email address', address);
      }
      setTimeout(() => (copyBtn.textContent = 'Copy email'), 2400);
    };
  }

  // --- Desktop cursor detail and contextual labels ---
  const cursorDot = $('.cursor-dot');
  const cursorTag = $('.cursor-tag');
  if (finePointer.matches && cursorDot) {
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      cursorDot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      cursorDot.classList.add('visible');
      cursorDot.classList.toggle('is-interactive', Boolean(e.target.closest('a, button, [role="button"], input, summary')));
    }, { passive: true });
    document.addEventListener('pointerleave', () => cursorDot.classList.remove('visible'));
  }
  if (cursorTag && finePointer.matches) {
    let tx = -120,
      ty = -120,
      cx = -120,
      cy = -120,
      active = false,
      raf = 0;
    const tick = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cursorTag.style.transform = `translate3d(${cx + 18}px, ${cy + 18}px, 0)`;
      if (active || Math.hypot(tx - cx, ty - cy) > 0.5) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        const target = e.target.closest('[data-cursor]');
        if (target) {
          cursorTag.textContent = target.dataset.cursor;
          cursorTag.classList.add('visible');
          tx = e.clientX;
          ty = e.clientY;
          active = true;
          if (!raf) raf = requestAnimationFrame(tick);
        } else {
          cursorTag.classList.remove('visible');
          active = false;
        }
      },
      { passive: true },
    );
  }

  // Subtle spotlight sheen on recruiter & capability cards (fine pointer only)
  if (finePointer.matches) {
    $$('[data-spotlight], .qf-card').forEach((card) => {
      card.addEventListener(
        'pointermove',
        (e) => {
          if (e.pointerType !== 'mouse') return;
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
          card.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
        },
        { passive: true },
      );
    });
  }

  document.documentElement.classList.add('ready');
  sync();
})();
