// node previews/npc-lite-v81/idle.mjs [--check]
// Work from the V71 master PNGs. The dialogue portraits are exported separately from the full originals.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { frameAt } from '../../art/final/npc-motion-v71/paint-npc.mjs';

const sharp = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url))('sharp');
const input = new URL('../../art/final/npc-motion-v71/', import.meta.url);
const output = new URL('../../art/final/npc-lite-v81/idle/', import.meta.url);
const check = process.argv.includes('--check');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const source = JSON.parse(readFileSync(new URL('manifest.json', input)));
const rights =
  'Original Blackwell-cc/MMORPG artwork. Retain V71 source terms and attribution from coord/visual-handoff-v71.md.';
const manifest = {
  status: 'proposal',
  source: source.source,
  base: 'npc-motion-v71',
  rights,
  sourceCommit: '1c06a2c7d563b9b04a2bcf42c50e1e34683394f6',
  encoder: {
    sharp: sharp.versions.sharp,
    webp: sharp.versions.webp,
    kernel: 'lanczos3',
    preset: 'drawing',
    alphaQuality: 100,
    smartSubsample: true,
    effort: 5,
  },
  cast: {},
};
// Quality selected per master to preserve fine facial lines within 400 kB per sheet.
const quality = {
  'guild-clerk': 81,
  smith: 83,
  'potion-seller': 79,
  'gate-guard': 84,
  healer: 78,
  merchant: 81,
  traveler: 79,
  hunter: 80,
};

// Resample each cell independently. The filter must never see the next row of heads below a pair of boots.
async function downsample(png, s, w, h) {
  const [W, H] = s.cell,
    cols = s.columns,
    rows = s.frames / cols;
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [W * cols, H * rows, 4]);
  const raw = { width: cols * w, height: rows * h, channels: 4 };
  const pixels = Buffer.alloc(raw.width * raw.height * 4);
  const tile = Buffer.alloc(W * H * 4);
  for (let i = 0; i < s.frames; i++) {
    const col = i % cols,
      row = Math.floor(i / cols);
    for (let y = 0; y < H; y++) {
      const offset = ((row * H + y) * cols + col) * W * 4;
      data.copy(tile, y * W * 4, offset, offset + W * 4);
    }
    const cell = await sharp(tile, { raw: { width: W, height: H, channels: 4 } })
      .resize(w, h, { fit: 'fill', kernel: manifest.encoder.kernel })
      .raw()
      .toBuffer();
    for (let y = 0; y < h; y++) {
      const offset = ((row * h + y) * cols + col) * w * 4;
      cell.copy(pixels, offset, y * w * 4, (y + 1) * w * 4);
    }
  }
  return { pixels, raw };
}

// Compare against the independent 2x references, including the exact alpha plane and every blink frame.
async function verify(s, webp, pixels, raw) {
  assert(webp.length <= 400000, s.id + ' byte budget');
  const { data, info } = await sharp(webp).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [raw.width, raw.height, 4]);
  const [w, h] = s.cell;
  assert.deepEqual(s.anchor, [w / 2, h]);
  assert.equal(s.frameMs.length, s.frames);
  const scores = [];
  let elapsed = 0;
  for (let i = 0; i < s.frames; i++) {
    assert.equal(frameAt((elapsed + 1) / 1000, s), i);
    elapsed += s.frameMs[i];
    let coverage = 0,
      error = 0;
    const start = Math.floor(i / s.columns) * h * raw.width + (i % s.columns) * w;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = 4 * (start + y * raw.width + x);
        const alpha = data[p + 3];
        if (alpha !== pixels[p + 3]) assert.fail(s.id + ' alpha changed in cell ' + i);
        if ((!y || !x || x === w - 1) && alpha >= 32) assert.fail(s.id + ' edge bleed in cell ' + i);
        if (y >= h * 0.45 || !alpha) continue;
        const weight = (alpha / 255) ** 2;
        const dy =
          0.2126 * (pixels[p] - data[p]) +
          0.7152 * (pixels[p + 1] - data[p + 1]) +
          0.0722 * (pixels[p + 2] - data[p + 2]);
        coverage += weight;
        error += weight * dy ** 2;
      }
    }
    scores.push(10 * Math.log10((255 ** 2 * coverage) / error));
  }
  assert.equal(elapsed, Math.round(s.durationS * 1000));
  assert.equal(frameAt(s.durationS, s), 0);
  assert(Math.min(...scores) >= 33, s.id + ' head detail');
  console.log(
    s.id,
    s.cell.join('x'),
    s.sourceBytes,
    '->',
    s.bytes,
    'head min dB',
    Math.min(...scores).toFixed(2),
    'eye frame dB',
    scores[s.keys.eyeChange].toFixed(2),
  );
}

assert.equal(source.status, 'approved');
assert.equal(Object.keys(source.cast).length, 8);
if (!check) mkdirSync(output, { recursive: true });
for (const s of Object.values(source.cast)) {
  assert.equal(s.frames, 24);
  assert.equal(s.columns, 6);
  const png = readFileSync(new URL(s.file, input));
  const cell = [Math.round(s.worldWidth * 2), Math.round(s.worldHeight * 2)];
  const anchor = s.anchor.map((v, i) => (v / s.cell[i]) * cell[i]);
  const { pixels, raw } = await downsample(png, s, ...cell);
  const file = s.id + '-idle.webp',
    path = new URL(file, output);
  const { preset, alphaQuality, smartSubsample, effort } = manifest.encoder;
  const webp = check
    ? readFileSync(path)
    : await sharp(pixels, { raw })
        .webp({ preset, alphaQuality, smartSubsample, effort, quality: quality[s.id] })
        .toBuffer();
  const asset = {
    ...s,
    file,
    cell,
    anchor,
    status: manifest.status,
    rights,
    quality: quality[s.id],
    sourcePath: 'art/final/npc-motion-v71/' + s.file,
    sourceBytes: png.length,
    sourceSha256: sha(png),
    bytes: webp.length,
    sha256: sha(webp),
  };
  await verify(asset, webp, pixels, raw);
  manifest.cast[s.id] = asset;
  if (!check) writeFileSync(path, webp);
}
const sum = (key) => Object.values(manifest.cast).reduce((n, s) => n + s[key], 0);
manifest.totals = { sourceBytes: sum('sourceBytes'), bytes: sum('bytes') };
const path = new URL('manifest.json', output);
if (check) assert.deepEqual(JSON.parse(readFileSync(path)), manifest);
else writeFileSync(path, JSON.stringify(manifest, null, 2) + '\n');
console.log('PASS 8 sheets, 192 frames', manifest.totals);
