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
    await page.evaluate(() => Promise.all([...document.images].filter(i => !i.loading || i.loading !== 'lazy').map(i => i.decode().catch(() => {}))));
    await page.waitForTimeout(600);

    // Confirm Lumenwood & SafeWell-360 are completely removed from visible DOM text
    const bodyText = await page.evaluate(() => document.body.innerText);
    assert(!/lumenwood/i.test(bodyText), 'Lumenwood should be completely removed');
    assert(!/safewell/i.test(bodyText), 'SafeWell-360 should be completely removed');
    assert.equal(await page.locator('article').count(), 2, 'Should have exactly 2 project articles');

    // Confirm Blender Torii 3D asset & Canvas loaded
    const toriiW = await page.locator('.torii-3d').evaluate((el) => el.naturalWidth);
    assert(toriiW > 500, 'Blender 3D Torii should load cleanly');
    const canvasRect = await page.locator('#hero-atmosphere').boundingBox();
    assert(canvasRect && canvasRect.width > 100, 'Atmosphere canvas should be rendered');

    // Capture hero 1440
    await page.screenshot({ path: 'review/v3-home-1440.jpg', quality: 90 });

    // Viewport overflow sweep across all 10 widths + mobile landscape
    for (const [w, h] of sizes) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(180);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      console.log(`Viewport ${w}x${h} -> scrollWidth=${sw}`);
      assert.equal(sw, w, `Overflow at ${w}x${h}: ${sw}`);
    }
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'review/v3-landscape-844x390.jpg', quality: 90 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 844);

    // Desktop chapter captures
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#fabric').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'review/v3-fabric-1440.jpg', quality: 90 });

    await page.locator('#stock').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(600);
    await page.locator('.market-tabs button[data-screen="1"]').click();
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'review/v3-stock-1440.jpg', quality: 90 });

    await page.locator('#about').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(750);
    await page.screenshot({ path: 'review/v3-about-1440.jpg', quality: 90 });

    await page.locator('.pathways').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'review/v3-skills-1440.jpg', quality: 90 });
    await page.locator('.skill-tabs button[data-skill="ai"]').click();
    await page.waitForTimeout(250);
    assert.equal(await page.locator('.pathway-row:not(.is-hidden)').count(), 1);
    await page.locator('.skill-tabs button[data-skill="all"]').click();

    // Certificates: all 18, filter to Cloud (6), advance to 02/06, open lightbox & zoom
    await page.locator('#certifications').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(650);
    assert.equal(await page.locator('#cert-output').innerText(), '01 / 18');
    await page.screenshot({ path: 'review/v3-certs-1440.jpg', quality: 90 });

    await page.locator('.cert-filters button[data-cert-filter="cloud"]').click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#cert-output').innerText(), '01 / 06');
    await page.locator('.nav-next').click();
    await page.waitForTimeout(550);
    assert.equal(await page.locator('#cert-output').innerText(), '02 / 06');
    await page.locator('.record.active-card').click();
    await page.waitForTimeout(300);
    assert(await page.locator('#cert-viewer').isVisible());
    await page.locator('.zoom-in').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'review/v3-cert-viewer-1440.jpg', quality: 90 });
    await page.keyboard.press('Escape');
    await page.locator('.cert-filters button[data-cert-filter="all"]').click();

    // Contact
    await page.locator('#contact').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(950);
    await page.screenshot({ path: 'review/v3-contact-1440.jpg', quality: 90 });

    // Mobile 390 captures + touch swipe
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'review/v3-home-390.jpg', quality: 90 });

    await page.locator('#about').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(650);
    await page.screenshot({ path: 'review/v3-about-390.jpg', quality: 90 });

    await page.locator('#certifications').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'review/v3-certs-390.jpg', quality: 90 });

    const rail = page.locator('#cert-rail');
    const box = await rail.boundingBox();
    const client = await page.context().newCDPSession(page);
    const touch = (type, x) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: box.y + 110 }],
      });
    await touch('touchStart', 320);
    for (let x = 300; x >= 40; x -= 20) {
      await touch('touchMove', x);
      await page.waitForTimeout(16);
    }
    await touch('touchEnd');
    await page.waitForTimeout(650);
    assert(await rail.evaluate((r) => r.scrollLeft > 0), 'Touch swipe should advance gallery');

    await page.locator('#contact').evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'review/v3-contact-390.jpg', quality: 90 });

    // PDF download check
    const dl = page.waitForEvent('download');
    await page.locator('.resume').click();
    const file = await dl;
    assert(fs.readFileSync(await file.path()).equals(fs.readFileSync('site/Joshua-Jomon.pdf')));

    // Reduced motion check
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(150);
    assert(!(await page.locator('html').evaluate((el) => el.classList.contains('cinematic'))));

    // JS-off fallback check
    const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
    await plain.goto(origin);
    assert.equal(await plain.locator('article').count(), 2);
    assert.equal(await plain.locator('#cert-rail .record').count(), 18);
    await plain.close();

    assert.deepEqual(errors, [], 'Errors found: ' + errors.join('; '));
    console.log('ALL V3 CHECKS PASSED — Chrome', browser.version());
  } finally {
    await browser.close();
  }
})();
