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

    // 1. Fresh-session intro capture at 1440x900
    const introCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const introPage = await introCtx.newPage();
    introPage.on('pageerror', (e) => errors.push('INTRO_ERR: ' + e.message));
    introPage.on('response', (r) => {
      if (r.status() >= 400) errors.push('HTTP_' + r.status() + ': ' + r.url());
    });
    await introPage.goto(origin, { waitUntil: 'networkidle' });
    for (const ms of [800, 1700, 2900]) {
      await introPage.waitForTimeout(ms === 800 ? 800 : ms === 1700 ? 900 : 1200);
      await introPage.screenshot({ path: `review/v2-intro-${ms}.jpg`, quality: 88 });
    }
    await introPage.waitForTimeout(1600);
    await introPage.screenshot({ path: 'review/v2-home-1440.jpg', quality: 88 });
    await introCtx.close();

    // 2. Full responsive + interaction sweep (skip intro via sessionStorage)
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push('PAGE_ERR: ' + e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push('HTTP_' + r.status() + ': ' + r.url());
    });
    await page.addInitScript(() => {
      try { sessionStorage.setItem('crimson-ink-v2-intro', 'seen'); } catch {}
    });
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);

    const snap = async (name) => {
      await page.waitForTimeout(160);
      await page.screenshot({ path: 'review/' + name + '.jpg', quality: 88 });
    };

    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => scrollTo(0, 0));
      await snap('v2-size-' + width);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      console.log(`Viewport ${width}x${height} -> scrollWidth=${sw}`);
      assert.equal(sw, width, `Horizontal overflow at ${width}x${height}: ${sw} > ${width}`);
    }

    // Mobile landscape
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => scrollTo(0, 0));
    await snap('v2-landscape-844x390');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 844);

    // Desktop scroll sequence & chapter captures
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const v of [0, 30, 52, 68, 82, 100]) {
      await page.evaluate((pct) => {
        const h = document.querySelector('.opening').offsetHeight - document.querySelector('.scene').offsetHeight;
        scrollTo(0, (h * pct) / 100);
      }, v);
      await snap(`v2-seq-1440-${v}`);
    }
    for (const id of ['projects', 'fabric', 'stock', 'game', 'safe', 'about', 'certifications', 'contact']) {
      await page.locator('#' + id).evaluate((el) => el.scrollIntoView());
      await page.waitForTimeout(480);
      await snap(`v2-${id}-1440`);
    }

    // Check dark/light adaptive header
    await page.locator('#projects').evaluate((el) => el.scrollIntoView());
    await page.waitForTimeout(200);
    const darkClass = await page.locator('#site-header').evaluate((el) => el.classList.contains('on-dark'));
    assert.equal(darkClass, true, 'Header should switch to on-dark inside #projects');

    // Check About pathways visible & Contact
    await page.locator('.pathways').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(700);
    await snap('v2-pathways-1440');

    // Check Certificate gallery interaction + Lightbox viewer + Zoom
    await page.locator('#certifications').evaluate((el) => el.scrollIntoView());
    await page.waitForTimeout(350);
    await page.locator('.nav-next').click();
    await page.waitForTimeout(550);
    const certOut = await page.locator('#certifications output').innerText();
    console.log('Cert output after Next:', certOut);
    assert.equal(certOut, '02 / 04');
    await snap('v2-cert-02-1440');

    await page.locator('.record.active-card').click();
    await page.waitForTimeout(280);
    assert(await page.locator('#cert-viewer').isVisible(), 'Certificate viewer dialog should open');
    await page.locator('.zoom-in').click();
    await page.waitForTimeout(220);
    await snap('v2-viewer-zoom-1440');
    await page.keyboard.press('Escape');
    assert(!(await page.locator('#cert-viewer').isVisible()), 'Escape should close viewer');

    // Mobile chapters & touch swipe
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, 0));
    await snap('v2-home-390');
    for (const id of ['fabric', 'stock', 'about', 'certifications', 'contact']) {
      await page.locator('#' + id).evaluate((el) => el.scrollIntoView());
      await page.waitForTimeout(450);
      await snap(`v2-${id}-390`);
    }

    const rail = page.locator('.rail');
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
    assert(await rail.evaluate((r) => r.scrollLeft > 0), 'Touch swipe should scroll certificate rail');

    // Resume download check
    const download = page.waitForEvent('download');
    await page.locator('.resume').click();
    const file = await download;
    assert(fs.readFileSync(await file.path()).equals(fs.readFileSync('site/Joshua-Jomon.pdf')));

    // Reduced motion check
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(150);
    assert(!(await page.locator('html').evaluate((el) => el.classList.contains('cinematic'))));

    // JS-off fallback check
    const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
    await plain.goto(origin);
    assert.equal(await plain.locator('article').count(), 4);
    assert(await plain.locator('#links').isVisible());
    await plain.close();

    assert.deepEqual(errors, [], 'Console/HTTP errors found: ' + errors.join('; '));
    console.log('ALL V2 CHECKS PASSED — Chrome', browser.version());
  } finally {
    await browser.close();
  }
})();
