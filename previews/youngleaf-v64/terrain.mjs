import sharp from 'sharp';
import { createCanvas } from '@napi-rs/canvas';
import { W, H, CW, CH, random, paths, landmarks } from './world.mjs';
const dir = '../../art/final/meadow-v64/ground/';
const r = random(163);
const floor = await sharp('../field-v63/sources/floor.png').removeAlpha().raw().toBuffer();
const lut = Float32Array.from({ length: 65536 }, () => r() - 0.5);
function noise(x, y, n) {
  const a = x / n,
    b = y / n,
    i = Math.floor(a),
    j = Math.floor(b),
    u = a - i,
    v = b - j,
    k = (i + 187 * j) & 65535;
  return (
    (1 - v) * ((1 - u) * lut[k] + u * lut[(k + 1) & 65535]) +
    v * ((1 - u) * lut[(k + 187) & 65535] + u * lut[(k + 188) & 65535])
  );
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const reflect = (a, b) => {
  let t = Math.abs(a) % (2 * b);
  return t > b ? 2 * b - t : t;
};
const dist = new Uint8Array(W * H).fill(255);
function dab(x, y, w) {
  const R = w + 39;
  for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(H - 1, y + R); j++) {
    const dy = (y - j) ** 2;
    for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(W - 1, x + R); i++) {
      const k = j * W + i,
        d = (x - i) ** 2 + dy;
      const lim = dist[k] + w - 100;
      if (lim > 0 && d < lim * lim) dist[k] = Math.max(0, 100 + Math.sqrt(d) - w);
    }
  }
}
for (const [p, path] of paths.entries()) for (const [x, y] of path) dab(x, y, p < 3 ? 65 : 54);
for (const { id, x, y } of landmarks)
  if (['shrine', 'well', 'camp', 'city', 'cave', 'ruins'].includes(id)) dab(x, y - 65, 115);
// The stone steps and gate visually meet the road. These overlaps under the props are decorative.
for (const [x, from, to, w] of [
  [6620, 420, 730, 75],
  [960, 594, 832, 65],
  [2450, 1358, 1590, 58],
  [895, 3270, 3400, 57],
]) {
  for (let y = from; y <= to; y += 6) dab(x, y, w);
}
const details = [];
for (const path of paths)
  for (let j = 0; j < path.length * 3; j++) {
    const i = 1 + Math.floor(r() * (path.length - 2)),
      [x, y] = path[i],
      ang = Math.atan2(path[i + 1][1] - y, path[i + 1][0] - x);
    const d = (r() > 0.5 ? 1 : -1) * (j % 3 === 0 ? r() * 51 : 47 + r() * 30);
    const X = x - Math.sin(ang) * d,
      Y = y + Math.cos(ang) * d;
    if (j % 3 === 0) {
      const size = 1.5 + 8 * r() ** 3;
      details.push([X, Y, size, size * 0.5, r() * 0.5 - 0.25, j % 2 ? '#49536177' : '#494a4459']);
      details.push([X, Y - 1.3, size * 0.92, size * 0.39, 0, j % 2 ? '#a99e917d' : '#c4b6a080']);
    } else
      for (let z = 0; z < 4; z++)
        details.push([
          X + r() * 13 - 7,
          Y + r() * 11 - 6,
          1 + r() * 4,
          1 + r() * 1.4,
          r() * 2 - 1,
          ['#335a4b73', '#83966978', '#436f5b66', '#a9a07953'][j % 4],
        ]);
  }
for (let ty = 0; ty < H; ty += CH)
  for (let tx = 0; tx < W; tx += CW) {
    const c = createCanvas(CW * 2, CH * 2),
      ctx = c.getContext('2d');
    const field = ctx.createImageData(CW * 2, CH * 2),
      a = field.data;
    // Sample in global coordinates, not relative to a tile. Adjacent tiles share the same noise functions.
    for (let j = 0; j < CH * 2; j++) {
      const Y = ty + j / 2,
        bend = 35 * Math.sin(Y / 150) + 61 * Math.cos(Y / 411);
      for (let i = 0; i < CW * 2; i++) {
        const X = tx + i / 2,
          k = (j * CW * 2 + i) * 4;
        const u = reflect(X * 0.71 + Y * 0.112 + bend + noise(X, Y, 288) * 70, 1535);
        const v = reflect(Y * 0.77 - X * 0.135 + noise(X + 170, Y, 245) * 85 + 780, 1023);
        const xx = Math.min(1534, u | 0),
          yy = Math.min(1022, v | 0),
          idx = 3 * (xx + yy * 1536),
          f = u - xx,
          g = v - yy;
        const zone = noise(X, Y, 440),
          grain = noise(X, Y, 5),
          fine = r() - 0.5;
        const west = clamp((2700 - X) / 1700) * clamp((1650 - Y) / 1050);
        const sun = clamp((Y - 2250) / 1610 + Math.max(0, X - 5100) / 3500 + zone * 0.3);
        const glow = clamp(1 - ((X - 2460) / 1050) ** 2 - ((Y - 1450) / 800) ** 2);
        const warm = sun + glow * 0.84;
        const light = 18 * zone + grain * 4 + fine * 4 + 6 + 8 * warm;
        const d = dist[(Y | 0) * W + (X | 0)];
        let alpha = 0,
          tone = 0;
        if (d < 140) {
          const b = noise(X, Y, 35),
            m = noise(X, Y, 11);
          alpha = clamp((116 - d - 32 * b - 27 * m - 14 * grain - 7 * fine) / 31) * (0.74 + 0.13 * m + 0.1 * b);
          tone = 30 * b + 16 * m + 15 * grain + 8 * fine + 14 + 6 * Math.sin(d / 10);
        }
        for (let ch = 0; ch < 3; ch++) {
          const q = idx + ch;
          const tex =
            ((1 - f) * floor[q] + f * floor[q + 3]) * (1 - g) +
            ((1 - f) * floor[q + 4608] + f * floor[q + 4611]) * g;
          const base =
            tex + light + (ch === 0 ? 23 * warm + 5 : ch === 1 ? 6 * warm - 10 * west : -19 * warm + 3 * west);
          a[k + ch] =
            base * (1 - alpha) +
            alpha * (tone + (ch === 0 ? 127 + 12 * warm : ch === 1 ? 119 : 119 - 14 * warm));
        }
        a[k + 3] = 255;
      }
    }
    ctx.putImageData(field, 0, 0);
    ctx.scale(2, 2);
    ctx.translate(-tx, -ty);
    for (const [x, y, w, h, rot, color] of details)
      if (x >= tx - 14 && x < tx + CW + 14 && y >= ty - 14 && y < ty + CH + 14) {
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, rot, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    await sharp(ctx.getImageData(0, 0, CW * 2, CH * 2).data, {
      raw: { width: CW * 2, height: CH * 2, channels: 4 },
    })
      .removeAlpha()
      .webp({ quality: 88, effort: 3 })
      .toFile(dir + tx / CW + '-' + ty / CH + '.webp');
    if (tx === W - CW) console.log('Built terrain row', ty / CH + 1);
  }
