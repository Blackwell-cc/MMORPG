// Both loops advance exactly one stride of 263.22 world pixels. No interpolation between drawings.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const sharp = require('sharp');
const dir = fileURLToPath(new URL('.', import.meta.url)),
  art = dir + '../../art/final/';
mkdirSync(dir + 'evidence', { recursive: true });
mkdirSync(dir + 'dist', { recursive: true });
const manifest = JSON.parse(readFileSync(art + 'warrior-stride-v74/manifest.json'));
const [old, now, shade, bg] = await Promise.all(
  [
    'warrior-v8/run.png',
    'warrior-stride-v74/run.png',
    'warrior-v8/shadow.png',
    'village-v69/ground/4-1.webp',
  ].map((f) => loadImage(art + f)),
);
GlobalFonts.registerFromPath(dir + '../field-hud/prompt/Prompt-SemiBold.ttf', 'Prompt');
const W = 660,
  H = 320,
  N = 32;
const canvas = createCanvas(W, H),
  c = canvas.getContext('2d');
const bytes = Buffer.alloc(W * H * 4 * N);
const flat = createCanvas(W, H),
  s = flat.getContext('2d');
s.imageSmoothingQuality = 'high';
s.drawImage(bg, 0, 64, 950, 461, 0, 0, W, H);
const g = s.createLinearGradient(0, 0, 0, H);
g.addColorStop(0, '#0f231e99');
g.addColorStop(0.4, '#10211b00');
g.addColorStop(0.8, '#30241b00');
g.addColorStop(1, '#301a0f55');
s.fillStyle = g;
s.fillRect(0, 0, W, H);
s.fillStyle = '#17352f';
s.fillRect(0, 0, W, 52);
s.fillStyle = '#d9b06c';
s.fillRect(0, 51, W, 2);
s.fillStyle = '#f2db995f';
s.fillRect(W / 2, 10, 1, H - 20);
s.textAlign = 'center';
s.textBaseline = 'middle';
s.font = '19px Prompt';
for (const j of [0, 1]) {
  const x = W * (0.25 + 0.5 * j);
  s.fillStyle = j ? '#ffde91' : '#f4edd8';
  s.fillText(j ? 'ปรับใหม่   ·   32 เฟรม' : 'ก่อนปรับ   ·   8 เฟรม', x, 27);
  s.drawImage(shade, x - 119, 252, 238, 60);
}
c.imageSmoothingQuality = 'high';
for (let k = 0; k < N; k++) {
  c.drawImage(flat, 0, 0);
  for (const j of [0, 1]) {
    const i = j ? k : Math.floor(k / 4);
    const x = W * (0.25 + 0.5 * j);
    c.drawImage(j ? now : old, (i % 4) * 424, (i >> 2) * 512, 424, 512, x - 106, 52, 212, 256);
  }
  bytes.set(c.getImageData(0, 0, W, H).data, k * W * H * 4);
  if (k === 7) writeFileSync(dir + 'dist/compare.png', canvas.toBuffer('image/png'));
}
const tick = (i) => Math.round((i * manifest.durationS * 100) / N);
const delay = Array.from({ length: N }, (_, i) => 10 * (tick(i + 1) - tick(i)));
const file = dir + 'evidence/stride.gif';
await sharp(bytes, { raw: { width: W, height: H * N, pageHeight: H, channels: 4 } })
  .gif({ delay, loop: 0, dither: 0, effort: 5 })
  .toFile(file);
const info = await sharp(file, { animated: true }).metadata();
assert.equal(info.pages, N);
assert.deepEqual(info.delay, delay);
console.log(
  'GIF',
  info.pages,
  info.delay.reduce((a, b) => a + b, 0),
  'ms',
);
