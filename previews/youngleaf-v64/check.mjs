import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { blocksOf, paths, gap, W, H, landmarks, crossings } from './world.mjs';
import sharp from 'sharp';
const root = '../../art/final/meadow-v64/';
const read = (f) => JSON.parse(readFileSync(root + f + '.json'));
const m = read('manifest'),
  props = read('meadow-01.layout'),
  defs = read('prop-defs');
const layout = { ...read('map'), props },
  blocks = blocksOf(props, defs);
assert.equal(layout.paintedInGround, false);
assert.deepEqual([layout.width, layout.height], [W, H]);
assert.deepEqual(m.spawn, layout.spawn);
const report = {
  map: m.id,
  worldSize: [W, H],
  props: props.length,
  colliders: blocks.length,
  tiles: m.tiles.length,
  accessiblePercent: {},
};
assert.equal(m.tiles.length, 48);
assert.equal(new Set(m.tiles.map((t) => t.x + ',' + t.y)).size, 48);
for (const s of [...m.tiles, ...Object.values(m.sprites), m.shadow, m.minimap]) {
  const im = sharp(root + s.file),
    m1 = await im.metadata();
  assert.deepEqual([m1.width, m1.height], s.cell);
  assert(s.cell.every((n) => n <= 4096));
  assert.equal(s.status, 'proposal');
  if (s.file.endsWith('.webp')) {
    assert(s.x % 960 === 0 && s.y % 720 === 0 && s.x < W && s.y < H);
    continue;
  }
  if (s.id === 'minimap') continue;
  assert(m1.hasAlpha, s.id);
  if (s.layer) assert.deepEqual(s.colliders, defs[s.id].colliders);
}
const clearance = (x, y) => blocks.reduce((n, b) => Math.min(n, gap(x, y, b)), Infinity);
report.spawnClearance = clearance(layout.spawn.x, layout.spawn.y);
assert(report.spawnClearance >= 220);
for (const [x, y, r] of m.clearings) assert(clearance(x, y) >= r, 'clearing ' + x + ',' + y);
let min = Infinity,
  maxStep = 0;
for (const path of paths)
  for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i];
    if (i > 0) maxStep = Math.max(maxStep, Math.hypot(x - path[i - 1][0], y - path[i - 1][1]));
    for (const b of blocks)
      if (Math.abs(b.x - x) < 520 && Math.abs(b.y - y) < 400) min = Math.min(min, gap(x, y, b));
  }
report.routeClearanceLowerBound = min - maxStep / 2;
assert(report.routeClearanceLowerBound >= 48);
function flood(radius) {
  const n = W * H,
    mask = new Uint8Array(n),
    q = new Uint32Array(n);
  for (const b of blocks) {
    const w = (b.r ?? b.w / 2) + radius,
      h = (b.r ?? b.h / 2) + radius;
    for (let y = Math.max(0, Math.floor(b.y - h)); y < Math.min(b.y + h, H); y++)
      for (let x = Math.max(0, Math.floor(b.x - w)); x < Math.min(b.x + w, W); x++)
        if (gap(x + 0.5, y + 0.5, b) <= radius) mask[y * W + x] = 1;
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x += x === 63 && y >= 64 && y < H - 64 ? W - 127 : 1)
      if (Math.min(x, y, W - x - 1, H - y - 1) < 64) assert.equal(mask[y * W + x], 1);
  let first = 0,
    last = 1;
  q[0] = layout.spawn.y * W + layout.spawn.x;
  mask[q[0]] = 2;
  while (first < last) {
    const i = q[first++];
    for (const j of [i - 1, i + 1, i - W, i + W])
      if (!mask[j]) {
        mask[j] = 2;
        q[last++] = j;
      }
  }
  for (const p of landmarks) assert.equal(mask[p.y * W + p.x], 2, p.name);
  for (const [x, y] of m.clearings) assert.equal(mask[y * W + x], 2);
  return (last * 100) / n;
}
for (const r of [0, 16, 22]) {
  report.accessiblePercent[r] = flood(r);
  assert(report.accessiblePercent[r] >= 70);
}
report.landmarksReached = landmarks.length;
if (process.argv[2]) {
  const game = resolve(process.argv[2]);
  const git = (...args) => execFileSync('git', ['-C', game, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('remote', 'get-url', 'origin'), 'https://github.com/Blackwell-cc/MMORPG.git');
  assert.equal(
    git(
      'status',
      '--porcelain',
      '--',
      'packages/shared/src/rules/collision.ts',
      'packages/shared/src/data/maps.ts',
    ),
    '',
  );
  const { compileCollision, isBlocked, moveBody } = await import(
    pathToFileURL(resolve(game, 'packages/shared/src/rules/collision.ts')).href
  );
  const world = compileCollision(layout, defs);
  assert.equal(world.circles.length + world.rects.length, blocks.length);
  const checks = [];
  for (const r of [16, 22]) {
    assert(Math.abs(moveBody(world, 5930, 2010, 0, -165, r).y - 1845) < 0.001, 'pass under arch');
    for (const a of landmarks) assert(!isBlocked(world, a.x, a.y, r), a.id);
    for (const [x, y] of crossings) {
      for (const dir of [-1, 1]) {
        const end = moveBody(world, x - dir * 220, y, dir * 440, 0, r);
        assert(Math.abs(end.x - (x + dir * 220)) < 0.01 && Math.abs(end.y - y) < 0.01);
        checks.push([x, y, r, dir]);
      }
      assert(isBlocked(world, x, y + 137, r));
      assert(isBlocked(world, x, y - 137, r));
    }
    for (const path of paths) {
      let p = { x: path[0][0], y: path[0][1] };
      for (let j = 1; j < path.length; j += 3) {
        const [x, y] = path[j];
        p = moveBody(world, p.x, p.y, x - p.x, y - p.y, r);
        assert(Math.hypot(p.x - x, p.y - y) < 0.01);
      }
    }
  }
  report.sharedCollision = {
    commit: git('rev-parse', 'HEAD'),
    crossingsChecked: checks.length,
    pathsEachRadius: paths.length,
    blockedStreamSamples: 12,
  };
  writeFileSync('evidence/compatibility.json', JSON.stringify(report, null, 2) + '\n');
}
console.log(report);
