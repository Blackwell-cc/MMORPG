import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { root, out, sources, sharp, sha256, items, maps, town } from './source.mjs';

mkdirSync(out, { recursive: true });
const files = {};
const settings = { preset: 'drawing', smartSubsample: true, alphaQuality: 100 };
const status = 'proposal';

async function encode(mapId, sprite) {
  const src = sources[mapId];
  const key = src.client + sprite.file;
  if (files[key]) return;
  const path = src.directory + sprite.file;
  const png = readFileSync(root + path);
  const landmark = ['guild-hall', 'gate'].includes(sprite.id);
  const quality = sprite.id === 'minimap' ? (mapId === 'town-01' ? 72 : 85) : landmark ? 94 : 90;
  const effort = sprite.id === 'minimap' || sprite === town.shadow ? 6 : 5;
  const lossless = sprite === town.shadow;
  const webp = await sharp(png)
    .webp({ ...settings, effort, quality: lossless ? 100 : quality, lossless })
    .toBuffer();
  const keep = webp.length >= png.length;
  const bytes = keep ? png : webp;
  const file = mapId + '-' + (keep ? sprite.file : sprite.file.replace(/\.png$/, '.webp'));
  assert(!Object.values(files).some((f) => f.file === file), file);
  files[key] = {
    mapId, file, status, sourcePath: path, sourceBytes: png.length, bytes: bytes.length,
    sha256: sha256(bytes), sourceSha256: sha256(png),
    encoding: keep ? 'original PNG' : lossless ? 'lossless WebP' : 'WebP',
    quality: keep || lossless ? null : quality, effort: keep ? null : effort,
    ...(keep && { reason: 'Source PNG smaller or equal' }),
  };
  writeFileSync(out + file, bytes);
}
for (const [mapId, s] of items) await encode(mapId, s);

function entry(mapId, s) {
  const { client, rights } = sources[mapId];
  const previous = client + s.file;
  const { file, bytes, sourceBytes } = files[previous];
  return { ...s, status, file, mapId, previous, sourceBytes, bytes, rights };
}
const sum = (key) => Object.values(files).reduce((a, f) => a + f[key], 0);
const manifest = {
  id: 'town-lite-v74',
  status,
  source: 'Image replacements only. Original IDs, geometry, placements, collision data and world units stay unchanged. Keep map namespaces separate.',
  sources,
  encoder: { sharp: sharp.versions.sharp, webp: sharp.versions.webp, ...settings },
  totals: { uniqueFiles: Object.keys(files).length, sourceBytes: sum('sourceBytes'), bytes: sum('bytes') },
  files,
  sprites: Object.fromEntries(Object.entries(town.sprites).map(([id, s]) => [id, entry('town-01', s)])),
  shadow: entry('town-01', town.shadow),
  maps: Object.fromEntries(Object.entries(maps).map(([id, s]) => [id, entry(id, s)])),
};
writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(manifest.totals);
