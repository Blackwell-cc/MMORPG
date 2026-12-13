// Produce small, disposable direction grids for the two existing art previews.
// The cost favours the illustrated road centre and the three real river crossings.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { roads, gap, blocksOf } from '../village-v69/world.mjs';
import { paths } from '../youngleaf-v64/world.mjs';
import { cell, width, height, step, offsets } from './trail.mjs';
const dir = fileURLToPath(new URL('.', import.meta.url));
export function inputs(town) {
  const base = dir + '../../art/final/' + (town ? 'village-v69' : 'meadow-v64') + '/';
  const read = (f) => JSON.parse(readFileSync(base + f));
  const map = read('manifest.json');
  if (map.width !== width * step || map.height !== height * step) throw Error('Recheck guide bounds');
  const goal = town ? map.markers.find((m) => m.id === 'guild-clerk') : { x: 6620, y: 560 };
  const blocks = blocksOf(read(map.placement), read(map.definitions));
  return { map, blocks, goal, lines: town ? roads.map((r) => r.line) : paths };
}
function build({ blocks, goal, lines }) {
  const N = width * height,
    penalty = new Uint8Array(N).fill(24);
  const area = (x, y, w, h, fn) => {
    const x0 = Math.max(1, Math.floor((x - w) / step)),
      x1 = Math.min(width - 2, Math.floor((x + w) / step));
    const y0 = Math.max(1, Math.floor((y - h) / step)),
      y1 = Math.min(height - 2, Math.floor((y + h) / step));
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) fn(j * width + i, (i + 0.5) * step, (j + 0.5) * step);
  };
  for (const line of lines)
    for (let n = 0; n < line.length; n += 3) {
      const [x, y] = line[n];
      area(x, y, 100, 100, (i, px, py) => {
        penalty[i] = Math.min(penalty[i], 10 + Math.floor(Math.hypot(x - px, y - py) / 10));
      });
    }
  for (const b of blocks)
    area(b.x, b.y, (b.r ?? b.w / 2) + 72, (b.r ?? b.h / 2) + 72, (i, x, y) => {
      const d = gap(x, y, b);
      if (d < 30) penalty[i] = 255;
      else if (d < 66) penalty[i] = Math.min(255, penalty[i] + Math.ceil((66 - d) / 3));
    });
  for (let i = 0; i < N; i++)
    if (i < width || i >= N - width || i % width === 0 || i % width === width - 1) penalty[i] = 255;
  const flow = new Uint8Array(N),
    cost = new Float64Array(N).fill(Infinity);
  const root = cell(goal.x, goal.y);
  if (penalty[root] === 255) throw Error('Objective is obstructed');
  // One fixed destination per map. Reverse Dijkstra with integer buckets, computed only at preview launch.
  const buckets = [[root]];
  flow[root] = 9;
  cost[root] = 0;
  for (let d = 0; d < buckets.length; d++) {
    if (!buckets[d]) continue;
    for (const k of buckets[d]) {
      if (d !== cost[k]) continue;
      for (let j = 0; j < 8; j++) {
        const b = k + offsets[j];
        if (penalty[b] === 255) continue;
        if (j % 2 && (penalty[k + offsets[j - 1]] === 255 || penalty[k + offsets[(j + 1) % 8]] === 255))
          continue;
        const next = d + Math.round((penalty[k] + penalty[b]) * (j % 2 ? 0.7071 : 0.5));
        if (next >= cost[b]) continue;
        cost[b] = next;
        flow[b] = ((j + 4) % 8) + 1;
        (buckets[next] ??= []).push(b);
      }
    }
    buckets[d] = null;
  }
  return flow;
}
export function bake() {
  mkdirSync(dir + 'dist/', { recursive: true });
  for (const town of [false, true]) {
    const data = inputs(town);
    writeFileSync(dir + 'dist/' + (town ? 'town-01' : 'meadow-01') + '.bin', build(data));
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) bake();
