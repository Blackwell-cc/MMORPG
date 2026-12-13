import { out, old } from './source.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { frameAt, npcPhase, paintNpc } from '../../art/final/npc-motion-v71/paint-npc.mjs';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
GlobalFonts.registerFromPath('../field-hud/prompt/Prompt-SemiBold.ttf', 'Prompt');
const { cast, status } = JSON.parse(readFileSync(out + 'manifest.json'));
assert.equal(status, 'approved');
const v69 = JSON.parse(readFileSync('../../art/final/village-v69/manifest.json'));
const v70 = JSON.parse(readFileSync(old + 'manifest.json'));
const samples = [],
  actors = [],
  hashes = new Set();
for (const a of v69.actors) {
  assert(cast[a.sprite]);
  hashes.add(npcPhase(a.x, a.y));
}
assert.equal(hashes.size, v69.actors.length);
for (const s of Object.values(cast)) {
  assert.equal(s.status, status);
  const [w, h] = s.cell,
    [ow, oh] = v70.cast[s.id].cell,
    [ax, ay] = s.anchor;
  const { data, info } = await sharp(out + s.file)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const first = await sharp(old + s.id + '.png')
    .ensureAlpha()
    .raw()
    .toBuffer();
  const offset = (w - ow) / 2;
  assert(s.frames === 24 && s.frameMs.length === 24);
  assert.equal(
    s.frameMs.reduce((a, b) => a + b, 0),
    Math.round(s.durationS * 1000),
  );
  assert.equal(info.width, w * s.columns);
  assert.equal(info.height, (h * s.frames) / s.columns);
  assert(info.width <= 2048 && info.height <= 2048 && info.channels === 4);
  assert.equal(ay, h);
  assert.equal(ax, w / 2);
  assert(Math.abs((s.worldHeight * oh) / h - 125) < 1e-5);
  let starts = 0;
  for (let n = 0; n < s.frames; n++) {
    assert.equal(frameAt((starts + 1) / 1000, s), n);
    starts += s.frameMs[n];
    const col = (n % s.columns) * w,
      row = Math.floor(n / s.columns) * h;
    for (let y = 0; y < h; y++) {
      const k = (col + info.width * (row + y)) * 4;
      assert(data[k + 3] < 40 && data[k + w * 4 - 1] < 40, s.id + ' touches side ' + n + ' ' + y);
      if (!y) for (let x = 0; x < w; x++) assert(data[k + x * 4 + 3] < 32, s.id + ' touches top ' + n);
      const sy = y - h + oh;
      if (sy >= 0 && (!n || sy >= 394))
        assert(
          data
            .subarray(k + offset * 4, k + (ow + offset) * 4)
            .equals(first.subarray(sy * ow * 4, (sy + 1) * ow * 4)),
          s.id + ' feet',
        );
    }
  }
  assert.equal(frameAt(s.durationS, s), 0);
  const image = await loadImage(out + s.file);
  const c = createCanvas(192, 192).getContext('2d');
  assert.equal(paintNpc(c, s.durationS * 0.45, { sprite: s, image, x: 96, y: 164, flip: true }, true), 0);
  actors.push({ sprite: s, image });
  samples.push({
    id: s.id,
    frames: s.frames,
    cell: s.cell,
    durationS: s.durationS,
    firstPoseExact: true,
    feetLocked: true,
  });
}
writeFileSync(
  'evidence/checks.json',
  JSON.stringify({ placements: hashes.size, distinctStarts: hashes.size, samples }, null, 2) + '\n',
);
console.log('Passed', samples.length, 'loops,', hashes.size, 'phases');
if (process.argv.includes('--gif')) {
  const W = 900,
    H = 470,
    N = 48,
    c = createCanvas(W, H).getContext('2d');
  const bytes = Buffer.alloc(N * W * H * 4);
  for (let k = 0; k < N; k++) {
    c.fillStyle = '#14332f';
    c.fillRect(0, 0, W, H);
    for (const [i, { sprite: s, image }] of actors.entries()) {
      const x = (i % 4) * 222 + 117,
        y = (i >> 2) * 231 + 192;
      c.fillStyle = '#e6ce9f';
      c.beginPath();
      c.roundRect(x - 106, y - 184, 212, 188, [14, 4]);
      c.fill();
      c.fillStyle = '#b29971';
      c.beginPath();
      c.ellipse(x, y - 7, 61, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff1cd';
      c.textAlign = 'center';
      c.font = '17px Prompt';
      c.fillText(s.label, x, y + 28);
      paintNpc(c, (k / N) * s.durationS, { image, sprite: s, phase: i * 0.357, x, y: y - 7, scale: 1.29 });
    }
    bytes.set(c.getImageData(0, 0, W, H).data, k * W * H * 4);
  }
  await sharp(bytes, { raw: { width: W, height: H * N, pageHeight: H, channels: 4 } })
    .gif({ delay: 90, loop: 0, dither: 0, effort: 3 })
    .toFile('evidence/idle.gif');
  const meta = await sharp('evidence/idle.gif').metadata();
  assert.equal(meta.pages, N);
  console.log('GIF', meta.pages);
}
