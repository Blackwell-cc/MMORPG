import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import sharp from 'sharp';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import {
  W,
  H,
  CW,
  CH,
  landmarks,
  paths,
  stream,
  clearings,
  random,
  crossings,
  blocksOf,
  gap,
} from './world.mjs';
import { renderRiver } from './river.mjs';
const root = '../../art/final/',
  old = root + 'meadow-v63/',
  out = root + 'meadow-v64/';
const json = (f) => JSON.parse(readFileSync(f));
const save = (name, what) => writeFileSync(out + name + '.json', JSON.stringify(what, null, 2) + '\n');
const base = json(old + 'manifest.json'),
  sprites = {},
  layout = [],
  tiles = [],
  rand = random(6533);
const staticInfo = { layout: 'row', frames: 1, frameMs: [0], keys: {}, faces: 'none', status: 'proposal' };
const source =
  'Project-owned references, OpenAI ImageGen and authored layout for Blackwell-cc/MMORPG. See coord/visual-handoff-v64.md.';
const rect = (x, y, width, height) => ({ shape: 'rect', x, y, width, height }),
  circle = (radius) => ({ shape: 'circle', x: 0, y: 0, radius });
function register(id, c, anchor, worldHeight, collision, layer = 'depth', shadow = null) {
  const file = id + '.png';
  sprites[id] = {
    id,
    file,
    cell: [c.width, c.height],
    anchor,
    worldHeight,
    worldWidth: (c.width * worldHeight) / c.height,
    collision,
    layer,
    shadow,
    ...staticInfo,
    source,
  };
  writeFileSync(out + file, c.toBuffer('image/png'));
}
function place(id, x, y, flip = false) {
  layout.push({ id, x: Math.round(x), y: Math.round(y), ...(flip ? { flip: true } : {}) });
}
for (const [id, s] of Object.entries(base.sprites))
  if (id !== 'brook') {
    sprites[id] = s;
    copyFileSync(old + s.file, out + s.file);
  }
copyFileSync(old + base.shadow.file, out + base.shadow.file);
// Atlas cells are padded during extraction. Remove only the faint generated matte.
const places = await loadImage('sources/places.png'),
  details = await loadImage('sources/details.png');
function take(im, x, y, w, h) {
  const c = createCanvas(w + 8, h + 8),
    g = c.getContext('2d');
  g.drawImage(im, x, y, w, h, 4, 4, w, h);
  const f = g.getImageData(0, 0, c.width, c.height);
  for (let k = 3; k < f.data.length; k += 4) {
    const a = f.data[k];
    f.data[k] = im === details ? ((a - 78) * 255) / 160 : ((a - 10) * 255) / 245;
  }
  g.putImageData(f, 0, 0);
  return c;
}
for (const [id, x, y, w, h, height, cols] of [
  ['sanctuary', 0, 0, 634, 626, 595, [rect(0, -46, 482, 135)]],
  ['grotto', 635, 0, 619, 626, 477, [rect(0, -68, 410, 158)]],
  [
    'town-gate',
    0,
    635,
    621,
    603,
    530,
    [rect(-161, -40, 183, 135), rect(161, -40, 183, 135), rect(0, -85, 150, 48)],
  ],
  ['tent', 627, 652, 627, 540, 322, [rect(0, -36, 306, 96)]],
]) {
  const c = take(places, x, y, w, h);
  register(
    id,
    c,
    [Math.round(c.width * 0.5), Math.round(c.height * (id === 'tent' ? 0.87 : 0.922))],
    height,
    cols,
    'depth',
    [height * 0.52, height * 0.1],
  );
}
for (const [i, [id, h, hit, ax, ay]] of [
  ['birch', 306, circle(29), 0.46, 0.865],
  ['copper', 302, circle(32), 0.395, 0.865],
  ['cliff', 229, rect(0, -27, 171, 80), 0.52, 0.86],
  ['arch', 345, rect(0, -16, 294, 67), 0.5, 0.82],
  ['cart', 148, rect(12, -9, 124, 55), 0.54, 0.742],
  ['well', 201, circle(64), 0.5, 0.854],
  ['log', 103, rect(0, -8, 105, 31), 0.5, 0.7],
  ['iris', 65, circle(9), 0.46, 0.73],
  ['daisy', 62, circle(9), 0.5, 0.72],
].entries()) {
  const c = take(details, (i % 3) * 418, Math.floor(i / 3) * 418, 418, 418);
  register(
    id,
    c,
    [Math.round(ax * c.width), Math.round(ay * c.height)],
    h,
    id === 'arch' ? [rect(-103, -16, 94, 67), rect(103, -16, 94, 67)] : [hit],
    'depth',
    [h * 0.39, h * 0.097],
  );
}
renderRiver(register, place);
for (let i = 0; i < W / 120; i++)
  for (const side of ['north', 'south'])
    place('edge-' + side + (rand() < 0.5 ? 0 : 1), 60 + i * 120, side === 'north' ? 64 : H, rand() > 0.5);
