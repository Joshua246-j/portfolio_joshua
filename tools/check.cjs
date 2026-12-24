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
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1250);
    assert.equal(await page.locator('#intro-video').count(), 0);
    assert.equal(await page.locator('#intro-film').count(), 0);
    assert.equal(await page.locator('.cursor-dot').count(), 1);
    const snap = async (name) => {
      await page.waitForTimeout(120);
      await page.screenshot({ path: 'review/' + name + '.jpg', quality: 88 });
    };
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      if (width === 390 || width === 1440) {
        assert.equal(
          await page.locator('#about .about-body').evaluate((el) => getComputedStyle(el).display === 'none'),
          false,
        );
        assert.equal(
          await page.locator('#fabric .summary-plain').evaluate((el) => getComputedStyle(el).display === 'none'),
          false,
        );
        // Verify About is directly after Hero
        assert.equal(
          await page.evaluate(() => document.querySelector('#prologue').nextElementSibling.id),
          'about',
        );
        // Verify mobile dock visibility
        assert.equal(
          await page.locator('#mobile-dock').isVisible(),
          width === 390,
        );
      }
      await snap('home-' + width);
      const info = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        ...[...document.querySelectorAll('h1 span')].map((e) =>
          Math.round(e.getBoundingClientRect().right),
        ),
      ]);
      console.log(width, info);
      assert.equal(info[0], width);
      if (width === 390 || width === 1440) {
        for (const value of [0, 10, 25, 40, 50, 65, 75, 90, 100]) {
          await page.evaluate(
            (v) =>
              scrollTo({
                top: ((document.querySelector('.opening').offsetHeight -
                  document.querySelector('.scene').offsetHeight) *
                  v) /
                  100,
                behavior: 'instant',
              }),
            value,
          );
          await snap('timeline-' + width + '-' + value);
        }
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await snap('reverse-' + width);
        for (const id of [
          'about',
          'projects',
          'fabric',
          'stock',
          'experience',
          'certifications',
          'contact',
        ]) {
          await page.locator('#' + id).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
          await page.waitForTimeout(480);
          await snap(id + '-' + width);
        if (id === 'fabric') {
          await page.waitForFunction(() => {
            const image = document.querySelector('#fabric .media img');
            return image?.complete && image.naturalWidth > 0;
          });
          assert.equal(
            await page.locator('#fabric .media img').evaluate((image) => getComputedStyle(image).visibility),
            'visible',
          );
        }
        }
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.menu').tap();
    await page.locator('#links a').last().tap();
    const rail = page.locator('.rail');
    await rail.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const box = await rail.boundingBox();
    const client = await page.context().newCDPSession(page);
    const touch = async (type, x) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: box.y + 95 }],
      });
    await touch('touchStart', 310);
    for (let x = 290; x >= 50; x -= 15) {
      await touch('touchMove', x);
      await page.waitForTimeout(16);
    }
    await touch('touchEnd');
    await page.waitForTimeout(750);
    console.log('Swipe', await page.locator('output').innerText());
    assert(await rail.evaluate((r) => r.scrollLeft > 0));
    await rail.focus();
    await page.keyboard.press('Home');
    await page.waitForTimeout(650);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(650);
    assert.equal(await page.locator('output').innerText(), '02 / 18');
    await page.keyboard.press('Enter');
    assert(await page.locator('dialog').isVisible());
    const stage = await page.locator('.viewer-stage').boundingBox();
    const swipe = async (dx, dy) => {
      const x = stage.x + stage.width / 2;
      const y = stage.y + stage.height / 2;
      for (let i = 0; i <= 8; i++) {
        await client.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: x + dx * i / 8, y: y + dy * i / 8 }],
        });
      }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await swipe(-100, 3);
    await page.waitForFunction(() => document.querySelector('.viewer-meta').textContent.startsWith('03 /'));
    await swipe(6, -75);
    await page.locator('.zoom-in').click();
    await swipe(100, 2);
    assert.match(await page.locator('.viewer-meta').innerText(), /^03 /);
    await page.keyboard.press('Escape');
    assert(!(await page.locator('dialog').isVisible()));
    const download = page.waitForEvent('download');
    await page.locator('.resume').click();
    const file = await download;
    assert(fs.readFileSync(await file.path()).equals(fs.readFileSync('site/Joshua-Jomon.pdf')));
    await page.locator('#stock').scrollIntoViewIfNeeded();
    await page.locator('.market-tabs button[data-screen="1"]').click();
    await page.waitForFunction(() => document.querySelector('.market-tabs button[data-screen="1"]').getAttribute('aria-selected') === 'true');
    assert.equal(await page.locator('.market-tabs button[data-screen="1"]').getAttribute('aria-selected'), 'true');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(120);
    assert(!(await page.locator('html').evaluate((el) => el.classList.contains('cinematic'))));
    const plain = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width: 320, height: 700 },
    });
    await plain.goto(origin);
    assert.equal(await plain.locator('#projects article').count(), 2);
    assert(await plain.locator('#links').isVisible());
    assert.deepEqual(errors, []);
    console.log(
      'Verified navigation, mobile swipe, keyboard, viewer, PDF, comparison, motion preference, JS fallback. Chrome',
      browser.version(),
    );
  } finally {
    await browser.close();
  }
})();
