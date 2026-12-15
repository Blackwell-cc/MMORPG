import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = url => readFileSync(url, 'utf8');
const entry = new URL('../../data/World/default-atlas.json', import.meta.url);
const {manifest, maps, previewMapId} = JSON.parse(read(entry));
const base = new URL(manifest, entry);
const atlas = JSON.parse(read(base));
const {width, height, zones, edges, firstFrameEdge} = atlas;
for (const url of [new URL(atlas.terrain, base), new URL('default.png', import.meta.url)]) {
  const png = readFileSync(url);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height]);
}
assert.ok(readFileSync(new URL(atlas.lock, base)).length);
assert.equal(zones.length, 37);
assert.equal(new Set(zones.map(z => z.id)).size, zones.length);
assert.equal(zones.filter(z => z.id.startsWith('core-')).length, 9);
assert.deepEqual(Object.keys(maps).sort(), ['core-c', 'core-ne']);
const locked = zones.filter(zone => !Object.hasOwn(maps, zone.id));
assert.equal(locked.length, 35);
assert.equal(new Set(locked.map(z => z.anchor.join(','))).size, locked.length);
assert.equal(maps['core-c'].mapId, 'town-01');
assert.equal(maps['core-ne'].mapId, previewMapId);
assert.equal(previewMapId, 'meadow-01');
assert.match(read(new URL('../../packages/shared/src/constants.ts', entry)), /FIRST_MAP\s*=\s*\{\s*id:\s*"meadow-01"/);
assert.match(read(new URL('../../packages/shared/src/data/maps.ts', entry)), /id:\s*"cave"[^}]+\}[^}]*to:\s*null/);

const used = edges.map(() => []);
let area = 0;
for (const {id, ring, anchor} of zones) {
  assert.ok(ring.length >= 3 && new Set(ring.map(Math.abs)).size === ring.length, id);
  const [x, y] = anchor;
  assert.ok(x > 0 && y > 0 && x < width && y < height, id);
  let start, last, signed = 0;
  for (const k of ring) {
    const edge = edges[Math.abs(k) - 1];
    assert.ok(edge && (edge.length === 4 || (edge.length > 2 && edge.length % 6 === 2)), id);
    used[Math.abs(k) - 1].push(Math.sign(k));
    const from = k > 0 ? edge.slice(0,2) : edge.slice(-2);
    const to = k > 0 ? edge.slice(-2) : edge.slice(0,2);
    if (last) assert.deepEqual(last, from, id);
    start ??= from;
    last = to;
    signed += from[0] * to[1] - from[1] * to[0];
  }
  assert.deepEqual(last, start, id);
  assert.ok(signed > 0, id);
  area += signed / 2;
}
for (const [i, signs] of used.entries()) {
  assert.deepEqual(signs.sort(), i + 1 < firstFrameEdge ? [-1, 1] : [1], 'edge ' + (i+1));
}
assert.equal(area, width * height);
console.log(`${atlas.id} · ${width}×${height} · ${zones.length} closed outlines · ${firstFrameEdge-1} shared edges · ${zones.length - locked.length} maps · ${locked.length} locks · cave closed`);