for (let i = 0; i < H / 80; i++)
  for (const side of ['west', 'east'])
    place('edge-' + side + (rand() < 0.5 ? 0 : 1), side === 'east' ? W - 32 : 32, 70 + i * 80, rand() > 0.5);
const pick = (a) => a[Math.floor(rand() * a.length)];
const rim = ['oak', 'spruce', 'elm', 'oak', 'birch', 'spruce', 'cliff'];
for (let x = 40; x < W; x += 114 + rand() * 100) {
  place(pick(rim), x, 96 + rand() * 112, rand() < 0.5);
  place(pick(rim), x, 4250 + rand() * 64, rand() < 0.5);
}
for (let y = 240; y < H; y += 110 + rand() * 108) {
  place(pick(rim), 40 + rand() * 60, y, rand() < 0.5);
  place(pick(rim), W - 40 - rand() * 60, y, rand() < 0.5);
}
const special = [
  ['sanctuary', 2450, 1370],
  ['grotto', 960, 644],
  ['town-gate', 6620, 572],
  ['tent', 895, 3245],
  ['arch', 5930, 1930],
  ['well', 6090, 3320],
  ['tent', 5570, 710],
  ['rock', 6980, 570],
  ['bush', 6890, 578],
  ['daisy', 6870, 597],
  ['fern', 6310, 593],
  ['iris', 6370, 621],
  ['bush', 1170, 660],
  ['rock', 751, 706],
  ['daisy', 2660, 1404],
  ['iris', 2250, 1420],
  ['cart', 6900, 826],
  ['cart', 1330, 3220, 1],
  ['cart', 5990, 3300],
  ['cart', 2030, 2850],
  ['sign', 2630, 1470],
  ['sign', 765, 750],
  ['sign', 6770, 702],
  ['sign', 1110, 3530],
  ['sign', 6260, 2370],
  ['oak', 1940, 1240],
  ['copper', 2830, 1380],
  ['birch', 2350, 1100],
  ['rock', 2320, 1440],
  ['bush', 2692, 1425],
  ['cliff', 680, 632],
  ['cliff', 1196, 625, 1],
  ['cliff', 726, 721],
  ['rock', 1260, 574],
  ['birch', 6260, 604],
  ['oak', 7060, 582],
  ['rock', 6360, 675],
  ['daisy', 6424, 664],
  ['daisy', 6820, 652],
  ['spruce', 667, 3220],
  ['log', 770, 3270],
  ['stump', 1033, 3300],
  ['bush', 877, 3285],
  ['cliff', 5760, 1925],
  ['rock', 6055, 1910],
  ['iris', 6020, 1976],
  ['spruce', 5660, 1920],
  ['copper', 5880, 3330],
  ['daisy', 6110, 3375],
  ['rail', 5770, 3230],
  ['bush', 5810, 3270],
];
for (const [id, x, y, f] of special) place(id, x, y, f);
const nearRoad = (x, y, r) =>
  paths.some((path) => path.some(([a, b]) => Math.abs(x - a) < r && (x - a) ** 2 + (y - b) ** 2 < r * r));
