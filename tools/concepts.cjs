const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const styles = {
    'white-mountain': '',
    'black-wind': `.scene{background:#090909}.scene:before,.mist,.sun{display:none}.range{clip-path:polygon(0 84%,100% 8%,100% 55%,0 99%);filter:grayscale(1)}.maple{display:none}h1{top:16%;left:5%;font-size:12vw;display:block;color:white;mix-blend-mode:difference;transform:rotate(-8deg)}.traveller{left:49%;top:19%;width:55vw}.intro{background:black;color:white;padding:1rem}.thread{stroke-width:6}`,
    'editorial-ink': `.range,.mist,.maple,.scene:before{display:none}.traveller{width:105vw;top:9%;left:39%;mask:url(art/ink.webp) 0 0/80% 55% no-repeat}.sun{width:9vw;top:14%;left:5%}h1{display:block;left:5%;font-size:12vw;line-height:1;top:32%;z-index:2;mix-blend-mode:difference;color:white}.thread{bottom:-8%}.view{z-index:3}`,
  };
  for (const [key, css] of Object.entries(styles)) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    await page.goto('http://127.0.0.1:4181');
    if (css) await page.addStyleTag({ content: css });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: 'review/' + key + '.jpg', quality: 93 });
  }
  await browser.close();
})();
