import { readFileSync } from 'node:fs';
import { collisionDistance, absolute, paths } from './geometry.mjs';
const load = (f) => JSON.parse(readFileSync('../../art/final/meadow-v63/' + f + '.json'));
const { sprites, candidateClearings } = load('manifest');
const pieces = load('meadow-01.layout');
const blocks = pieces.flatMap((i) =>
  absolute(i, sprites[i.id]).map((b) => ({ ...b, id: i.id + '@' + i.x + ',' + i.y })),
);
export function clearance(x, y) {
  let dist = Infinity,
    id;
  for (const b of blocks) {
    const d = collisionDistance(x, y, b);
    if (d < dist) {
      dist = d;
      id = b.id;
    }
  }
  return { dist, id };
}
export function access(radius) {
  const w = 2400,
    h = 1600,
    mask = new Uint8Array(w * h);
  for (const b of blocks) {
    const dx = (b.radius ?? b.width / 2) + radius,
      dy = (b.radius ?? b.height / 2) + radius;
    for (let y = Math.max(0, Math.floor(b.y - dy)); y < Math.min(h, b.y + dy); y++)
      for (let x = Math.max(0, Math.floor(b.x - dx)); x < Math.min(w, b.x + dx); x++)
        if (collisionDistance(x + 0.5, y + 0.5, b) <= radius) mask[y * w + x] = 1;
  }
  const q = new Uint32Array(w * h);
  let i = 0,
    n = 1;
  q[0] = 800 * w + 1200;
  mask[q[0]] = 2;
  while (i < n) {
    const at = q[i++];
    for (const next of [at - 1, at + 1, at - w, at + w])
      if (mask[next] === 0) {
        mask[next] = 2;
        q[n++] = next;
      }
  }
  return { percent: (100 * n) / (w * h), mask };
}
export function routeClearance() {
  const result = [];
  for (const path of paths) {
    let min = Infinity;
    const bad = new Set();
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [x2, y2] = path[i],
        m = Math.ceil(Math.hypot(x2 - x, y2 - y));
      for (let j = 0; j <= m; j++) {
        const { dist, id } = clearance(x + ((x2 - x) * j) / m, y + ((y2 - y) * j) / m);
        if (dist < min) min = dist;
        if (dist < 49) bad.add(id);
      }
    }
    result.push([min, [...bad]]);
  }
  return result;
}
if (process.argv[1]?.endsWith('audit.mjs')) {
  console.log('Spawn', clearance(1200, 800), 'Routes', routeClearance());
  for (const p of candidateClearings) console.log('Clearing', p, clearance(...p));
  for (const r of [0, 16, 22]) console.log('Walkable', r, access(r).percent);
}
