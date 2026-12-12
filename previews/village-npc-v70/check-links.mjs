// Verify against a pinned snapshot, independent of ongoing work in the gameplay checkout.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { roads } from '../village-v69/world.mjs';
import { old, village } from './reference.mjs';
const rev = '5c3ee5c1579cb664afa9636ec3341dac3d838463';
const get = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8e6 });
assert.equal(get('remote', 'get-url', 'origin').trim(), 'https://github.com/Blackwell-cc/MMORPG.git');
for (const file of [
  'rules/collision.ts',
  'rules/geometry.ts',
  'data/maps.ts',
  'data/meadow-v64.generated.ts',
]) {
  const path = 'dist/shared/' + file;
  mkdirSync('dist/shared/' + file.split('/')[0], { recursive: true });
  writeFileSync(path, get('show', rev + ':packages/shared/src/' + file));
}
const { compileCollision, isBlocked, moveBody } = await import(
  pathToFileURL('dist/shared/rules/collision.ts')
);
const { PROP_DEFS, MEADOW_01 } = await import(pathToFileURL('dist/shared/data/maps.ts'));
const parse = (file) => JSON.parse(readFileSync(old + file));
const town = { ...parse('map.json'), id: 'town-01', props: parse(village.placement) };
const defs = parse(village.definitions);
const world = compileCollision(town, defs);
const report = {
  rev,
  duplicatePropIds: Object.keys(defs).filter((k) => Object.hasOwn(PROP_DEFS, k)),
  gates: [],
};
for (const [map, w, linkId] of [
  [town, world, 'meadow-gate'],
  [MEADOW_01, compileCollision(MEADOW_01, PROP_DEFS), 'town-gate'],
]) {
  const g = map.links.find((l) => l.id === linkId);
  const { x, y } = g.arrive;
  assert(Math.hypot(x - g.x, y - g.y) > g.radius + 16);
  assert(!isBlocked(w, x, y, 16));
  for (const [a, b] of [
    [g.arrive, g],
    [g, g.arrive],
  ]) {
    const next = moveBody(w, a.x, a.y, b.x - a.x, b.y - a.y, 16);
    assert(Math.hypot(next.x - b.x, next.y - b.y) < 0.01);
  }
  report.gates.push({ id: map.id, link: g, arrivalOutsideRadius: true, walkToAndFromGate: true });
}
for (const a of [...village.actors, ...town.landmarks]) assert(!isBlocked(world, a.x, a.y, 16));
for (const { line } of roads) {
  let p = { x: line[0][0], y: line[0][1] };
  for (let i = 1; i < line.length + 6; i += 6) {
    const [x, y] = line[Math.min(i, line.length - 1)];
    p = moveBody(world, p.x, p.y, x - p.x, y - p.y, 16);
    assert(Math.hypot(p.x - x, p.y - y) < 0.01);
  }
}
report.roads = roads.length;
report.castPositions = village.actors.length;
report.landmarks = town.landmarks.length;
writeFileSync('evidence/gates.json', JSON.stringify(report, null, 2) + '\n');
console.log(report);