function fits(id, x, y, extra = 0) {
  const b = sprites[id].collision[0],
    r = b.radius ?? Math.max(b.width, b.height) / 2 + Math.max(Math.abs(b.x), Math.abs(b.y));
  if (x < 134 || x > W - 134 || y < 185 || y > H - 130 || Math.abs(x - stream(y)) < 106 + r) return false;
  if (nearRoad(x, y, 79 + r + extra)) return false;
  if (clearings.some(([a, b, R]) => Math.hypot(x - a, y - b) < R + r)) return false;
  if (landmarks.some((p) => Math.hypot(x - p.x, y - p.y) < r + 90)) return false;
  return true;
}
// Keep the heart of the small review map unscaled. The four sides are now open.
for (const { id, x, y, flip } of json(old + 'meadow-01.layout.json')) {
  if (id.startsWith('edge-') || x < 130 || y < 160 || x > 2260 || y > 1410 || id === 'brook' || id === 'bridge')
    continue;
  if (fits(id, x + 2640, y + 1360)) place(id, x + 2640, y + 1360, flip);
}
for (const [x, y] of crossings) {
  for (const [u, v, id] of [
    [-259, -124, 'sign'],
    [227, 149, 'rock'],
    [-155, 140, 'fern'],
    [183, -154, 'bush'],
    [-190, 163, 'iris'],
  ])
    if (fits(id, x + u, y + v)) place(id, x + u, y + v);
}
for (const [x, y, count] of [
  [6270, 482, 2],
  [6980, 482, 2],
  [5910, 3660, 3],
  [6500, 3660, 3],
  [780, 3040, 3],
  [5360, 660, 2],
  [1600, 3080, 2],
  [5580, 2370, 2],
  [2750, 3190, 3],
]) {
  for (let n = 0; n < count; n++) {
    const u = x + 128 * (n - (count - 1) / 2);
    if (fits('rail', u, y)) place('rail', u, y);
  }
}
// Authored district mixes, with deterministic landmarks and clear roads.
for (let i = 0; i < 5200; i++) {
  const x = Math.round(150 + rand() * (W - 300)),
    y = Math.round(255 + rand() * (H - 410));
  const central = x > 2730 && x < 4880 && y > 1480 && y < 2750;
  const grove =
    x < 1720 && y < 1720
      ? ['cliff', 'spruce', 'spruce', 'oak', 'rock', 'elm']
      : y > 2860 && x > 4900
        ? ['copper', 'birch', 'elm', 'stump', 'oak', 'log']
        : x > 4300 && y < 1900
          ? ['birch', 'birch', 'oak', 'spruce', 'elm']
          : x < 2600 && y > 2000
            ? ['elm', 'oak', 'birch', 'stump', 'copper']
            : ['oak', 'spruce', 'spruce', 'elm', 'rock', 'birch'];
  const id = pick(grove),
    space = central ? 392 : 220 + rand() * 92;
  if (
    !fits(id, x, y, 25) ||
    layout.some((p) => Math.abs(p.x - x) < space && Math.hypot(p.x - x, p.y - y) < space)
  )
    continue;
  if (sprites[id].worldHeight > 200 && nearRoad(x, y - 113, 128)) continue;
  place(id, x, y, rand() < 0.5);
  for (let j = 0; j < 2 + rand() * 3; j++) {
    const small = pick(
      x < 1700 && y < 1500
        ? ['rock', 'fern', 'stump', 'bush']
        : y > 2850
          ? ['daisy', 'iris', 'fern', 'log', 'bush']
          : ['rock', 'iris', 'fern', 'bush', 'daisy'],
    );
    const a = rand() * Math.PI * 2,
      u = x + Math.cos(a) * (75 + rand() * 80),
      v = y + Math.sin(a) * 56 + 18;
    if (fits(small, u, v) && !layout.some((p) => Math.abs(p.x - u) < 51 && Math.abs(p.y - v) < 32))
      place(small, u, v, rand() < 0.5);
  }
}
for (let i = 0; i < 1300; i++) {
  const x = rand() * W,
    y = rand() * H,
    id = pick(['iris', 'daisy', 'fern', 'bush', 'log', 'rock']);
  if (fits(id, x, y) && !layout.some((p) => Math.hypot(p.x - x, p.y - y) < (id === 'log' ? 196 : 158)))
    place(id, x, y, rand() < 0.5);
}
const names = {
  oak: 'โอ๊ก',
  elm: 'เอล์ม',
  spruce: 'สน',
  bush: 'พุ่มป่า',
  fern: 'เฟิร์น',
  sign: 'ป้ายทาง',
  stump: 'ตอไม้',
  rock: 'หินมอส',
  rail: 'รั้ว',
  bridge: 'สะพาน',
  sanctuary: 'ศาลไม้สองฤดู',
  grotto: 'ถ้ำผาหมอก',
  'town-gate': 'ประตูเมือง',
  tent: 'เต็นท์',
  birch: 'เบิร์ช',
  copper: 'ไม้ใบแดง',
  cliff: 'ผาหิน',
  arch: 'ซุ้มศิลา',
  well: 'บ่อน้ำ',
  cart: 'เกวียน',
  log: 'ขอนไม้',
  iris: 'ดอกม่วง',
  daisy: 'เดซี่',
};
const defs = {};
for (const [id, s] of Object.entries(sprites)) {
  const colliders = s.collision.map((b) =>
    b.shape === 'circle'
      ? { shape: 'circle', dx: b.x, dy: b.y, r: b.radius }
      : { shape: 'rect', dx: b.x, dy: b.y, w: b.width, h: b.height },
  );
  s.colliders = colliders;
  delete s.collision;
  defs[id] = {
    id,
    height: s.worldHeight,
    label: names[id] ?? (id.startsWith('edge') ? 'แนวพุ่ม' : 'ลำธาร'),
    colliders,
  };
}
const meta = {
  id: 'meadow-01',
  width: W,
  height: H,
  spawn: { x: W / 2, y: H / 2, clearRadius: 220 },
  paintedInGround: false,
};
save('meadow-01.layout', layout);
save('prop-defs', defs);
save('map', meta);
for (let y = 0; y < H; y += CH)
  for (let x = 0; x < W; x += CW)
    tiles.push({
      file: 'ground/' + x / CW + '-' + y / CH + '.webp',
      x,
      y,
      cell: [CW * 2, CH * 2],
      anchor: [0, 0],
      worldWidth: CW,
      worldHeight: CH,
      ...staticInfo,
      source: 'v63 woodland floor with continuous v64 paths and colour fields.',
    });
