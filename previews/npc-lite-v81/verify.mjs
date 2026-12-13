// Validate the original source, both deliveries and what Chrome draws in the review.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const dir = fileURLToPath(new URL('.', import.meta.url));
const game = process.argv[2] && resolve(process.argv[2]);
const art = resolve(dir, '../../art/final');
const file = (part, name) => join(art, part, name);
const cast = (p) => JSON.parse(readFileSync(file(p, 'manifest.json'))).cast;
const sumHash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const source = cast('npc-motion-v71'),
  idle = cast('npc-lite-v81/idle'),
  portrait = cast('npc-lite-v81/portraits');
const ids = Object.keys(source);
assert.equal(ids.length, 8);
assert.deepEqual(ids, Object.keys(idle));
assert.deepEqual(ids, Object.keys(portrait));
let before = 0,
  sheets = 0,
  faces = 0;
for (const id of ids) {
  const s = source[id],
    a = idle[id],
    p = portrait[id];
  const original = readFileSync(file('npc-motion-v71', s.file));
  const hash = sumHash(original);
  if (game) assert.equal(sumHash(readFileSync(join(game, s.file))), hash);
  for (const [kind, o] of [
    ['idle', a],
    ['portraits', p],
  ]) {
    const b = readFileSync(file('npc-lite-v81/' + kind, o.file));
    assert.equal(b.length, o.bytes);
    assert.equal(sumHash(b), o.sha256);
    assert.equal(o.sourceSha256, hash);
    assert.equal(o.status, 'proposal');
    assert.equal(o.id, id);
    assert.equal(o.faces, s.faces);
    assert(o.rights);
  }
  for (const k of ['frames', 'columns', 'frameMs', 'durationS', 'keys', 'worldHeight', 'worldWidth', 'loop'])
    assert.deepEqual(a[k], s[k]);
  assert.deepEqual(a.anchor, [a.cell[0] / 2, a.cell[1]]);
  assert.deepEqual(p.cell, [254, 292]);
  assert.deepEqual(p.anchor, [127, 292]);
  before += original.length;
  sheets += a.bytes;
  faces += p.bytes;
}
const evidence = join(dir, 'evidence');
mkdirSync(evidence, { recursive: true });
const { start } = await import('./serve.mjs');
const server = start(0);
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (!r.ok()) errors.push(r.url());
  });
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  const wait = (id) => page.waitForFunction((id) => document.body.dataset.actor === id, id);
  await wait(ids[0]);
  await page.evaluate(() => document.fonts.ready);
  const shot = async (name) =>
    page.screenshot({ path: join(evidence, name + '.jpg'), quality: 94, type: 'jpeg' });
  await shot('guild-1366');
  let maxError = 0;
  for (const id of ids) {
    await page.locator('[data-id="' + id + '"]').click();
    await wait(id);
    const result = await page.evaluate(() => {
      const canvases = (type) => [...document.querySelectorAll(type + ' canvas')];
      function compare(type) {
        const [a, b] = canvases(type).map(
          (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
        );
        let total = 0,
          n = 0;
        for (let i = 0; i < a.length; i += 4) {
          if (!a[i + 3] && !b[i + 3]) continue;
          for (let j = 0; j < 3; j++) total += Math.abs(a[i + j] * a[i + 3] - b[i + j] * b[i + 3]) / 255;
          n++;
        }
        if (n < 1200) throw Error('Empty image');
        return total / (n * 3);
      }
      const frame = document.getElementById('frame');
      const errors = [];
      for (const flipped of [false, true]) {
        if (flipped) document.getElementById('flip').click();
        errors.push(compare('.portrait'));
        for (let i = 1; i <= 24; i++) {
          frame.value = i;
          frame.dispatchEvent(new Event('input'));
          errors.push(compare('.hero'));
        }
      }
      document.getElementById('flip').click();
      return Math.max(...errors);
    });
    assert(result < 22, id + ' colour difference ' + result);
    maxError = Math.max(maxError, result);
  }
  await page.locator('#zoom').click();
  assert.equal(await page.locator('#zoom').textContent(), 'ฉาก 150%');
  await page.locator('#play').click();
  await page.waitForFunction(() => document.getElementById('frame').value !== '24');
  await page.locator('#play').click();
  await page.locator('[data-id="smith"]').click();
  await wait('smith');
  await page.mouse.move(0, 0);
  for (const [width, height] of [
    [1920, 1080],
    [768, 900],
    [390, 844],
    [320, 680],
  ]) {
    await page.setViewportSize({ width, height });
    assert(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('button')].every((b) => b.scrollWidth <= b.clientWidth + 1),
      ),
      String(width),
    );
    if (width === 1920) await shot('smith-1920');
    if (width === 390) await shot('smith-touch');
  }
  assert.deepEqual(errors, []);
  const report = {
    actors: ids.length,
    framesPerActor: 24,
    orientations: 2,
    originalBytes: before,
    idleBytes: sheets,
    portraitBytes: faces,
    combinedBytes: sheets + faces,
    reductionPercent: +(100 - ((sheets + faces) * 100) / before).toFixed(2),
    maxMeanAbsolutePremultipliedRGBErrorOnVisiblePixels: +maxError.toFixed(3),
    matchedGameSources: game ? ids.length : null,
    errors,
  };
  writeFileSync(join(evidence, 'checks.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('PASS', report);
} finally {
  await browser?.close();
  server.close();
}
