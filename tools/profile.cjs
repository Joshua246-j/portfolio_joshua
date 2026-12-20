const { chromium } = require('playwright');
const fs = require('node:fs');
const gzip = require('node:zlib').gzipSync;
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const report = { browser: b.version(), viewport: '1440 × 900', throttling: 'None', runs: {} };
  for (const mode of ['reduce', 'no-preference']) {
    const page = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: mode });
    await page.addInitScript(() => {
      window.measured = { cls: 0, lcp: 0 };
      new PerformanceObserver((list) =>
        list.getEntries().forEach((e) => {
          if (!e.hadRecentInput) measured.cls += e.value;
        }),
      ).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        measured.lcp = list.getEntries().at(-1).startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto('http://127.0.0.1:4181');
    await page.waitForTimeout(1400);
    const session = await page.context().newCDPSession(page);
    let events = [];
    session.on('Tracing.dataCollected', (e) => events.push(...e.value));
    await session.send('Tracing.start', {
      categories: 'devtools.timeline,blink.user_timing,cc,loading',
      transferMode: 'ReportEvents',
    });
    report.runs[mode] = await page.evaluate(async () => {
      const intervals = [];
      let last = await new Promise(requestAnimationFrame),
        start = last;
      while (last - start < 3800) {
        const now = await new Promise(requestAnimationFrame);
        intervals.push(now - last);
        last = now;
        scrollTo(0, Math.round((1300 * (1 - Math.cos(((now - start) / 3800) * 2 * Math.PI))) / 2));
      }
      intervals.sort((a, b) => a - b);
      return {
        ...measured,
        frames: intervals.length,
        meanFPS: Math.round((intervals.length * 1000) / (last - start)),
        p95ms: +intervals[Math.floor(intervals.length * 0.95)].toFixed(1),
        over50ms: intervals.filter((t) => t > 50).length,
      };
    });
    const done = new Promise((r) => session.once('Tracing.tracingComplete', r));
    await session.send('Tracing.end');
    await done;
    const clean = events.filter((e) => e.cat !== '__metadata').map(({ args, ...event }) => event);
    fs.writeFileSync('review/' + mode + '.json.gz', gzip(JSON.stringify({ traceEvents: clean })));
    await page.close();
  }
  fs.writeFileSync('review/performance.json', JSON.stringify(report, null, 2));
  console.log(report);
  await b.close();
})();