const manifest = {
  ...meta,
  worldUnits: 'px',
  worldSize: [W, H],
  status: 'proposal',
  source,
  tiles,
  sprites,
  shadow: base.shadow,
  landmarks,
  clearings,
  crossings,
  placement: 'meadow-01.layout.json',
  definitions: 'prop-defs.json',
  minimap: {
    id: 'minimap',
    file: 'minimap.png',
    cell: [1920, 1080],
    anchor: [0, 0],
    worldWidth: W,
    worldHeight: H,
    ...staticInfo,
    source: 'Composite of actual v64 terrain, bridge and depth layers without markers.',
  },
};
save('manifest', manifest);
const order = { water: 0, deck: 1, depth: 2 },
  blocks = blocksOf(layout, defs);
console.log('Props', layout.length, 'colliders', blocks.length);
for (const [i, p] of paths.entries()) {
  const bad = new Set();
  for (const [x, y] of p)
    for (const b of blocks)
      if (Math.abs(x - b.x) < 430 && Math.abs(y - b.y) < 310 && gap(x, y, b) < 54)
        bad.add(b.id + ' at ' + b.x + ',' + b.y);
  if (bad.size) console.log('Route', i, [...bad]);
}
for (const [x, y, r] of clearings)
  for (const b of blocks) if (gap(x, y, b) < r) console.log('Clearing', x, y, r, b.id, b.x, b.y);
const c = createCanvas(1920, 1080),
  g = c.getContext('2d');
g.scale(0.25, 0.25);
for (const t of tiles) {
  const resized = await sharp(out + t.file)
    .resize(240, 180)
    .png()
    .toBuffer();
  g.drawImage(await loadImage(resized), t.x, t.y, CW, CH);
}
await sharp(c.toBuffer('image/png')).webp({ quality: 88 }).toFile('underlay.webp');
const img = {},
  shadow = await loadImage(out + base.shadow.file);
for (const s of Object.values(sprites)) img[s.file] ??= await loadImage(out + s.file);
for (const p of layout
  .slice()
  .sort((a, b) => order[sprites[a.id].layer] - order[sprites[b.id].layer] || a.y - b.y)) {
  const s = sprites[p.id],
    k = s.worldHeight / s.cell[1];
  g.save();
  g.translate(p.x, p.y);
  if (p.flip) g.scale(-1, 1);
  if (s.shadow) {
    const [w, h] = s.shadow;
    g.drawImage(shadow, -w, -h, w * 2, h * 2);
  }
  g.drawImage(img[s.file], -s.anchor[0] * k, -s.anchor[1] * k, s.worldWidth, s.worldHeight);
  g.restore();
}
writeFileSync(out + 'minimap.png', c.toBuffer('image/png'));
await sharp(out + 'minimap.png')
  .resize(1100)
  .png()
  .toFile('dist/check.png');
