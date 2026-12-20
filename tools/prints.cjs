// Four small vector prints for course records. These are not issuer seals.
const fs = require('node:fs');
const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const prints = [
  series(
    34,
    (i) =>
      `<ellipse cx="158" cy="117" rx="${30 + i * 3}" ry="93" transform="rotate(${i * 3} 158 117)"/>`,
  ),
  series(32, (i) => `<path d="M${i * 9} 208L${100 + i * 5} 12L${300 - i * 4} 211Z"/>`),
  series(
    38,
    (i) =>
      `<rect x="81" y="18" width="160" height="160" transform="rotate(${i * 2.35} 161 98) scale(${1 - i * 0.009})"/>`,
  ),
  series(38, (i) => `<path d="M20 ${i * 5} Q 80 ${-70 + i * 11} 151 ${80 + i * 3} T 320 ${i * 6}"/>`),
];
prints.forEach((print, i) =>
  fs.writeFileSync(
    'site/art/print' + (i + 1) + '.svg',
    `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg"><circle cx="190" cy="88" r="77" fill="#d71932"/><g fill="none" stroke="#111" stroke-width="1.4">${print}</g></svg>`,
  ),
);
