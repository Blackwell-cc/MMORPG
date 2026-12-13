import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, out, read, sources, sharp, sha256, maps, town } from './source.mjs';

const client = process.argv[2];
const manifest = read(out + 'manifest.json');
const { files, totals } = manifest;
assert.equal(manifest.status, 'proposal');
assert.deepEqual(manifest.sources, sources);
assert.deepEqual(Object.keys(manifest.sprites), Object.keys(town.sprites));
assert.deepEqual(Object.keys(manifest.maps), Object.keys(maps));
assert.equal(Object.keys(manifest.sprites).length, 51);

const used = new Map();
function inspect(s, candidate, mapId) {
  // Validate the entire original entry, including exact floating point geometry and aliases.
  const previous = sources[mapId].client + s.file;
  const { file, bytes, sourceBytes } = files[previous];
  assert.deepEqual(candidate, {
    ...s, file, bytes, sourceBytes, mapId, previous,
    status: 'proposal', rights: sources[mapId].rights,
  });
  const ref = used.get(previous);
  if (ref) assert.deepEqual(s.cell, ref.cell);
  else used.set(previous, s);
}
for (const [id, s] of Object.entries(town.sprites)) inspect(s, manifest.sprites[id], 'town-01');
inspect(town.shadow, manifest.shadow, 'town-01');
for (const [id, s] of Object.entries(maps)) {
  inspect(s, manifest.maps[id], id);
  assert.deepEqual(s.cell, [1920, 1080]);
  assert.deepEqual([s.worldWidth, s.worldHeight], [7680, 4320]);
  assert(manifest.maps[id].bytes <= 600000, id + ' minimap');
}
assert.deepEqual([...used.keys()].sort(), Object.keys(files).sort());
assert.equal(used.size, 45);
assert.equal(totals.uniqueFiles, used.size);
const names = Object.values(files).map((f) => f.file);
assert.deepEqual(readdirSync(out).sort(), ['manifest.json', ...names].sort());

// Optional read-only check against Claude's public/art. Cast, ground and meadow props stay separate.
if (client) {
  const base = join(client, 'v69');
  const game = read(join(base, 'manifest.json'));
  assert.equal(game.id, 'town-01');
  for (const key of ['sprites', 'shadow', 'minimap']) assert.deepEqual(game[key], town[key]);
  const cast = new Set(Object.values(game.cast).map((s) => s.file));
  const pngs = readdirSync(base).filter((p) => p.endsWith('.png') && !cast.has(p));
  assert.deepEqual(pngs.map((p) => 'v69/' + p).sort(), [...used.keys()].filter((p) => p.startsWith('v69/')).sort());
}

// Score only visible colors. The alpha channel is checked byte for byte, even at translucent edges.
// Normalize by squared coverage so empty pixels do not inflate PSNR.
const rgba = (buf) => sharp(buf).ensureAlpha().raw().toBuffer();
function score(a, b) {
  assert.equal(a.length, b.length);
  let color = 0, luma = 0, weight = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] !== b[i + 3]) assert.fail('Alpha changed at pixel ' + i / 4);
    const w = (a[i + 3] / 255) ** 2;
    const r = a[i] - b[i], g = a[i + 1] - b[i + 1], blue = a[i + 2] - b[i + 2];
    color += w * (r * r + g * g + blue * blue) / 3;
    luma += w * (0.2126 * r + 0.7152 * g + 0.0722 * blue) ** 2;
    weight += w;
  }
  assert(weight > 0);
  const db = (error) => error ? +(10 * Math.log10(255 ** 2 * weight / error)).toFixed(2) : 'exact';
  return { rgbDb: db(color), lumaDb: db(luma) };
}

const rows = [];
let oldBytes = 0, newBytes = 0;
for (const [previous, s] of used) {
  const item = files[previous];
  const mapId = previous.startsWith('v69/') ? 'town-01' : 'meadow-01';
  assert.equal(item.mapId, mapId);
  assert.equal(item.status, 'proposal');
  assert.equal(item.sourcePath, sources[mapId].directory + s.file);
  const png = readFileSync(root + item.sourcePath);
  const packed = readFileSync(out + item.file);
  assert.equal(sha256(png), item.sourceSha256);
  assert.equal(sha256(packed), item.sha256);
  if (client) assert.equal(sha256(readFileSync(join(client, previous))), item.sourceSha256, previous);
  assert.equal(item.sourceBytes, png.length);
  assert.equal(item.bytes, packed.length);
  assert(packed.length <= png.length);
  if (item.encoding === 'original PNG') assert.deepEqual(png, packed);
  else assert.equal((await sharp(packed).metadata()).format, 'webp');
  for (const input of [png, packed]) {
    const meta = await sharp(input).metadata();
    assert.deepEqual([meta.width, meta.height], s.cell, previous);
  }
  const a = await rgba(png), b = await rgba(packed);
  const metrics = score(a, b);
  if (item.encoding !== 'WebP') assert.equal(metrics.rgbDb, 'exact');
  else {
    // Regression floors for this pack. Check both visible color and fine light/dark edges.
    const [rgb, luma] = s.id === 'minimap' ? [29, 33] : [32, 40];
    assert(metrics.rgbDb >= rgb && metrics.lumaDb >= luma, previous + ' quality');
  }
  const row = { previous, file: item.file, sourceBytes: png.length, bytes: packed.length, ...metrics };
  if (s.id === 'minimap') {
    // Decode at native size first, then resample the two identical extents as a minimap.
    const scaled = (buf) => sharp(buf, { raw: { width: 1920, height: 1080, channels: 4 } })
      .resize(256, 144).raw().toBuffer();
    row.at256x144 = score(await scaled(a), await scaled(b));
    assert(row.at256x144.rgbDb >= 40, previous);
  }
  rows.push(row);
  oldBytes += png.length;
  newBytes += packed.length;
}
assert.equal(oldBytes, totals.sourceBytes);
assert.equal(newBytes, totals.bytes);
const report = {
  ...totals, reductionPercent: +((1 - newBytes / oldBytes) * 100).toFixed(2),
  sprites: Object.keys(manifest.sprites).length, alphaMismatches: 0,
  metric: 'PSNR in dB of RGB and Rec.709 luma, weighted by squared alpha. Native size unless stated.',
  rows,
};
console.table(rows.map(({ previous, bytes, rgbDb, lumaDb }) => ({ previous, bytes, rgbDb, lumaDb })));
console.log('All unique images checked', totals, client ? 'including public/art' : 'against original art');
writeFileSync(new URL('report.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
