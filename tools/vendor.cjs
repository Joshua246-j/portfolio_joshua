const fs = require('node:fs');
fs.mkdirSync('site/vendor', { recursive: true });
for (const name of ['gsap', 'ScrollTrigger']) {
  fs.copyFileSync('node_modules/gsap/dist/' + name + '.min.js', 'site/vendor/' + name + '.min.js');
}
