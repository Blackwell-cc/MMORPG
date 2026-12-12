import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { blocksOf, roads, gap, W, H, landmarks } from './world.mjs';
import sharp from 'sharp';
const root = '../../art/final/village-v69/';
const read = (f) => JSON.parse(readFileSync(root + f + '.json'));
const m = read('manifest'),
  props = read('village-01.layout'),
  defs = read('prop-defs');
const layout = { ...read('map'), props },
  blocks = blocksOf(props, defs);
assert.equal(layout.paintedInGround, false);
assert.deepEqual(layout.landmarks, landmarks);
assert.deepEqual(layout.links, m.links);
for (const s of Object.values(m.sprites)) assert(['water', 'deck', 'depth'].includes(s.layer));
for (const link of layout.links) {
  assert.equal(link.to, null);
  assert(Math.hypot(link.x - link.arrive.x, link.y - link.arrive.y) > link.radius + 22);
  assert(blocks.every((b) => gap(link.x, link.y, b) > link.radius + 22));
}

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
for (const s of [...m.tiles, ...Object.values(m.sprites), ...Object.values(m.cast), m.shadow, m.minimap]) {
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
assert(report.spawnClearance >= layout.spawn.clearRadius);
const paths = roads.map((s) => s.line);
report.roads = paths.length;
report.castPositions = m.actors.length;
for (const a of m.actors) {
  assert(m.cast[a.sprite]);
  assert(clearance(a.x, a.y) >= 22, a.sprite);
}
assert(
  m.actors
    .filter((a) => a.role === 'talk')
    .every((a) => m.markers.some((k) => k.id === a.sprite && k.x === a.x && k.y === a.y)),
);
assert.equal(new Set(m.markers.map((k) => k.label)).size, m.markers.length);
assert(clearance(6060, 286) > 30);
assert(clearance(3840, 953) > 30);
assert.equal(clearance(3840, 802), 0);
assert.equal(clearance(6255, 530), 0);
// Every point on a segment is within half its length of one endpoint.
// Use the length of this segment, including the longer intervals near the south gate.
let min = Infinity;
for (const path of paths) {
  let prev = clearance(...path[0]);
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i],
      next = clearance(x, y);
    min = Math.min(min, Math.min(prev, next) - Math.hypot(x - path[i - 1][0], y - path[i - 1][1]) / 2);
    prev = next;
  }
}
report.routeClearanceLowerBound = min;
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
  for (const a of [...m.actors, { x: 3345, y: 1150 }, { x: 6060, y: 286 }, { x: 3840, y: 953 }])
    assert.equal(mask[a.y * W + a.x], 2, a.sprite);
  for (const path of paths)
    for (const [x, y] of path) assert.equal(mask[Math.floor(y) * W + Math.floor(x)], 2);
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
  for (const radius of [16, 22]) {
    const walk = (x, y, ex, ey) => {
      const p = moveBody(world, x, y, ex - x, ey - y, radius);
      assert(Math.hypot(p.x - ex, p.y - ey) < 0.001, 'walk ' + [x, y, ex, ey]);
    };
    for (const a of [...m.actors, ...landmarks]) assert(!isBlocked(world, a.x, a.y, radius));
    for (const path of paths) {
      for (let i = 0; i < path.length - 1; i += 6)
        walk(...path[i], ...path[Math.min(i + 6, path.length - 1)]);
    }
    walk(6060, 785, 6060, 286);
    walk(6060, 286, 6060, 785);
    walk(3840, 1260, 3840, 953);
    walk(3840, 953, 3840, 1260);
    assert(isBlocked(world, 5850, 550, radius) && isBlocked(world, 6260, 550, radius));
    assert(isBlocked(world, 3840, 797, radius));
  }
  const { MEADOW_01, PROP_DEFS } = await import(
    pathToFileURL(resolve(game, 'packages/shared/src/data/maps.ts')).href
  );
  const meadow = compileCollision(MEADOW_01, PROP_DEFS);
  const link = MEADOW_01.links.find((l) => l.id === 'town-gate');
  assert.deepEqual(link.arrive, { x: 6620, y: 720 });
  assert(!isBlocked(meadow, link.arrive.x, link.arrive.y, 16));
  const toGate = moveBody(
    meadow,
    link.arrive.x,
    link.arrive.y,
    link.x - link.arrive.x,
    link.y - link.arrive.y,
    16,
  );
  assert(Math.hypot(toGate.x - link.x, toGate.y - link.y) < 0.01);
  report.sharedCollision = {
    commit: git('rev-parse', 'HEAD'),
    meadowReturnVerified: link.arrive,
    radii: [16, 22],
    routesPerRadius: paths.length,
    gateAndStairsBothWays: true,
  };
  writeFileSync('evidence/compatibility.json', JSON.stringify(report, null, 2) + '\n');
}
console.log(report);
