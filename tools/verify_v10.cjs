const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:4181';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push('console: ' + m.text());
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });

    await page.goto(origin, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1600);

    // Ensure classic scenery structure is intact and buggy layers are absent
    assert.equal(await page.locator('.cedar-wing').count(), 0, 'no cedar-wing');
    assert.equal(await page.locator('.valley-ridge-mid').count(), 0, 'no valley-ridge-mid');
    assert.equal(await page.locator('.mist-far').count(), 0, 'no mist-far');
    assert.equal(await page.locator('.pine-left').count(), 1, 'classic pine-left present');
    assert.equal(await page.locator('.maple').count(), 1, 'classic maple branch present');
    assert.equal(await page.locator('img[src*="pagoda-clean"]').count(), 1, 'clean pagoda present');
    assert.equal(await page.locator('.traveller-inner .scarf-rig').count(), 1, 'scarf synced inside traveller-inner');
    assert.equal(await page.locator('.hero-about-bridge').count(), 1, 'Hero->About bridge present');

    const checkNoOverflow = async (w) => {
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      console.log(`Viewport ${w}: scrollWidth=${sw}`);
      assert.equal(sw, w, `Horizontal overflow at ${w}px: scrollWidth=${sw}`);
    };

    await checkNoOverflow(1440);
    await page.screenshot({ path: 'review/v10-home-1440.jpg', quality: 90 });

    // Scarf renderer status
    const scarfInfo = await page.evaluate(() => {
      const c = document.getElementById('scarf-canvas');
      return {
        renderer: c?.dataset.renderer,
        opacity: getComputedStyle(c).opacity,
        w: c?.width,
        h: c?.height,
      };
    });
    console.log('Scarf:', scarfInfo);

    // Mouse pan right & left
    await page.mouse.move(1300, 260, { steps: 10 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'review/v10-pan-right-1440.jpg', quality: 88 });
    await page.mouse.move(720, 450, { steps: 8 });
    await page.waitForTimeout(400);

    // Scroll timeline + Hero -> About sculpted bridge
    for (const pct of [35, 62, 85, 100]) {
      await page.evaluate((v) => {
        const open = document.querySelector('.opening');
        const scene = document.querySelector('.scene');
        scrollTo({ top: ((open.offsetHeight - scene.offsetHeight) * v) / 100, behavior: 'instant' });
      }, pct);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `review/v10-scroll-${pct}.jpg`, quality: 88 });
    }

    // Reverse back to top cleanly
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(350);

    // Responsive mobile & tablet views
    for (const [w, h] of [[1920, 1080], [1366, 768], [768, 1024], [430, 932], [390, 844], [360, 800], [320, 568]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(380);
      await checkNoOverflow(w);
      await page.screenshot({ path: `review/v10-home-${w}.jpg`, quality: 88 });
    }

    // About view after bridge
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#about').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(480);
    await page.screenshot({ path: 'review/v10-about-1440.jpg', quality: 88 });

    // Verify all eager images decoded
    const brokenImgs = await page.evaluate(() =>
      [...document.querySelectorAll('img')]
        .filter((img) => img.getAttribute('loading') !== 'lazy' && img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'))
    );
    console.log('Broken eager images:', brokenImgs);
    console.log('Errors:', errors);
    assert.deepEqual(brokenImgs, []);
    assert.deepEqual(errors, []);
    console.log('V10 verification PASSED.');
  } finally {
    await browser.close();
    process.exit(0);
  }
})();
