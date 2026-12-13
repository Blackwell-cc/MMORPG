// V8 keys are kept verbatim. The other cels use hand-placed knees and intact painted boots.
// Coordinates in the right-facing 424 x 512 source cell, in order of travel.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { createCanvas, loadImage, Path2D } = require('@napi-rs/canvas');
const sharp = require('sharp');
const dir = fileURLToPath(new URL('.', import.meta.url)),
  out = dir + '../../art/final/warrior-stride-v75/',
  art = dir + '../../art/final/warrior-v8/';
for (const d of [out, dir + 'dist/', dir + 'evidence/']) mkdirSync(d, { recursive: true });
const base = await loadImage(art + 'run.png');
const [W, H] = [424, 512],
  N = 24,
  cols = 4,
  rows = N / cols;
assert.deepEqual([base.width, base.height], [4 * W, H * 2]);
function ctx(w = W, h = H) {
  return createCanvas(w, h).getContext('2d');
}
const cell = (c, k) => c.drawImage(base, (k % 4) * W, Math.floor(k / 4) * H, W, H, 0, 0, W, H);
function cut(k, d) {
  const c = ctx();
  c.clip(new Path2D(d));
  cell(c, k);
  return c.canvas;
}
const body = cut(
  0,
  'M0 0H424V343H251L249 324Q231 339 200 331L191 311L181 335Q147 331 122 310L116 305L108 309Q145 344 151 369Q122 359 86 320L60 328L0 311Z',
);
// Source key, ankle pivot, cuff centre, outline. Keep the original sole and leather together.
const boots = {
  fold: [
    3,
    98,
    364,
    132,
    365,
    'M56 388L65 332 98 334Q113 358 148 368L148 371 134 381 111 397 108 414 58 414Z',
  ],
  flat: [
    0,
    219,
    425,
    214,
    391,
    'M179 384 Q188 378 210 377L239 373 250 396 244 403 251 414 296 420 296 470 177 470 177 422 193 419 190 414 179 412Z',
  ],
  bend: [
    1,
    158,
    422,
    185,
    385,
    'M148 376Q156 370 170 358Q188 373 222 388L213 410 199 421 241 426 240 468 119 469 122 419 143 399 153 385Z',
  ],
  roll: [
    2,
    76,
    405,
    108,
    368,
    'M26 406L43 384 64 374 77 350 100 339Q110 359 138 370L144 369 141 380 124 398 105 407 113 462 39 465Z',
  ],
  reach: [
    3,
    254,
    401,
    237,
    371,
    'M194 376Q214 350 260 344L271 365 265 370 272 378 327 375 328 433 238 457 204 412 197 401Z',
  ],
  land: [
    4,
    209,
    426,
    208,
    398,
    'M170 395Q182 381 214 382L239 383 246 409 239 413 244 426 284 428 283 470 165 469 168 423 176 416 172 415Z',
  ],
  press: [
    5,
    184,
    429,
    193,
    395,
    'M168 385Q194 376 233 387L234 417 222 426 258 440 258 476 143 477 154 415 160 405Z',
  ],
  back: [
    6,
    63,
    425,
    93,
    386,
    'M25 448L25 406 58 392 72 370 85 368Q80 390 121 396L122 395 129 425 122 459 84 470 27 470Z',
  ],
  kick: [7, 252, 402, 233, 377, 'M191 394Q212 358 263 366L275 385 302 390 334 403 316 449 248 471 207 443Z'],
  pass: [
    6,
    203,
    391,
    226,
    361,
    'M165 396L170 379 182 361 198 337 205 337Q221 356 250 354L258 348 270 359 260 377 244 387 259 405 247 431 171 431Z',
  ],
};
for (const [name, [k, ax, ay, cx, cy, d]] of Object.entries(boots)) {
  boots[name] = { image: cut(k, d), ax, ay, cx, cy };
}
if (process.argv.includes('--draft')) {
  const ref = ctx(3 * 320, 3 * 180);
  ref.fillStyle = '#87a899';
  ref.fillRect(0, 0, 960, 540);
  Object.entries(boots).forEach(([n, b], i) => {
    const x = (i % 3) * 320,
      y = ((i / 3) | 0) * 180;
    ref.drawImage(b.image, b.ax - 84, b.ay - 98, 176, 160, x + 62, y, 193, 176);
    ref.fillStyle = '#162212';
    ref.font = '15px Arial';
    ref.fillText(n, x + 8, y + 24);
  });
  writeFileSync(dir + 'dist/boot.png', ref.canvas.toBuffer('image/png'));
}
// Key positions follow sole displacement, not one equal hold per drawing.
// Each intervening pair is near/far: boot, ankle x/y, additional pitch, knee x/y.
// Foot contact, shift, toe push, compact recovery, knee lead, reach, heel first.
const poses = [
  0,
  [
    ['flat', 189, 425, 1, 207, 359],
    ['fold', 107, 363, -10, 174, 351],
  ],
  1,
  [
    ['bend', 127, 416, 7, 184, 355],
    ['pass', 129, 365, 46, 211, 345],
  ],
  [
    ['bend', 98, 404, 20, 161, 353],
    ['pass', 152, 379, 27, 224, 339],
  ],
  [
    ['roll', 97, 409, -15, 143, 353],
    ['pass', 171, 382, 14, 236, 333],
  ],
  2,
  [
    ['roll', 73, 395, 11, 132, 349],
    ['pass', 225, 385, -14, 246, 332],
  ],
  [
    ['roll', 84, 374, 25, 136, 348],
    ['reach', 245, 393, 10, 248, 336],
  ],
  3,
  [
    ['fold', 104, 370, -4, 154, 354],
    ['reach', 251, 414, 14, 235, 348],
  ],
  [
    ['roll', 118, 370, 2, 170, 354],
    ['land', 233, 422, -6, 221, 353],
  ],
  4,
  5,
  [
    ['pass', 135, 375, 37, 207, 336],
    ['press', 156, 425, 2, 205, 354],
  ],
  [
    ['pass', 151, 382, 22, 218, 337],
    ['bend', 126, 422, 2, 185, 355],
  ],
  [
    ['pass', 169, 387, 11, 228, 337],
    ['bend', 97, 421, 3, 159, 355],
  ],
  [
    ['pass', 186, 390, 4, 235, 337],
    ['back', 88, 424, 2, 141, 357],
  ],
  6,
  [
    ['pass', 223, 390, -12, 241, 337],
    ['back', 61, 413, 12, 137, 349],
  ],
  [
    ['kick', 243, 390, 11, 240, 336],
    ['roll', 76, 385, 14, 142, 347],
  ],
  7,
  [
    ['kick', 248, 406, 15, 226, 349],
    ['fold', 97, 362, 2, 151, 344],
  ],
  [
    ['flat', 241, 424, -5, 214, 357],
    ['fold', 98, 357, 1, 159, 347],
  ],
];
assert.equal(poses.length, N);
const ink = '#2e1b16';
function paint(c, d, col, line, w = 3.1) {
  const p = new Path2D(d);
  c.fillStyle = col;
  c.fill(p);
  if (line) {
    c.lineWidth = w;
    c.strokeStyle = line;
    c.lineJoin = 'round';
    c.stroke(p);
  }
}
function pants(c, hx, hy, kx, ky, cx, cy) {
  // Fold below the knee, partially concealed by the cuff.
  c.save();
  c.translate(kx, ky);
  c.rotate(Math.atan2(kx - cx, cy - ky));
  const length = Math.hypot(cx - kx, cy - ky);
  const shade = c.createLinearGradient(-25, 0, 26, 0);
  for (const [f, s] of [
    [0, '#76503f'],
    [0.45, '#bd8f72'],
    [0.9, '#dcad90'],
    [1, '#ae8169'],
  ])
    shade.addColorStop(f, s);
  paint(
    c,
    `M-24 -4 Q-29 ${length * 0.4} -23 ${length * 0.82} Q-20 ${length + 4} 0 ${length + 5} Q22 ${length + 4} 24 ${length * 0.82} Q28 ${length * 0.42} 24 -5Z`,
    shade,
    ink,
  );
  c.restore();
  // Soft baggy trouser shape aligned to thigh. The knee moves ahead of the recovering boot.
  c.save();
  c.translate(kx, ky);
  c.rotate(Math.atan2(hx - kx, ky - hy));
  const h = Math.hypot(kx - hx, ky - hy);
  const l = c.createLinearGradient(-22, -44, 22, 3);
  for (const [f, s] of [
    [0, '#724c40'],
    [0.39, '#af8168'],
    [0.7, '#cfa48a'],
    [1, '#daaf92'],
  ])
    l.addColorStop(f, s);
  const outline = `M-27 ${-h - 6}Q-35 ${-h * 0.57} -30 -23Q-34 -18 -29 -12Q-34 -6 -25 3L-26 7Q-23 12 -16 15Q-13 19 -4 20Q13 21 23 17Q33 12 29 5Q34 -4 31 -12C34 -26 28 -34 27 ${-h - 8}Z`;
  paint(c, outline, l, ink, 3.3);
  c.clip(new Path2D(outline));
  paint(
    c,
    'M-34 -46L29 -48Q9 -40 -7 -26L-2 -20L-16 -19L-8 -10Q-16 -9 -18 1L-10 9L6 13L-9 18L-48 4Z',
    '#43282144',
  );
  paint(c, 'M-15 -15Q12 -31 24 -24L26 -11L17 -9Q12 -3 -1 -5L4 -11Z', '#fce1c443');
  paint(c, 'M-32 -16L-13 -8L-22 -7L-8 -2L-20 -3Z', '#683e2f63');
  paint(c, 'M-16 6Q-3 -2 20 -3L8 6L21 5L5 11Z', '#fae6c754');
  paint(c, 'M21 -32Q37 -17 26 2L23 -12Z', '#ffe7ce50');
  c.restore();
}
function leg(c, [type, x, y, deg, kx, ky], far) {
  const { image, ax, ay, cx, cy } = boots[type],
    r = (Math.PI * deg) / 180;
  const topX = x + (cx - ax) * Math.cos(r) - (cy - ay) * Math.sin(r),
    topY = y + (cx - ax) * Math.sin(r) + (cy - ay) * Math.cos(r);
  pants(c, far ? 205 : 174, 305, kx, ky, topX, topY);
  c.save();
  c.translate(x, y);
  c.rotate(r);
  if (type === 'fold') paint(c, 'M1 -15 Q13 -32 36 -24L49 -4Q34 20 16 15Z', '#6b3d2c', ink);
  c.drawImage(image, -ax, -ay);
  c.restore();
  if (far) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(47,22,14,.23)';
    c.fillRect(0, 0, W, H);
  }
}
function frame(p) {
  const c = ctx();
  if (typeof p === 'number') cell(c, p);
  else {
    const far = ctx();
    leg(far, p[1], true);
    c.drawImage(far.canvas, 0, 0);
    leg(c, p[0], false);
    c.drawImage(body, 0, 0);
  }
  return c.canvas;
}
const sheet = ctx(W * cols, H * rows),
  detail = ctx(6 * 256, 4 * 153),
  cycle = ctx(6 * 154, 4 * 187);
