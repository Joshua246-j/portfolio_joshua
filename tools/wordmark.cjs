const fs = require('node:fs');
const paths = [["j","M171 20L171 118C169 162 109 171 86 135C79 124 77 111 81 98",32],["o","M333 25C281 7 244 36 244 83C244 127 272 158 316 151C362 144 382 91 365 49C358 34 347 27 333 25Z",27],["s","M521 31C495 12 455 17 440 41C424 67 459 78 490 91C530 108 520 142 494 153C466 163 437 151 425 136",31],["h","M598 18L600 147M604 91C639 58 682 65 681 96L680 150",32],["u","M757 25L756 103C756 143 786 158 818 147C845 137 858 112 855 76L852 25",32],["a","M952 149L1010 27Q1017 14 1024 29L1082 150M974 106L1061 103",26],["j","M313 207L312 306C309 347 253 356 231 322C223 310 222 299 226 287",32],["o","M480 210C432 194 396 223 397 270C398 315 429 343 471 336C515 329 535 278 518 237C512 223 497 213 480 210Z",27],["m","M560 331L560 210M565 267C591 226 634 230 634 266L633 330M639 267C664 228 706 231 706 268L706 333",32],["o","M843 211C797 196 759 222 760 269C761 315 791 343 835 335C879 327 897 278 881 237C874 221 861 214 843 211Z",27],["n","M958 333L958 208M964 259C996 216 1045 228 1044 263L1044 334",32]];
const dry1 = 'M152 64l16-5m-11 10 13-4m-32 59 17-4M255 43l29-4m-25 9 22-3m-24 67 15 2M445 51l18-3m-27 85 25 9M602 43l18-4m-20 58 22-5m48 38 16-2M759 76l16 2m39 53 18-5M1002 50l-18 12m33 41-19 2m47 36-13-5';
const dry2 = 'M238 253l20 3m-18 54 14-6M409 230l25 4m-21 73 22 0M563 232l18 7m40 59 15-4m39-57 16 3M764 239l24-2m-21 69 18 2M964 238l24 6m-23 57 17 2';
const letter = ([name, d, width]) =>
  `<path class="brush-stroke" data-letter="${name}" d="${d}" stroke-width="${width}"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 370" role="img" aria-label="Joshua Jomon, original brush lettering">
<title>Joshua Jomon</title>
<g id="ink" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
<g class="word-line word-one">${paths.slice(0, 6).map(letter).join('\\n')}</g>
<g class="word-line word-two" transform="translate(0 -15)">${paths.slice(6).map(letter).join('\\n')}</g>
<g class="dry-brush" stroke="#f5f4f0" stroke-width="2.6" opacity=".57" stroke-linecap="square">
<path d="${dry1}"/><path transform="translate(0 -15)" d="${dry2}"/>
</g></g></svg>`;
fs.writeFileSync('site/art/joshua-jomon.svg', svg);
require('./inline-wordmark.cjs');
