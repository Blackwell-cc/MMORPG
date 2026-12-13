import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const sharp = require('sharp');
const input = fileURLToPath(new URL('../../art/final/village-v69/', import.meta.url));
const output = fileURLToPath(new URL('../../art/final/cast-lite-v74/', import.meta.url));
const original = JSON.parse(readFileSync(input + 'manifest.json'));
const ids = ['guild-clerk', 'gate-guard', 'smith', 'potion-seller', 'healer', 'merchant', 'traveler', 'hunter'];
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const source = 'Blackwell-cc/MMORPG · village-v69 @ 11142cb · v68 project cast @ 661a41f';
const rights = 'Project artwork for Blackwell-cc/MMORPG. See coord/visual-handoff-v69.md.';
const manifest = {
  id: 'cast-lite-v74',
  status: 'proposal',
  source, rights,
  sourceCommit: '11142cb4761a9fe7584d2feac5e5a820cb729136',
  sourceDirectory: 'art/final/village-v69/',
  target: 'Only replace manifest.cast in the v69 world renderer. Keep actors, flips, and map id.',
  units: 'cell is the WebP image size. Both anchor axes use the v69 height scale: multiply by worldHeight / cell[1] without rounding.',
  encoding: { format: 'webp', lossless: true, height: 250, kernel: 'lanczos3', sharp: sharp.versions.sharp },
  mapping: {},
  cast: {},
};
assert.deepEqual(Object.keys(original.cast).sort(), [...ids].sort());
mkdirSync(output, { recursive: true });
let before = 0, after = 0;
for (const id of ids) {
  const entry = original.cast[id];
  const file = id + '.webp';
  const png = readFileSync(input + entry.file);
  const inputMeta = await sharp(png).metadata();
  assert.deepEqual([inputMeta.width, inputMeta.height], entry.cell);
  assert.deepEqual(entry.anchor, [inputMeta.width / 2, inputMeta.height]);
  assert.equal(entry.worldHeight, 125);
  assert(inputMeta.hasAlpha);
  // Height only. No trimming, padding or crop. Sharp filters RGBA with premultiplied alpha.
  const { data, info } = await sharp(png)
    .resize({ height: 250, kernel: 'lanczos3' })
    .webp({ lossless: true, effort: 6 })
    .toBuffer({ resolveWithObject: true });
  writeFileSync(output + file, data);
  // The v69 client scales both axes by height. Keep its exact world-space centre despite width rounding.
  const anchor = entry.anchor.map((v) => v * info.height / inputMeta.height);
  manifest.cast[id] = {
    ...entry, file, cell: [info.width, info.height], anchor,
    status: 'proposal', source: source + ' · ' + entry.file, rights,
  };
  manifest.mapping[entry.file] = {
    file, sourceCell: entry.cell, sourceAnchor: entry.anchor,
    beforeBytes: png.length, afterBytes: data.length,
    sourceSha256: hash(png), sha256: hash(data),
  };
  before += png.length;
  after += data.length;
}
manifest.bytes = { before, after, saved: before - after, savedPercent: +(100 * (1 - after / before)).toFixed(2) };
writeFileSync(output + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(ids.length, 'WebP', manifest.bytes);
