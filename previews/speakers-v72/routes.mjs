// Inspection positions only. Rebuild with node previews/speakers-v72/routes.mjs.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { blocksOf, gap } from '../village-v69/world.mjs';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const village = (file) => load('../../art/final/village-v69/' + file);
const map = village('manifest.json');
const blocks = blocksOf(village(map.placement), village(map.definitions));
const { cast } = load('../../art/final/village-npc-v70/manifest.json');
const markers = map.markers.filter((m) => m.kind === 'talk');
const actors = new Set(map.actors.filter((a) => a.role === 'talk'));
assert.equal(markers.length, 9);
assert.equal(actors.size, markers.length);

// Same collision margin and nearest E prompt as village-v69/explore.mjs.
function safe(x, y) {
  return x >= 16 && y >= 16 && x <= map.width - 16 && y <= map.height - 16 &&
    !blocks.some((b) => gap(x, y, b) < 16);
}
function promptAt(x, y) {
  let nearest, best = Infinity;
  for (const m of map.markers) {
    const d = Math.hypot(x - m.x, y - m.y);
    if (d < best && d < (m.kind === 'exit' ? 295 : 175)) {
      nearest = m;
      best = d;
    }
  }
  return nearest;
}

const routes = markers.map((marker) => {
  const { id, label, x, y } = marker;
  const match = [...actors].filter((a) => a.x === x && a.y === y && a.sprite === id);
  assert.equal(match.length, 1, label + ' needs exactly one matching actor');
  const [actor] = match;
  actors.delete(actor);
  const { flip } = actor;
  assert.equal(typeof flip, 'boolean');
  // The potion seller faces left in the source art. Keep the placement flag as-is.
  const { faces } = cast[id];
  assert(['left', 'right'].includes(faces));
  const looksLeft = (faces === 'left') !== flip;
  const standX = x + (looksLeft ? -124 : 124);
  const standY = y + 26;
  assert(safe(standX, standY), label + ' is blocked');
  assert.equal(promptAt(standX, standY), marker, label + ' does not own the E prompt');
  // Use a conservative 120 x 144 box around the player, including the run frames.
  for (const a of map.actors) {
    const s = map.cast[a.sprite];
    const clear = Math.abs(standX - a.x) > 60 + s.worldWidth / 2 ||
      standY - 129 > a.y || standY + 15 < a.y - s.worldHeight;
    assert(clear, label + ' overlaps ' + a.sprite);
  }
  return { id, label, x, y, flip, standX, standY };
});
assert.equal(actors.size, 0);
const out = new URL('routes.json', import.meta.url);
if (process.argv.includes('--check')) assert.deepEqual(load('routes.json'), routes);
else writeFileSync(out, JSON.stringify(routes, null, 2) + '\n');
console.log(routes.length + ' matching village speakers, clear stand positions and E prompts');
