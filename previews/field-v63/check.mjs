import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import sharp from 'sharp';
import { access, clearance, routeClearance } from './audit.mjs';
import { paintSlimeSpawn, paintClick } from '../../art/fx/field-v63.mjs';
const root = '../../art/final/';
const json = (f) => JSON.parse(readFileSync(root + f + '.json'));
const map = json('meadow-v63/manifest'),
  layout = json('meadow-v63/meadow-01.layout');
async function verify(dir, s, alpha = true) {
  for (const key of ['cell', 'frames', 'anchor', 'worldHeight', 'faces', 'frameMs', 'keys', 'source', 'status'])
    assert.ok(key in s, key);
  assert.equal(s.status, 'proposal');
  assert.equal(s.frameMs.length, s.frames);
  const im = sharp(root + dir + '/' + s.file);
  const meta = await im.metadata();
  assert.deepEqual([meta.width, meta.height], [s.cell[0] * s.frames, s.cell[1]], s.id);
  assert(Math.max(meta.width, meta.height) <= 4096);
  if (!alpha) return;
  assert(meta.hasAlpha, s.id);
  const raw = await im.ensureAlpha().raw().toBuffer();
  for (let i = 0; i < s.frames; i++) {
    let count = 0;
    for (let y = 0; y < meta.height; y++)
      for (let x = 0; x < s.cell[0]; x++) {
        const a = raw[(y * meta.width + i * s.cell[0] + x) * 4 + 3];
        if (a >= 100) {
          count++;
          if (!['brook', 'prop-shadow'].includes(s.id))
            assert(x > 0 && y > 0 && x < s.cell[0] - 1 && y < meta.height - 1, s.id + ' clipped');
        }
      }
    assert(count > 200 && count < s.cell[0] * s.cell[1] * 0.95, s.id);
  }
}
for (const [id, frames, total] of [
  ['down', 7, 600],
  ['hold', 1, 0],
  ['rise', 4, 400],
]) {
  const dir = 'warrior-' + id + '-v63',
    s = json(dir + '/manifest');
  await verify(dir, s);
  assert.deepEqual(s.anchor, [212, 460]);
  assert.deepEqual(s.cell, [424, 512]);
  assert.equal(s.frames, frames);
  assert.equal(
    s.frameMs.reduce((a, b) => a + b),
    total,
  );
}
const lastDown = await sharp(root + 'warrior-down-v63/down.png')
  .extract({ left: 6 * 424, top: 0, width: 424, height: 512 })
  .raw()
  .toBuffer();
assert(
  lastDown.equals(
    await sharp(root + 'warrior-hold-v63/hold.png')
      .raw()
      .toBuffer(),
  ),
);
await verify('coin-v63', json('coin-v63/manifest'));
assert.equal(map.tiles.length, 6);
assert.equal(new Set(map.tiles.map((t) => t.x + ',' + t.y)).size, 6);
for (const t of map.tiles) {
  assert([0, 800, 1600].includes(t.x) && [0, 800].includes(t.y));
  assert.deepEqual(t.cell, [1600, 1600]);
  await verify('meadow-v63', t, false);
}
await verify('meadow-v63', map.minimap, false);
assert.equal(map.minimap.cell[0] / map.minimap.cell[1], 1.5);
for (const s of [...Object.values(map.sprites), map.shadow]) await verify('meadow-v63', s);
for (const i of layout) assert(map.sprites[i.id].collision.length, i.id);
const spawn = clearance(1200, 800).dist;
assert(spawn >= 220);
for (const [x, y, r] of map.candidateClearings) assert(clearance(x, y).dist >= r);
const routes = routeClearance();
assert(routes.every(([r]) => r > 49)); // sampled at <= 1 pixel intervals
const stats = {};
for (const r of [0, 16, 22]) {
  const { percent, mask } = access(r);
  stats[r] = percent;
  assert(percent >= 70);
  assert.equal(mask[944 * 2400 + 2060], 2, 'east bank must connect');
  if (!r)
    for (let y = 0; y < 1600; y++)
      for (let x = 0; x < 2400; x++)
        if (Math.min(x, 2399 - x, y, 1599 - y) < 64) assert.equal(mask[y * 2400 + x], 1, 'edge leak');
}
const code = readFileSync('../../art/fx/field-v63.mjs', 'utf8');
assert(!/\b(window|document|performance|Date|requestAnimationFrame)\b|Math\.random/.test(code));
const params = { x: 96, y: 128, sheets: { slime: await loadImage(root + 'warrior-preview/slime.png') } };
for (const fn of [paintClick, paintSlimeSpawn]) {
  const render = (time, calm = false) => {
    const c = createCanvas(192, 192),
      ctx = c.getContext('2d');
    fn(ctx, time, params, calm);
    assert.equal(ctx.globalAlpha, 1);
    assert.equal(ctx.getTransform().e, 0);
    return c.toBuffer('image/png');
  };
  assert(render(-0.01).equals(render(fn.durationS)));
  assert(!render(0.15).equals(render(-0.01)));
  assert(render(0.15).equals(render(0.15)));
  assert(!render(0.15).equals(render(0.15, true)));
}
console.log('PASS: geometry, fully blocked perimeter, reachable area, sheets, timing, alpha, FX');
console.log({ spawn, stats, routes, placements: layout.length });
