import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { assets, commit, out, rights, root, sha, sharp } from './source.mjs';

const files = {};
for (const asset of assets) {
  const png = readFileSync(root + asset.source);
  assert.equal(sha(png), asset.sourceSha256, asset.source);
  const { width, height, hasAlpha } = await sharp(png).metadata();
  const webp = await sharp(png).webp(asset.encoder).toBuffer();
  assert(webp.length < png.length, asset.id);
  mkdirSync(dirname(out + asset.file), { recursive: true });
  writeFileSync(out + asset.file, webp);
  files[asset.previous] = {
    ...asset, size: [width, height], hasAlpha, sourceBytes: png.length,
    bytes: webp.length, sha256: sha(webp),
  };
  console.log(asset.id, png.length, webp.length, ((1 - webp.length / png.length) * 100).toFixed(2) + '%');
}
const sum = (key) => Object.values(files).reduce((n, f) => n + f[key], 0);
const manifest = {
  id: 'field-lite-v77', status: 'proposal', rights,
  sourceCommit: commit, sourceBranch: 'codex/minimap-classic-v62',
  mapping: 'Previous paths relative to public/art. New files relative to this manifest. Keep current keys and render logic.',
  coordinates: 'Source pixels from upper left. Atlas rect is [x, y, width, height]. Each anchor is local to its cell.',
  timing: 'A null frameMs indicates external timing or a static icon atlas. No movement or combat timings are replaced.',
  versions: { sharp: sharp.versions.sharp, webp: sharp.versions.webp },
  totals: { sourceBytes: sum('sourceBytes'), bytes: sum('bytes') }, files,
};
writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(manifest.totals);
