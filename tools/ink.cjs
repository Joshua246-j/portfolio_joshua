// Build a deterministic, rough-edged sumi wash once, away from the render loop.
const sharp = require('sharp');
const size = 1024;
const pixels = Buffer.alloc(size * size * 4);
function hash(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296 - 0.5;
}
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y);
  const u = x - i,
    v = y - j;
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  );
}
for (let y = 0; y < size; y++)
  for (let x = 0; x < size; x++) {
    const u = x / size - 0.5,
      v = y / size - 0.5;
    let d = Math.hypot(u * 0.95, v * 1.13);
    for (let k = 0; k < 8; k++) {
      const f = 5 * 2 ** k;
      d += noise(u * f, (v + 0.23 * u) * f * 1.7) * 0.15 * 0.67 ** k;
    }
    const a = Math.max(0, Math.min(1, (0.398 - d) * 50));
    pixels[(y * size + x) * 4 + 3] = Math.round(
      255 * (a || (d < 0.44 && hash(y, x) > 0.49 ? 0.65 : 0)),
    );
  }
sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
  .webp({ lossless: true })
  .toFile('site/art/ink.webp');
