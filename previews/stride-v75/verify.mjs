import { start } from '../journey-v73/serve.mjs';
import { once } from 'node:events';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const sharp = require('sharp');
const dir = fileURLToPath(new URL('.', import.meta.url)),
  out = dir + '../../art/final/warrior-stride-v75/';
mkdirSync(dir + 'evidence', { recursive: true });
const manifest = JSON.parse(readFileSync(out + 'manifest.json'));
const {
  frames,
  columns,
  rows,
  cell: [w, h],
  cycleWorld,
  referenceSpeed,
} = manifest;
assert.deepEqual([w, h, frames, columns, rows, ...manifest.anchor], [424, 512, 24, 4, 6, 212, 460]);
assert.equal(
  manifest.frameMs.reduce((a, b) => a + b, 0),
  Math.round((1000 * cycleWorld) / referenceSpeed),
);
const read = async (path) => sharp(path).ensureAlpha().raw().toBuffer();
const [src, png, webp] = await Promise.all(
  [out + '../warrior-v8/run.png', out + 'run.png', out + 'run.webp'].map(read),
);
assert.equal(png.length, 4 * w * h * frames);
assert.equal(webp.length, png.length);
const distinct = new Set(),
  foot = [],
  centres = [];
const keys = manifest.keys.v8;
assert.deepEqual(keys, [0, 2, 6, 9, 12, 13, 18, 21]);
for (let k = 0; k < frames; k++) {
  const hash = createHash('sha256');
  let bottom = 0;
  for (let y = 0; y < h; y++) {
    const pos = ((Math.floor(k / columns) * h + y) * columns + (k % columns)) * w * 4;
    const line = png.subarray(pos, pos + 4 * w);
    const original = keys.indexOf(k);
    if (original >= 0) {
      const offset = ((Math.floor(original / 4) * h + y) * columns + (original % 4)) * w * 4;
      assert.ok(line.equals(src.subarray(offset, offset + w * 4)), 'changed an original pose ' + original);
    }
    if (y < 286)
      assert.ok(
        line.equals(src.subarray(y * columns * w * 4, (y * columns + 1) * w * 4)),
        'upper row ' + y + ' of frame ' + k,
      );
    hash.update(line);
    for (let x = 0; x < w; x++) {
      const i = x * 4;
      if (webp[pos + i + 3] !== line[i + 3]) throw Error('alpha mismatch');
      if (!line[i + 3]) continue;
      // V8 includes a few alpha=1 pixels at the extreme left.
      if (line[i + 3] > 1 && (!x || !y || x === w - 1 || y === h - 1)) throw Error('sprite at cell edge');
      if (line[i + 3] > 128) bottom = y;
      for (let j = 0; j < 3; j++) if (line[i + j] !== webp[pos + i + j]) throw Error('colour mismatch');
    }
  }
  // Estimate the support point consistently from the lower band of the sole.
  // The centre can shift as the heel rolls up, so compare the ends of each plant.
  const start = ((Math.floor(k / columns) * h + bottom - 7) * columns + (k % columns)) * w * 4;
  const sole = [];
  for (let x = 0; x < w; x++) if (png[start + x * 4 + 3] > 100) sole.push(x);
  centres.push((sole[0] + sole.at(-1)) / 2);
  foot.push(bottom);
  distinct.add(hash.digest('hex'));
}
assert.equal(distinct.size, frames);
const support = [0, 12].map((start) => {
  const xs = centres.slice(start, start + 7),
    ys = foot.slice(start, start + 7);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] < xs[i - 1]);
  assert.ok(ys.every((y) => Math.abs(y - 460) <= 7));
  const world = xs.map((x, i) => (x - xs[0]) * 0.228 * 1.23 + (i * cycleWorld) / frames);
  assert.ok(Math.abs(world.at(-1)) < 1 && world.every((x) => Math.abs(x) < 4));
  return { start, soleBottom: ys, soleCentre: xs, relativeWorldX: world.map((x) => Number(x.toFixed(2))) };
});
console.log('All 8 complete originals and 16 breakdowns verified', support);
const server = start(0);
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [],
  results = [];
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(12000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (!r.ok()) errors.push(String(r.status()) + ' ' + r.url());
  });
  // Drive only this preview's animation callback. Other browser timers remain live.
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window),
      draw = CanvasRenderingContext2D.prototype.drawImage;
    let frame,
      time,
      record = null;
    window.requestAnimationFrame = (fn) => {
      if (fn.name !== 'frame') return raf(fn);
      frame = fn;
      return -1;
    };
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
      if (record && this.canvas.id === 'world') {
        const m = this.getTransform();
        if (img instanceof HTMLCanvasElement) {
          record.cx = -m.e;
          record.cy = -m.f;
        }
        if (a.length === 8 && a[4] === -212 && a[5] === -460) {
          record.index = a[0] / a[2] + (4 * a[1]) / a[3];
          record.x = m.e;
          record.y = m.f;
          record.face = Math.sign(m.a);
        }
        if (a[0] === -176 && a[1] === -460) record.idle = true;
      }
      return draw.call(this, img, ...a);
    };
    window.tick = (dt = 0) => {
      record = {};
      time = (time ?? performance.now()) + dt;
      frame(time);
      const value = record;
      record = null;
      return value;
    };
  });
  await p.goto('http://127.0.0.1:' + server.address().port + '/');
  await p.waitForFunction(() => document.body.dataset.mode === 'walk');
  const one = (dt) => p.evaluate((dt) => tick(dt), dt);
  await one(0);
  for (const [width, height, rate, dx, dy] of [
    [1366, 768, 60, 0, 1],
    [1920, 1080, 144, 1, 0],
    [1366, 768, 120, 1, 1],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction(() => document.getElementById('world').width === innerWidth);
    await p.keyboard.press('1');
    const origin = await one(10);
    assert.equal(origin.idle, true);
    const keys = [...(dx ? ['d'] : []), ...(dy ? ['s'] : [])];
    for (const k of keys) await p.keyboard.down(k);
    const r = await p.evaluate(
      (hz) => Array.from({ length: Math.ceil(hz * 1.34) }, () => tick(1000 / hz)),
      rate,
    );
    const indices = new Set();
    let maxError = 0,
      maxAnchorDrift = 0;
    for (const [i, s] of r.entries()) {
      const travel = (referenceSpeed * (i + 1)) / rate;
      const d = Math.hypot(s.cx - origin.cx, s.cy - origin.cy);
      maxError = Math.max(maxError, Math.abs(travel - d));
      maxAnchorDrift = Math.max(maxAnchorDrift, Math.hypot(s.x - width / 2, s.y - height / 2));
      assert.equal(
        s.index,
        Math.floor((travel / cycleWorld) * frames) % frames,
        'index ' + i + ' at ' + rate + 'Hz',
      );
      indices.add(s.index);
    }
    assert.equal(indices.size, frames);
    assert.ok(maxError < 0.002 && maxAnchorDrift < 0.002, JSON.stringify({ maxError, maxAnchorDrift }));
    for (const k of keys) await p.keyboard.up(k);
    assert.equal((await one(16)).idle, true);
    results.push({
      width,
      height,
      rate,
      dx,
      dy,
      steps: r.length,
      distinct: indices.size,
      maxErrorPx: +maxError.toFixed(6),
      maxAnchorDriftPx: +maxAnchorDrift.toFixed(6),
    });
  }
  await p.keyboard.press('1');
  await one(10);
  await p.keyboard.down('a');
  const left = await one(16);
  assert.equal(left.face, -1);
  assert.equal(left.index, 0);
  await p.keyboard.up('a');
  await p.keyboard.down('d');
  const right = await one(30);
  assert.equal(right.face, 1);
  assert.equal(right.index, 1);
  await p.keyboard.press('v');
  await p.waitForFunction(() => document.body.dataset.stride === '8');
  const original = await one(10);
  assert.equal(original.index, 0);
  await p.keyboard.press('v');
  const resumed = await one(10);
  assert.equal(resumed.index, 1);
  assert.equal((await one(10)).index, 2);
  await p.keyboard.up('d');
  assert.equal((await one(16)).idle, true);
  await p.mouse.move(290, 400);
  await p.mouse.down();
  await p.mouse.move(350, 400);
  assert.equal((await one(16)).index, 0);
  await p.mouse.up();
  assert.equal((await one(16)).idle, true);
  await p.setViewportSize({ width: 1920, height: 1080 });
  await p.waitForFunction(() => document.getElementById('world').width === innerWidth);
  await p.keyboard.press('1');
  await one(16);
  await p.waitForTimeout(220);
  await p.keyboard.down('s');
  await p.evaluate(() => {
    for (let i = 0; i < 21; i++) tick(1000 / 60);
  });
  await p.screenshot({ path: dir + 'evidence/plaza-run.jpg', type: 'jpeg', quality: 93 });
  assert.equal(await p.evaluate(() => document.body.dataset.pending), '0');
  assert.deepEqual(errors, []);
  const report = {
    source: 'Chrome, controlled animation timestamps. Timing samples are separate.',
    poses: distinct.size,
    sourceKeysPixelIdentical: keys,
    support,
    lockedRows: 286,
    webpEqualsVisiblePng: true,

    results,
    mirror: true,
    changeDuringStride: true,
    keyboardRelease: true,
    pointerRelease: true,
    errors,
  };
  console.log(results);
  writeFileSync(dir + 'evidence/checks.json', JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
  server.close();
}