for (const c of [detail, cycle]) {
  c.fillStyle = c === cycle ? '#dfcca8' : '#91ae9d';
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.imageSmoothingQuality = 'high';
}
for (const [i, p] of poses.entries()) {
  const pic = frame(p);
  sheet.drawImage(pic, (i % 4) * W, Math.floor(i / 4) * H);
  const x = i % 6,
    y = Math.floor(i / 6);
  detail.drawImage(pic, 4, 279, 332, 192, x * 256, y * 153, 256, 148);
  detail.fillStyle = typeof p === 'number' ? '#853a21' : '#24443b';
  detail.font = 'bold 13px Arial';
  detail.fillText(String(i), x * 256 + 4, y * 153 + 142);
  cycle.drawImage(pic, x * 154, y * 187, 154, 186);
}
for (const [name, c] of [
  ['detail', detail],
  ['cycle', cycle],
])
  writeFileSync(dir + 'dist/' + name + '.png', c.canvas.toBuffer('image/png'));
const raw = Buffer.from(sheet.getImageData(0, 0, W * cols, H * rows).data);
const original = await sharp(art + 'run.png')
  .ensureAlpha()
  .raw()
  .toBuffer();
const keys = [];
for (const [i, p] of poses.entries()) {
  const key = typeof p === 'number';
  if (key) keys.push(i);
  const col = key ? p % 4 : 0,
    row = key ? Math.floor(p / 4) : 0;
  for (let y = 0; y < (key ? H : 286); y++) {
    const a = ((row * H + y) * cols + col) * W * 4,
      b = ((Math.floor(i / 4) * H + y) * cols + (i % 4)) * W * 4;
    original.copy(raw, b, a, a + W * 4);
  }
}
if (process.argv.includes('--draft')) {
  const contact = [];
  for (let i = 0; i < N; i++) {
    const row = Math.floor(i / 4) * 512,
      col = (i % 4) * 424;
    let f = [];
    for (let y = 490; y > 380; y--) {
      const line = [];
      for (let x = 0; x < W; x++) if (raw[((row + y) * cols * W + col + x) * 4 + 3] > 100) line.push(x);
      if (line.length) f.push([y, line[0], line.at(-1)]);
      if (f.length > 7) break;
    }
    contact.push([i, f[0][0], Math.round((f.at(-1)[1] + f.at(-1)[2]) / 2)]);
  }
  console.log(contact);
}
if (!process.argv.includes('--draft')) {
  const packed = sharp(raw, { raw: { width: W * cols, height: H * rows, channels: 4 } });
  await packed
    .clone()
    .png({ compressionLevel: 8, adaptiveFiltering: true })
    .toFile(out + 'run.png');
  await packed
    .clone()
    .webp({ lossless: true, effort: 4 })
    .toFile(out + 'run.webp');
  await sharp(dir + 'dist/cycle.png')
    .jpeg({ quality: 94 })
    .toFile(dir + 'evidence/cycle.jpg');
  const cycleDistance = 148,
    cycleWorld = 182.04,
    referenceSpeed = 220,
    durationS = cycleWorld / referenceSpeed;
  const time = (i) => Math.round((1000 * durationS * i) / N);
  const manifest = {
    id: 'warrior-stride-v75',
    status: 'proposal',
    source:
      'Blackwell-cc/MMORPG Warrior V8. All eight original keys, authored breakdown poses with intact V8 boot art and hand-keyed leg joints.',
    rights: 'Original work for Blackwell-cc/MMORPG. Retain source V8 terms.',
    file: 'run.png',
    alternative: 'run.webp',
    cell: [W, H],
    columns: cols,
    rows,
    frames: N,
    layout: 'row-major',
    anchor: [212, 460],
    faces: 'right',
    flip: 'mirror around anchor when facing left',
    worldHeight: H * 0.228 * 1.23,
    loop: true,
    referenceSpeed,
    cycleDistance,
    cycleWorld,
    durationS,
    frameMs: poses.map((_, i) => time(i + 1) - time(i)),
    keys: { v8: keys, nearLoad: 0, nearPush: 6, farLoad: 12, farPush: 18 },
  };
  writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
}
console.log('V8 source key positions', keys);
