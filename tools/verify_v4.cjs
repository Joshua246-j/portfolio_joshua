const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const origin = 'http://127.0.0.1:4181';
const sizes = [
  [320, 700],
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 1366],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
];

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const errors = [];
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (e) => errors.push('PAGE_ERR: ' + e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push('HTTP_' + r.status() + ': ' + r.url());
    });
    await page.addInitScript(() => {
      try { sessionStorage.setItem('crimson-ink-v3-intro', 'seen'); } catch {}
    });
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => {}))));
    await page.waitForTimeout(550);

    // Check zero Lumenwood / SafeWell
    const bodyText = await page.evaluate(() => document.body.innerText);
    assert(!/lumenwood/i.test(bodyText), 'Lumenwood must not appear');
    assert(!/safewell/i.test(bodyText), 'SafeWell must not appear');
    assert.equal(await page.locator('article').count(), 2);

    // Check BOTH Blender 5.3 3D assets loaded cleanly
    assert((await page.locator('.torii-3d').evaluate(e => e.naturalWidth)) > 500, 'Blender Torii V3 missing');
    assert((await page.locator('.toro-3d').evaluate(e => e.naturalWidth)) > 250, 'Blender Tōrō lantern missing');

    // Capture V4 Hero 1440
    await page.screenshot({ path: 'review/v4-home-1440.jpg', quality: 90 });

    // Check opt-in Sound toggle UI
    const snd = page.locator('#sound-toggle');
    assert.equal(await snd.getAttribute('aria-pressed'), 'false');
    await snd.click();
    assert.equal(await snd.getAttribute('aria-pressed'), 'true');
    await snd.click();
    assert.equal(await snd.getAttribute('aria-pressed'), 'false');

    // Click JJ seal to replay calligraphy animation
    await page.locator('#replay-seal').click();
    await page.waitForTimeout(200);

    // Responsive overflow sweep
    for (const [w, h] of sizes) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(160);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      console.log(`Viewport ${w}x${h} -> scrollWidth=${sw}`);
      assert.equal(sw, w, `Overflow at ${w}x${h}: ${sw}`);
    }

    // Desktop chapters: Projects marquee + Fabric, About + Interactive Skills Blueprint (AI & RAG tab), Certs, Contact
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#projects').evaluate(e => e.scrollIntoView());
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'review/v4-projects-1440.jpg', quality: 90 });

    await page.locator('.pathways').evaluate(e => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(700);
    await page.locator('.disc-card[data-bp="ai"]').click();
    await page.waitForTimeout(550);
    assert((await page.locator('#bp-title').innerText()).includes('AI & Document RAG'));
    await page.screenshot({ path: 'review/v4-skills-ai-1440.jpg', quality: 90 });

    await page.locator('#contact').evaluate(e => e.scrollIntoView());
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'review/v4-contact-1440.jpg', quality: 90 });

    // Mobile 390 Hero & Skills Blueprint
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'review/v4-home-390.jpg', quality: 90 });

    await page.locator('#bp-panel').evaluate(e => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'review/v4-skills-390.jpg', quality: 90 });

    // Certificates check (18 total, filter, zoom)
    await page.locator('#certifications').evaluate(e => e.scrollIntoView());
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#cert-output').innerText(), '01 / 18');

    // Resume PDF byte check
    const dl = page.waitForEvent('download');
    await page.locator('.resume').click();
    const file = await dl;
    assert(fs.readFileSync(await file.path()).equals(fs.readFileSync('site/Joshua-Jomon.pdf')));

    // JS-off fallback
    const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
    await plain.goto(origin);
    assert.equal(await plain.locator('article').count(), 2);
    assert.equal(await plain.locator('#cert-rail .record').count(), 18);
    await plain.close();

    assert.deepEqual(errors, [], 'Errors: ' + errors.join('; '));
    console.log('ALL V4 CHECKS PASSED — Chrome', browser.version());
  } finally {
    await browser.close();
  }
})();
