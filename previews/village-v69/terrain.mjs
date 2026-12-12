// All samples use continuous world coordinates. Roads meet even at chunk boundaries.
import sharp from 'sharp';
import { createCanvas } from '@napi-rs/canvas';
import { W, H, CW, CH, areas, roads, random } from './world.mjs';
const out = '../../art/final/village-v69/ground/';
const rand = random(6901);
const lut = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
function noise(x, y, scale) {
  x /= scale;
  y /= scale;
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = i + j * 223;
  return (
    (1 - v) * ((1 - u) * lut[a & 65535] + u * lut[(a + 1) & 65535]) +
    v * ((1 - u) * lut[(a + 223) & 65535] + u * lut[(a + 224) & 65535])
  );
}
const bound = (x) => Math.max(0, Math.min(1, x));
function mask(stone) {
  const c = createCanvas(W / 2, H / 2).getContext('2d');
  c.scale(0.5, 0.5);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let k = 8; k >= -4; k--) {
    let v = Math.min(255, Math.round((255 * (9 - k)) / 13));
    c.strokeStyle = c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
    for (const { width, material, line } of roads) {
      if (stone && material !== 'stone') continue;
      c.lineWidth = width * (stone ? 0.7 : 1) + k * (stone ? 7 : 10);
      c.beginPath();
      c.moveTo(...line[0]);
      for (let i = 2; i < line.length; i += 3) c.lineTo(...line[i]);
      c.lineTo(...line.at(-1));
      c.stroke();
    }
    if (!stone)
      for (const [x, y, w, h] of areas) {
        c.beginPath();
        c.ellipse(x, y, w + k * 10, h + k * 9, 0, 0, Math.PI * 2);
        c.fill();
      }
  }
  const data = c.getImageData(0, 0, W / 2, H / 2).data;
  return Uint8Array.from({ length: (W * H) / 4 }, (_, i) => data[i * 4]);
}
const full = mask(false),
  stone = mask(true);
const surfaces = await sharp('sources/surfaces.png').removeAlpha().raw().toBuffer();
// Sample two staggered mirrored fields near tile turns to suppress mirror lines.
function ref(q) {
  q = Math.abs(q | 0) % 1200;
  return q < 600 ? q : 1199 - q;
}
const offsets = [0, 627, 627 * 1254, 627 * 1254 + 627].map((i) => 3 * (i + 13 * 1255));
for (let ty = 0; ty < H / CH; ty++) {
  for (let tx = 0; tx < W / CW; tx++) {
    const buf = Buffer.alloc(CW * CH * 3);
    for (let j = 0; j < CH; j++)
      for (let i = 0; i < CW; i++) {
        const x = tx * CW + i,
          y = ty * CH + j;
        const n = noise(x, y, 158),
          v = noise(x, y, 41),
          z = noise(x, y, 12),
          m = noise(x, y, 5),
          b = noise(x, y, 367);
        const rx = Math.min(W - 1, Math.max(0, x + v * 33 + z * 18 + m * 9 + n * 46));
        const ry = Math.min(
          H - 1,
          Math.max(0, y + noise(x + 160, y + 4, 53) * 34 + z * 19 - m * 10 + noise(x, y + 80, 133) * 45),
        );
        const pos = (rx >> 1) + (ry >> 1) * (W / 2);
        const u = bound(full[pos] / 255 + (z * 0.65 + m * 0.4) * (full[pos] > 5 && full[pos] < 252 ? 1 : 0));
        const pavement = stone[pos] / 255;
        const plaza = Math.hypot((x - 3840) * 0.86, y - 2280);
        const ring = plaza < 344 && plaza > 270;
        const stoneWeight = ring
          ? 0.95
          : bound((pavement * 0.85 + 0.1 + v * 0.9 + z * 0.65 + n * 0.5) * (plaza < 251 ? 0.58 : 1));
        const shade = bound(1 - Math.min(x, W - x, y, H - y) / 490);
        const lush = bound(0.37 + n * 0.84 + v * 0.5 + shade + b * 0.88);
        const dapple = n * 14 + v * 8 + z * 7 + m * 4 - 29 * shade + Math.min(0, b * 50) + 1;
        const dirt = 3 * (ref(x * 0.91 + n * 25) + ref(y * 1.14 + v * 5) * 1254) + offsets[1];
        const cob = 3 * (ref(x * 1.21 + v * 6) + ref(y * 1.55 + n * 15) * 1254) + offsets[2];
        const lawn = 3 * (ref(x * 1.08 + n * 28 + v * 12) + ref(y * 1.24 + b * 30 + v * 10) * 1254);
        const field = 3 * (ref(x * 0.93 + v * 9 + 382) + ref(y * 1.14 + n * 22 + 297) * 1254);
        for (let p = 0; p < 3; p++) {
          const green =
            surfaces[lawn + offsets[0] + p] * (1 - lush) + surfaces[field + offsets[3] + p] * lush;
          const soil = surfaces[dirt + p] * (1 - stoneWeight) + surfaces[cob + p] * stoneWeight;
          const meadow = green * [0.8, 0.935, 0.94][p] + [1, 4, 19][p];
          let color = (1 - u) * meadow + u * (soil * 0.93 + [0, 3, 9][p]) + dapple;
          if (Math.min(Math.abs(plaza - 344), Math.abs(plaza - 270)) < 2) color *= 0.78;
          buf[3 * (j * CW + i) + p] = Math.max(0, Math.min(255, color));
        }
      }
    await sharp(buf, { raw: { width: CW, height: CH, channels: 3 } })
      .webp({ quality: 90, effort: 4 })
      .toFile(out + tx + '-' + ty + '.webp');
  }
  console.log('ground row', ty + 1);
}
