// Inline the editable SVG so GSAP can draw each original brush stroke directly.
const fs = require('node:fs');
let page = fs.readFileSync('site/index.html', 'utf8');
const drawing = fs.readFileSync('site/art/joshua-jomon.svg', 'utf8')
  .replace(/^<\?xml[^>]*>\s*/i, '')
  .replace(/<title>[\s\S]*?<\/title>/i, '');
page = page.replace(
  /<svg class="brush-wordmark"[\s\S]*?<\/svg>/,
  drawing.replace('<svg ', '<svg class="brush-wordmark" aria-hidden="true" ')
);
fs.writeFileSync('site/index.html', page);
