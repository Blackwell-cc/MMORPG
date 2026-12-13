// Articulated cycle for the approved V8 Warrior. Coordinates are in the original 424 x 512 cell.
// No optical flow or frame blending. Opposite legs are offset by half a cycle.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { createCanvas, loadImage, Path2D } = require('@napi-rs/canvas');
const sharp = require('sharp');
const path = fileURLToPath(new URL('.', import.meta.url)),
  out = path + '../../art/final/warrior-stride-v74/';
mkdirSync(out, { recursive: true });
mkdirSync(path + 'dist/', { recursive: true });
mkdirSync(path + 'evidence/', { recursive: true });
const art = path + '../../art/final/warrior-v8/';
const original = await loadImage(art + 'run.png');
const { run } = JSON.parse(readFileSync(art + 'manifest.json'));
const [W, H] = run.cell,
  [ax, ay] = run.anchor;
const C = (w = W, h = H) => createCanvas(w, h).getContext('2d');
const path2 = (d) => new Path2D(d);
function cut(d) {
  const c = C();
  c.clip(path2(d));
  c.drawImage(original, 0, 0, W, H, 0, 0, W, H);
  return c.canvas;
}
const upper = cut(
  'M0 0H424V350H253L249 322Q228 341 199 330L191 310L181 335Q146 330 121 308L129 297L121 284L114 300L107 307Q148 341 151 369Q124 360 84 319L62 325L0 312Z',
);
const calf = cut('M181 383Q209 381 238 372Q248 383 254 399L249 411L247 425L219 431L184 426L170 400Z');
const shoe = cut('M193 424Q202 429 214 426Q234 402 256 415L293 413L293 468H184L184 433Z');
// Each key describes knee, ankle and foot pitch. Four phases per original drawing.
// Supporting heel travels backwards at the character's actual movement rate.
assert.deepEqual([W, H, ax, ay, run.cycleDistance], [424, 512, 212, 460, 214]);
const dx = run.cycleDistance / 0.228 / 32;
const joints = [
  [223, 362, 241, 425, -9],
  [218, 363, 241 - dx, 425, 0],
  [207, 363, 241 - dx * 2, 425, 0],
  [188, 365, 241 - dx * 3, 425, 0],
  [168, 365, 241 - dx * 4, 415, 9],
  [151, 360, 103, 397, 25],
  [137, 351, 84, 372, 43],
  [132, 344, 76, 347, 62],
  [138, 345, 82, 333, 75],
  [154, 352, 98, 337, 79],
  [181, 357, 123, 353, 73],
  [211, 353, 157, 375, 58],
  [231, 339, 190, 384, 43],
  [243, 328, 218, 389, 22],
  [247, 328, 247, 395, -2],
  [238, 346, 257, 411, -17],
];
const n = 32;
export function pose(f, far) {
  const phase = (f / 2 + (far ? 8 : 0)) % 16;
  const i = Math.floor(phase),
    t = phase - i;
  const [kx, ky, x, y, angle] = joints[i].map((b, j) => {
    const a = joints[(i + 15) % 16][j],
      c = joints[(i + 1) % 16][j],
      d = joints[(i + 2) % 16][j];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  });
  const off = far ? 15 : -13;
  const planted = phase >= 1 && phase <= 3;
  return {
    hx: 188 + off,
    hy: 305,
    kx: kx + off,
    ky,
    ax: (phase <= 3 ? 241 - dx * phase : x) + off,
    ay: planted ? 425 : y,
    angle: planted ? 0 : angle,
  };
}
function paint(c, path, fill, stroke, width = 3) {
  const p = path2(path);
  c.fillStyle = fill;
  c.fill(p);
  if (stroke) {
    c.lineJoin = 'round';
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
function trouser(c, p) {
  c.save();
  c.translate(p.hx, p.hy);
  c.rotate(Math.atan2(p.hx - p.kx, p.ky - p.hy));
  const h = Math.hypot(p.kx - p.hx, p.ky - p.hy);
  c.scale(1, h / 63);
  const light = c.createLinearGradient(-32, 20, 32, 30);
  for (const [at, col] of [
    [0, '#815845'],
    [0.29, '#ac7f65'],
    [0.68, '#cda68b'],
    [1, '#e1b799'],
  ])
    light.addColorStop(at, col);
  const edge =
    'M-27 -8Q-34 5 -30 22Q-34 34 -29 44L-27 49Q-32 59 -26 63L-27 71Q-25 84 -5 85Q22 86 30 70Q34 59 29 52C34 41 30 26 31 15Q30 -4 18 -12Z';
  paint(c, edge, light, '#2e1812', 3.8);
  c.clip(path2(edge));
  paint(
    c,
    'M-35 9Q-5 20 31 11L31 23Q3 21 -17 35L-8 41L-22 44L-11 55L-23 53L-15 66L3 72L-30 80Z',
    '#53332a4d',
  );
  paint(c, 'M-10 34Q17 20 28 29L21 46L10 49L-3 44L4 39Z', '#f9d6ad4d');
  paint(c, 'M-16 66Q-2 56 24 50L9 61L19 60L6 70Z', '#f1caa96b');
  paint(c, 'M-26 44L-8 51L-19 50L-14 55Z', '#603a2a70');
  paint(c, 'M22 22L30 31L27 50Z', '#ffe9c25c');
  c.restore();
}
function leg(c, p) {
  trouser(c, p);
  const len = Math.hypot(p.ax - p.kx, p.ay - p.ky);
  c.save();
  c.translate(p.ax, p.ay);
  // The source cuff's own axis leans 7 pixels towards the toe.
  c.rotate(Math.atan2(p.kx - p.ax, p.ay - p.ky) + 0.112);
  c.scale(1, len / 63);
  paint(c, 'M-27 -35Q-27 -47 -20 -55Q2 -62 21 -55L26 -27L24 -5Q18 12 -15 8L-23 1Z', '#754535', '#271612');
  c.drawImage(calf, -219, -427);
  c.restore();
  c.save();
  c.translate(p.ax, p.ay);
  c.rotate((p.angle * Math.PI) / 180);
  paint(c, 'M-24 13Q-31 -12 -15 -17Q2 -23 19 -12L28 9L5 26Z', '#794936', '#2b1611');
  c.drawImage(shoe, -219, -427);
  c.restore();
}
const upperctx = C();
upperctx.drawImage(upper, 0, 0);
// Small occluded under-tunic patch, kept below both cutouts.
const frame = (k) => {
  const c = C(),
    far = C();
  paint(c, 'M140 305L242 302L233 337Q202 350 158 337Z', '#513329', '#2b1712');
  leg(far, pose(k, true));
  far.globalCompositeOperation = 'source-atop';
  far.fillStyle = 'rgba(45,20,15,.32)';
  far.fillRect(0, 0, W, H);
  c.drawImage(far.canvas, 0, 0);
  leg(c, pose(k, false));
  c.drawImage(upperctx.canvas, 0, 0);
  return c.canvas;
};
const sheet = C(W * 4, H * 8);
const check = C(8 * 191, 4 * 139),
  full = C(8 * 153, 4 * 188);
for (const [ctx, col] of [
  [check, '#97b3a8'],
  [full, '#d6c7a8'],
]) {
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.imageSmoothingQuality = 'high';
}
const contact = [],
  detail = C(4 * W, H * 2);
for (let k = 0; k < n; k++) {
  const image = frame(k);
  if ([0, 4, 7, 12, 16, 19, 24, 28].includes(k)) {
    const j = [0, 4, 7, 12, 16, 19, 24, 28].indexOf(k);
    detail.fillStyle = '#82a094';
    detail.fillRect((j % 4) * W, (j >> 2) * H, W, H);
    detail.drawImage(image, (j % 4) * W, (j >> 2) * H);
  }
  sheet.drawImage(image, (k % 4) * W, (k >> 2) * H);
  check.drawImage(image, 15, 237, 365, 260, (k % 8) * 191, (k >> 3) * 139, 191, 136);
  full.drawImage(image, (k % 8) * 153, (k >> 3) * 188, 153, 185);
  contact.push({ k, near: pose(k, false), far: pose(k, true) });
}
writeFileSync(path + 'dist/detail.png', detail.canvas.toBuffer('image/png'));
writeFileSync(path + 'dist/legs-v74.png', check.canvas.toBuffer('image/png'));
writeFileSync(path + 'dist/cycle.png', full.canvas.toBuffer('image/png'));
writeFileSync(path + 'dist/joints.json', JSON.stringify(contact, null, 2));
const raw = Buffer.from(sheet.getImageData(0, 0, W * 4, H * 8).data);
const first = await sharp(art + 'run.png')
  .ensureAlpha()
  .raw()
  .toBuffer();
for (let k = 0; k < n; k++)
  for (let y = 0; y < 286; y++) {
    const src = y * W * 4 * 4,
      dst = (((k >> 2) * H + y) * W * 4 + (k % 4) * W) * 4;
    first.copy(raw, dst, src, src + W * 4);
  }
const packed = sharp(raw, { raw: { width: W * 4, height: H * 8, channels: 4 } });
if (!process.argv.includes('--draft')) {
  await packed
    .clone()
    .png({ compressionLevel: 8, adaptiveFiltering: true })
    .toFile(out + 'run.png');
  await packed
    .clone()
    .webp({ lossless: true, effort: 4 })
    .toFile(out + 'run.webp');
  await sharp(path + 'dist/cycle.png')
    .jpeg({ quality: 94 })
    .toFile(path + 'evidence/cycle.jpg');
}
const atSpeed = 220,
  cycleWorld = run.cycleDistance * 1.23;
const frameMs = Array.from(
  { length: n },
  (_, i) =>
    Math.round(((i + 1) * cycleWorld * 1000) / atSpeed / n) -
    Math.round((i * cycleWorld * 1000) / atSpeed / n),
);
const manifest = {
  id: 'warrior-stride-v74',
  status: 'proposal',
  source:
    'Blackwell-cc/MMORPG Warrior V8 approved upper and boot textures. Authored leg joints, trouser shapes and timing for V74. No external artwork.',
  rights:
    'Existing project sources and original animation for Blackwell-cc/MMORPG only. Retain V8 source terms.',
  file: 'run.png',
  alternative: 'run.webp',
  cell: [W, H],
  columns: 4,
  rows: 8,
  frames: n,
  anchor: [ax, ay],
  layout: 'row-major',
  worldHeight: H * 0.228 * 1.23,
  faces: 'right',
  flip: 'mirror about anchor on left-facing movement',
  loop: true,
  cycleDistance: 214,
  cycleWorld,
  referenceSpeed: atSpeed,
  durationS: cycleWorld / atSpeed,
  frameMs,
  keys: {
    nearContact: 0,
    nearLoad: 4,
    nearPush: 8,
    nearLift: 14,
    farContact: 16,
    farLoad: 20,
    farPush: 24,
    farLift: 30,
  },
};
if (!process.argv.includes('--draft'))
  writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('Rendered', n, 'poses', dx);
