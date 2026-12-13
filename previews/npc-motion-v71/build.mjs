import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { cast, out, old } from './source.mjs';
import { rig } from './rig.mjs';
import { top, pad, poses, columns, frames } from './poses.mjs';
import assert from 'node:assert/strict';
mkdirSync('dist', { recursive: true });
const source =
  'Original project work · Blackwell-cc/MMORPG. v70 poses 76b4239, OpenAI ImageGen eyelid artwork, authored joint animation and lighting. See coord/visual-handoff-v71.md.';
const manifest = { status: 'approved', source, base: 'village-npc-v70', cast: {} };
for (const [i, s] of cast.entries()) {
  const { W, H, frame, frameMs, blinkAt } = await poses(i);
  const width = columns * W,
    height = (frames / columns) * H;
  const raw = Buffer.alloc(width * height * 4);
  const [w, h] = s.cell;
  const first = frame(0);
  const original = await sharp(old + s.file)
    .ensureAlpha()
    .raw()
    .toBuffer();
  function extract(buf, y) {
    const a = 4 * ((y + top) * W + pad);
    return buf.subarray(a, a + w * 4);
  }
  for (let y = 0; y < h; y++)
    assert.deepEqual(extract(first, y), original.subarray(y * w * 4, (y + 1) * w * 4));
  for (let k = 0; k < frames; k++) {
    const pixels = frame(k);
    const X = (k % columns) * W,
      Y = Math.floor(k / columns) * H;
    for (let y = 0; y < H; y++) {
      const a = y * W * 4;
      pixels.copy(raw, 4 * ((Y + y) * width + X), a, a + 4 * W);
      if (y >= top + 394) assert.deepEqual(extract(first, y - top), extract(pixels, y - top));
    }
  }
  const file = s.id + '-idle.png',
    worldHeight = (H * s.worldHeight) / h;
  const durationS = frameMs.reduce((a, b) => a + b) / 1000;
  manifest.cast[s.id] = {
    ...s,
    status: manifest.status,
    file,
    layout: 'row-major',
    columns,
    cell: [W, H],
    anchor: [pad + s.anchor[0], top + s.anchor[1]],
    frames,
    frameMs,
    durationS,
    loop: true,
    worldWidth: (W * s.worldHeight) / h,
    worldHeight,
    visibleHeight: 125,
    keys: { rest: 0, inhale: 5, gesture: 10, eyeChange: blinkAt, recovery: 17 },
    action: rig[i].label,
    source,
  };
  assert(width <= 2048 && height <= 2048);
  const img = sharp(raw, { raw: { width, height, channels: 4 } });
  const result = await img
    .clone()
    .png({ compressionLevel: 7, adaptiveFiltering: true })
    .toFile(out + file);
  const packed = await img
    .clone()
    .webp({ quality: 85, alphaQuality: 90, effort: 3 })
    .toFile('dist/' + s.id + '.webp');
  console.log(s.id, width, height, durationS, Math.round(result.size / 1024), Math.round(packed.size / 1024));
}
writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
