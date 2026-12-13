// Build from the approved full-resolution sheets. The small idle exports are never an input.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const sharp = require('sharp');
const art = new URL('../../art/final/', import.meta.url);
const idleDir = new URL('npc-motion-v71/', art);
const rendererDir = new URL('npc-portraits-v72/', art);
const output = new URL('npc-lite-v81/portraits/', art);
const readManifest = (dir) => JSON.parse(readFileSync(new URL('manifest.json', dir)));
const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');
const idle = readManifest(idleDir);
const spec = readManifest(rendererDir);
const renderer = readFileSync(new URL(spec.renderer, rendererDir));
const ids = Object.keys(idle.cast);
assert.equal(ids.length, 8);
assert.equal(idle.status, 'approved');
assert.equal(spec.status, 'approved');
assert.deepEqual(spec.cell, [254, 292]);
assert.deepEqual(spec.anchor, [127, 292]);
assert.equal(spec.inputs.idle.frame, 0);
assert.deepEqual(spec.inputs.idle.inset, [10, 20, 10, 0]);

const status = 'proposal';
const rights =
  'Original project artwork for Blackwell-cc/MMORPG. See coord/visual-handoff-v71.md and coord/visual-handoff-v72.md.';
const source = 'Full V71 idle sheets, frame 0, drawn unflipped with the approved V72 paintPortrait.';
const manifest = {
  id: 'npc-lite-v81-portraits',
  status,
  source,
  rights,
  sourceCommit: '1c06a2c7d563b9b04a2bcf42c50e1e34683394f6',
  renderer: 'art/final/npc-portraits-v72/' + spec.renderer,
  rendererSha256: sha256(renderer),
  sourceFrame: 0,
  sourceInsets: spec.inputs.idle.inset,
  selection: spec.selection,
  units: spec.units,
  encoding: { format: 'webp', alphaQuality: 100, smartSubsample: true, effort: 5 },
  cast: {},
};

// Use the same Canvas 2D implementation and V72 module as the conversation preview.
// All images are embedded from disk. No server, additional page files or remote fetches.
async function render(page, id, sheet) {
  const data = await page.evaluate(
    async ({ id, sheet, cell }) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + sheet;
      await image.decode();
      const [width, height] = cell;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ok = window.paintPortrait(canvas.getContext('2d'), {
        image,
        id,
        source: 'idle',
        flip: false,
        width,
        height,
      });
      if (!ok) throw new Error('V72 rejected sheet for ' + id);
      return canvas.toDataURL('image/png').split(',')[1];
    },
    { id, sheet: sheet.toString('base64'), cell: spec.cell },
  );
  return Buffer.from(data, 'base64');
}

async function encode(id, png) {
  const { format, ...options } = manifest.encoding;
  // Preserve full alpha. Allow a slightly lower colour quality for densely detailed sprites.
  let quality = 98;
  let bytes;
  do {
    bytes = await sharp(png)
      .webp({ ...options, quality })
      .toBuffer();
    if (bytes.length <= 50000) break;
    quality--;
  } while (quality >= 90);
  assert(bytes.length >= 30000 && bytes.length <= 50000, id + ' exceeds the size target');
  const meta = await sharp(bytes).metadata();
  assert.equal(meta.format, format);
  assert(meta.hasAlpha);
  assert.deepEqual([meta.width, meta.height], spec.cell);
  const a = await sharp(png).raw().toBuffer();
  const b = await sharp(bytes).raw().toBuffer();
  assert.equal(a.length, spec.cell[0] * spec.cell[1] * 4);
  assert.equal(b.length, a.length);
  let visible = 0,
    bottom = 0,
    rgbError = 0;
  for (let i = 0; i < a.length; i += 4) {
    const alpha = a[i + 3];
    assert.equal(b[i + 3], alpha, id + ' alpha changed');
    if (alpha === 0) continue;
    visible++;
    if (i >= a.length - 4 * spec.cell[0]) bottom++;
    for (let c = 0; c < 3; c++) rgbError += (Math.abs(a[i + c] - b[i + c]) * alpha) / 255;
  }
  assert(visible && visible < spec.cell[0] * spec.cell[1]);
  assert(bottom > 0, id + ' portrait must be anchored to the bottom');
  const mae = rgbError / (spec.cell[0] * spec.cell[1] * 3);
  assert(mae < 3, id + ' colour difference exceeds the review threshold');
  return { bytes, quality, mae };
}

const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 254, height: 292 }, deviceScaleFactor: 1 });
  await page.evaluate(async (src) => {
    const module = await import('data:text/javascript;base64,' + src);
    window.paintPortrait = module.paintPortrait;
  }, renderer.toString('base64'));
  for (const id of ids) {
    const actor = idle.cast[id];
    assert.equal(actor.status, 'approved');
    assert.equal(actor.keys.rest, 0);
    assert.equal(actor.faces, id === 'potion-seller' ? 'left' : 'right');
    const sheet = readFileSync(new URL(actor.file, idleDir));
    const png = await render(page, id, sheet);
    const { bytes, quality, mae } = await encode(id, png);
    const file = id + '.webp';
    manifest.cast[id] = {
      id,
      label: actor.label,
      file,
      cell: spec.cell,
      anchor: spec.anchor,
      worldWidth: spec.worldWidth,
      worldHeight: spec.worldHeight,
      layout: 'row',
      frames: spec.frames,
      columns: 1,
      frameMs: spec.frameMs,
      durationS: spec.durationS,
      keys: spec.keys,
      faces: actor.faces,
      status,
      source: source + ' art/final/npc-motion-v71/' + actor.file,
      sourceSha256: sha256(sheet),
      rights,
      quality,
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
    results.push({ id, bytes });
    console.log(id, bytes.length, 'bytes, Q' + quality, 'alpha exact, premultiplied RGB MAE', mae.toFixed(3));
  }
} finally {
  await browser.close();
}

mkdirSync(output, { recursive: true });
for (const { id, bytes } of results) {
  const entry = manifest.cast[id];
  const file = new URL(entry.file, output);
  writeFileSync(file, bytes);
  assert.equal(sha256(readFileSync(file)), entry.sha256);
}
manifest.totalBytes = results.reduce((total, r) => total + r.bytes.length, 0);
writeFileSync(new URL('manifest.json', output), JSON.stringify(manifest, null, 2) + '\n');
console.log('PASS', results.length, 'portraits, SHA-256 checked, total', manifest.totalBytes, 'bytes');
