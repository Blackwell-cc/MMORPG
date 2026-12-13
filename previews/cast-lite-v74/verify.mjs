import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { review } from './review.mjs';

const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const sharp = require('sharp');
const dir = (path) => fileURLToPath(new URL(path, import.meta.url));
const src = dir('../../art/final/village-v69/');
const out = dir('../../art/final/cast-lite-v74/');
const evidence = dir('evidence/');
mkdirSync(evidence, { recursive: true });
const original = JSON.parse(readFileSync(src + 'manifest.json'));
const lite = JSON.parse(readFileSync(out + 'manifest.json'));
const hash = (data) => createHash('sha256').update(data).digest('hex');
assert.equal(lite.status, 'proposal');
assert.equal(Object.keys(lite.cast).length, 8);
assert.equal(Object.keys(lite.mapping).length, 8);
assert.deepEqual(Object.keys(lite.cast).sort(), Object.keys(original.cast).sort());
let before = 0, after = 0;
const checks = [];
for (const [id, s] of Object.entries(lite.cast)) {
  const old = original.cast[id], meta = lite.mapping[old.file];
  for (const key of ['id', 'layout', 'faces', 'frames', 'frameMs', 'keys', 'worldHeight', 'worldWidth'])
    assert.deepEqual(s[key], old[key]);
  assert.equal(s.worldHeight, 125);
  assert.equal(s.status, 'proposal');
  assert(s.rights && s.source);
  assert.equal(s.file, meta.file);
  assert.equal(s.file, id + '.webp');
  assert.deepEqual(meta.sourceCell, old.cell);
  assert.deepEqual(meta.sourceAnchor, old.anchor);
  const png = readFileSync(src + old.file), webp = readFileSync(out + s.file);
  assert.equal(hash(png), meta.sourceSha256);
  assert.equal(hash(webp), meta.sha256);
  assert.equal(png.length, meta.beforeBytes);
  assert.equal(webp.length, meta.afterBytes);
  before += png.length;
  after += webp.length;
  const image = await sharp(webp).metadata();
  assert.equal(image.format, 'webp');
  assert(image.hasAlpha);
  assert.deepEqual([image.width, image.height], [Math.round(250 * old.cell[0] / old.cell[1]), 250]);
  assert.deepEqual([image.width, image.height], s.cell);
  // Compare all alpha samples and all visible RGB against a full-frame PNG resize before encoding.
  const reference = await sharp(png).resize({ height: 250, kernel: 'lanczos3' }).raw().toBuffer();
  const decoded = await sharp(webp).raw().toBuffer();
  assert.equal(reference.length, image.width * image.height * 4);
  assert.equal(decoded.length, reference.length);
  let alphaDiff = 0, visibleRGBDiff = 0, clear = 0, soft = 0;
  for (let i = 0; i < reference.length; i += 4) {
    const a = reference[i + 3];
    if (a !== decoded[i + 3]) alphaDiff++;
    if (!a) { clear++; continue; }
    if (a < 255) soft++;
    if (reference[i] !== decoded[i] || reference[i + 1] !== decoded[i + 1] || reference[i + 2] !== decoded[i + 2])
      visibleRGBDiff++;
  }
  assert(clear && soft);
  assert.equal(alphaDiff, 0);
  assert.equal(visibleRGBDiff, 0);
  checks.push({ id, cell: s.cell, beforeBytes: png.length, afterBytes: webp.length, clear, soft, alphaDiff, visibleRGBDiff });
}
assert.equal(before, lite.bytes.before);
assert.equal(after, lite.bytes.after);
assert.equal(before - after, lite.bytes.saved);
assert.equal(original.actors.length, 45);
// Compare the unrounded rectangles in the v69 client's single-scale draw path.
function bounds(s, x, y, flip) {
  const k = s.worldHeight / s.cell[1];
  const left = x - (flip ? s.worldWidth - s.anchor[0] * k : s.anchor[0] * k);
  const top = y - s.anchor[1] * k;
  return [left, top, left + s.worldWidth, top + s.worldHeight];
}
let maxBoundsDelta = 0;
for (const { sprite, x, y } of original.actors) {
  for (const flip of [true, false]) {
    const a = bounds(original.cast[sprite], x, y, flip), b = bounds(lite.cast[sprite], x, y, flip);
    maxBoundsDelta = Math.max(maxBoundsDelta, ...a.map((v, i) => Math.abs(v - b[i])));
  }
}
assert(maxBoundsDelta < 1e-9);
const browser = await review(original, lite, src, out, evidence);
const result = {
  status: lite.status, bytes: lite.bytes, placements: original.actors.length, directionsTested: 2, maxBoundsDelta,
  reference: 'Sharp Lanczos3 full-frame resize to 250 px before WebP encoding',
  checks,
  display: 'Chrome, createImageBitmap high, DPR 1, 125 world px high. RGB mean absolute error (0–255) over 84 × 125 px on light and dark grounds.',
  browser,
};
writeFileSync(evidence + 'checks.json', JSON.stringify(result, null, 2) + '\n');
console.log('PASS', checks.length, 'assets, 45 placements, both directions, exact visible RGBA after resize');
console.table(browser);
