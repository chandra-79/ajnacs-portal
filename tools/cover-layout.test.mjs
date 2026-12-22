/* Covers are hand-placed SVG, so nothing stops a long label from running into
   its neighbour. Measure every label with the bundled font and check the gaps. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const fontFile = fileURLToPath(new URL('../assets/fonts/inter-latin-render.ttf', import.meta.url));
const boxWidth = text => new Resvg(
  `<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="200"><text x="20" y="120" font-family="Inter" font-size="100" xml:space="preserve">${text}</text></svg>`,
  { font: { loadSystemFonts: false, fontFiles: [fontFile], defaultFontFamily: 'Inter' } }).getBBox().width;
const frame = boxWidth('||');
const advances = new Map();
const advance = character => {
  if (!advances.has(character)) {
    const safe = { '&': '&amp;', '<': '&lt;' }[character] || character;
    advances.set(character, (boxWidth(`|${safe.repeat(10)}|`) - frame) / 1000);
  }
  return advances.get(character);
};
const decode = text => text.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const width = (text, size) => [...decode(text)].reduce((sum, character) => sum + advance(character), 0) * size;

function labels(svg) {
  return [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="(start|middle)"[^>]*? font-size="([\d.]+)"[^>]*>([^<]+)<\/text>/g)]
    .map(([, x, y, anchor, size, text]) => {
      const w = width(text, Number(size)), left = Number(x) - (anchor === 'middle' ? w / 2 : 0);
      return { text, y: Number(y), left, right: left + w };
    });
}

for (const directory of ['covers', 'section-art', 'page-art', 'case-art']) {
  test(`${directory}: labels stay on the canvas, apart from each other and clear of markers`, () => {
    const base = new URL(`../content/${directory}/`, import.meta.url), faults = [];
    for (const name of readdirSync(base).filter(file => file.endsWith('.svg'))) {
      const svg = readFileSync(new URL(name, base), 'utf8'), all = labels(svg);
      const dots = [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="(8|12)"/g)].map(([, x, y, r]) => [x, y, r].map(Number));
      for (const [index, a] of all.entries()) {
        if (a.left < 16 || a.right > 1264 || a.y > 696) faults.push(`${name}: "${a.text}" leaves the canvas`);
        for (const b of all.slice(index + 1)) {
          if (Math.abs(a.y - b.y) < 12 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > -6) faults.push(`${name}: "${a.text}" meets "${b.text}"`);
        }
        for (const [x, y, r] of dots) {
          if (x + r > a.left && x - r < a.right && y + r > a.y - 24 && y - r < a.y) faults.push(`${name}: a marker covers "${a.text}"`);
        }
      }
    }
    assert.deepEqual(faults, []);
  });
}
