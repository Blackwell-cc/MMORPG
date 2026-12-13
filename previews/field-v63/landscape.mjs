import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { riverX, riverR, paths, signposts } from './geometry.mjs';
const dest = '../../art/final/meadow-v63/';
const W = 2400,
  H = 1600;
const save = (file, data) => writeFileSync(dest + file, JSON.stringify(data, null, 2) + '\n');
const png = (name, c) => writeFileSync(dest + name + '.png', c.toBuffer('image/png'));
const rect = (x, y, width, height) => ({ shape: 'rect', x, y, width, height });
const circle = (radius) => ({ shape: 'circle', x: 0, y: 0, radius });
const atlas = await loadImage('sources/props.png');
let seed = 63;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const staticInfo = { layout: 'row', frames: 1, frameMs: [0], faces: 'none', keys: {}, status: 'proposal' };
const source =
  'Original project art. OpenAI ImageGen using project woodland ground as reference, authored layout and Canvas detailing by Codex. For Blackwell-cc/MMORPG, owner review pending.';
const manifest = {
  id: 'meadow-01',
  worldSize: [W, H],
  status: 'proposal',
  worldUnits: 'px',
  source,
  rights: 'Original project assets. No external asset library.',
  placement: 'meadow-01.layout.json',
  tiles: [],
  sprites: {},
  minimap: null,
};
const defs = manifest.sprites;
function register(id, c, anchor, worldHeight, collision, layer = 'depth', shadow = null) {
  if (!id.startsWith('edge-')) png(id, c);
  defs[id] = {
    id,
    file: id + '.png',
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
}
// Avoid stray matte pixels away from the opaque body of an isolated sprite.
function clean(c) {
  const ctx = c.getContext('2d'),
    im = ctx.getImageData(0, 0, c.width, c.height),
    a = im.data;
  for (let i = 3; i < a.length; i += 4) if (a[i] < 15) a[i] = 0;
  ctx.putImageData(im, 0, 0);
}
const props = [
  ['oak', 0, 0, 418, 410, 316, 0.5, 0.91, [circle(32)], [145, 44]],
  ['spruce', 469, 22, 319, 389, 260, 0.5, 0.916, [circle(26)], [104, 31]],
  ['elm', 838, 16, 416, 398, 292, 0.405, 0.91, [circle(29)], [119, 36]],
  ['fern', 18, 502, 386, 266, 78, 0.5, 0.86, [circle(12)], [52, 18]],
  ['rock', 427, 505, 384, 260, 92, 0.5, 0.82, [rect(0, -7, 88, 36)], [68, 19]],
  ['rail', 836, 490, 414, 276, 94, 0.5, 0.85, [rect(0, -6, 125, 16)], [70, 13]],
  ['stump', 16, 886, 402, 298, 86, 0.5, 0.84, [circle(26)], [51, 16]],
  ['bush', 425, 878, 410, 306, 91, 0.5, 0.84, [circle(17)], [59, 20]],
  ['sign', 876, 842, 324, 395, 125, 0.5, 0.9, [circle(21)], [34, 10]],
];
for (const [id, sx, sy, w, h, wh, ax, ay, col, shade] of props) {
  const c = createCanvas(w, h);
  c.getContext('2d').drawImage(atlas, sx, sy, w, h, 0, 0, w, h);
  clean(c);
  register(id, c, [Math.round(w * ax), Math.round(h * ay)], wh, col, 'depth', shade);
}
// Mixed hedge rows fill the complete inner 64 pixel edge. No invisible ring.
for (const side of ['north', 'south', 'west', 'east']) {
  const horiz = side === 'north' || side === 'south';
  for (let i = 0; i < 2; i++) {
    const id = 'edge-' + side + i,
      src = i ? 'bush' : 'fern',
      def = defs[src];
    const c = createCanvas(...def.cell);
    c.getContext('2d').drawImage(await loadImage(dest + src + '.png'), 0, 0);
    const height = horiz ? 112 : 92;
    const dy = side === 'north' ? -32 : side === 'south' ? -32 : -30;
    register(id, c, def.anchor, height, [rect(0, dy, horiz ? 120 : 64, horiz ? 64 : 80)], 'depth', [57, 16]);
    defs[id].file = src + '.png';
  }
}
const layout = [];
const place = (id, x, y, flip = false) => layout.push({ id, x, y, ...(flip ? { flip: true } : {}) });
for (let i = 0; i < 20; i++)
  for (const side of ['north', 'south'])
    place('edge-' + side + (rand() < 0.5 ? 1 : 0), 60 + i * 120, side === 'north' ? 64 : 1600, rand() < 0.5);
for (let i = 0; i < 20; i++)
  for (const side of ['east', 'west'])
    place('edge-' + side + (rand() < 0.5 ? 1 : 0), side === 'east' ? 2368 : 32, 70 + i * 80, rand() < 0.5);
for (const [i, id] of [
  'oak',
  'elm',
  'spruce',
  'oak',
  'spruce',
  'elm',
  'spruce',
  'oak',
  'elm',
  'spruce',
  'oak',
  'spruce',
  'elm',
].entries()) {
  const x = 60 + i * 184;
  place(id, x, 42 + Math.round(14 * rand()), rand() < 0.5);
  place(['elm', 'spruce', 'oak', 'spruce'][i % 4], x + 18, 1582 + Math.floor(18 * rand()), rand() < 0.5);
}
for (const x of [36, 2364])
  for (let i = 0; i < 7; i++)
    place(
      ['oak', 'spruce', 'elm', 'spruce', 'oak', 'elm', 'spruce'][i],
      x + Math.round(rand() * 24) - 12,
      270 + i * 188,
      rand() < 0.5,
    );
// Small landmarks form islands away from the main routes.
for (const [id, x, y, f] of [
  ['oak', 295, 443],
  ['rock', 351, 482],
  ['fern', 264, 478],
  ['bush', 268, 465],
  ['rail', 838, 350],
  ['elm', 914, 343, 1],
  ['bush', 811, 390],
  ['spruce', 1310, 330],
  ['rock', 1361, 338],
  ['oak', 1710, 504, 1],
  ['bush', 1649, 524],
  ['fern', 1748, 516],
  ['elm', 148, 814, 1],
  ['rock', 113, 814],
  ['fern', 204, 830],
  ['stump', 940, 896],
  ['bush', 940, 934],
  ['bush', 1319, 367],
  ['oak', 477, 1278],
  ['rock', 538, 1305],
  ['fern', 495, 1311],
  ['spruce', 706, 1542],
  ['rail', 810, 1540],
  ['rock', 1092, 1542],
  ['elm', 1034, 1540],
  ['rock', 1487, 1087],
  ['spruce', 1558, 1071],
  ['rock', 1773, 809],
  ['fern', 1752, 826],
  ['bush', 1784, 1095],
  ['stump', 1674, 1208],
  ['spruce', 2099, 356],
  ['fern', 2072, 367],
  ['bush', 1957, 800],
  ['elm', 2070, 1300, 1],
  ['rock', 1991, 1320],
  ['fern', 2045, 1325],
  ['oak', 2275, 1525, 1],
  ['rail', 1929, 1545],
])
  place(id, x, y, !!f);
for (const [x, y] of signposts) place('sign', x, y);
// A continuous leaf-textured floor. Paint the route into one 2x surface before slicing.

const oval = (c, x, y, w, h, color, a = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
  c.fill();
};
const stone = (c, x, y, w, h, col) => {
  c.beginPath();
  for (let i = 0; i < 7; i++) {
    const k = 1 + rand() * 0.28,
      a = (i * Math.PI * 2) / 7;
    c.lineTo(x + Math.cos(a) * w * k, y + Math.sin(a) * h * k);
  }
  c.closePath();
  c.fillStyle = col;
  c.fill();
};
const shadow = createCanvas(512, 160),
  shade = shadow.getContext('2d');
shade.scale(256, 80);
const soft = shade.createRadialGradient(1, 1, 0, 1, 1, 1);
for (const [t, col] of [
  [0, '#0a1e30a0'],
  [0.56, '#0b20375b'],
  [1, '#0b203700'],
])
  soft.addColorStop(t, col);
shade.fillStyle = soft;
shade.fillRect(0, 0, 2, 2);
png('prop-shadow', shadow);
manifest.shadow = {
  id: 'prop-shadow',
  file: 'prop-shadow.png',
  cell: [512, 160],
  anchor: [256, 80],
  worldHeight: 80,
  worldWidth: 256,
  ...staticInfo,
  source: 'Procedural contact shade. Override diameter per sprite using twice its shadow radii.',
};
const surface = createCanvas(W * 2, H * 2),
  ctx = surface.getContext('2d');
{
  ctx.scale(2, 2);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(await loadImage('sources/floor.png'), 0, 0, W, H);
  const fog = (c, x, y, r, rgb) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb);
    g.addColorStop(1, 'transparent');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (const [x, y, r] of [
    [420, 520, 380],
    [1230, 790, 660],
    [2070, 1060, 410],
    [570, 1300, 440],
    [1710, 200, 290],
  ])
    fog(ctx, x, y, r, '#c0c68828');
  const field = ctx.getImageData(0, 0, W * 2, H * 2),
    data = field.data;
  const dist = new Float32Array(W * H).fill(999);
  for (const path of paths)
    for (const [px, py] of path) {
      for (let y = Math.max(0, Math.floor(py - 95)); y <= Math.min(H - 1, py + 95); y++) {
        for (let x = Math.max(0, Math.floor(px - 95)); x <= Math.min(W - 1, px + 95); x++) {
          const d = (x - px) ** 2 + (y - py) ** 2;
          if (d < dist[y * W + x] ** 2) dist[y * W + x] = Math.sqrt(d);
        }
      }
    }
  const lattice = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
  function noise(x, y, s) {
    const u = x / s,
      v = y / s,
      a = Math.floor(u),
      b = Math.floor(v),
      f = u - a,
      g = v - b;
    const i = (a + b * 251) & 65535;
    return (
      (lattice[i] * (1 - f) + lattice[(i + 1) & 65535] * f) * (1 - g) +
      (lattice[(i + 251) & 65535] * (1 - f) + lattice[(i + 252) & 65535] * f) * g
    );
  }
  for (let j = 0; j < H * 2; j++)
    for (let i = 0; i < W * 2; i++) {
      const x = i / 2,
        y = j / 2,
        d = dist[Math.floor(y) * W + Math.floor(x)],
        k = (W * 2 * j + i) * 4;
      if (d > 94) continue;
      const a = noise(x, y, 36),
        b = noise(x, y, 10),
        m = noise(x, y, 3),
        n = rand() - 0.5;
      const edge = d + 26 * a + 23 * b + 13 * m + 7 * n;
      const t = Math.max(0, Math.min(1, (73 - edge) / 28)) * (0.74 + 0.14 * b + 0.09 * a);
      const tone = 25 * a + 15 * b + 10 * m + 5 * n - 5 * Math.cos(d / 12) + data[k + 1] * 0.19;
      const rgb = [125 + tone, 119 + tone, 121 + tone];
      for (let l = 0; l < 3; l++) data[k + l] += t * (rgb[l] - data[k + l]);
    }
  ctx.putImageData(field, 0, 0);
  // Broken, irregular veils of shallow leaves wind around the clear path.
  for (let i = 0; i < 410; i++) {
    const x = rand() * W,
      y = rand() * H,
      r = 12 + 42 * rand();
    for (let j = 0; j < 18; j++) {
      const u = x + (rand() - 0.5) * r * 2,
        v = y + (rand() - 0.5) * r;
      if (u < 0 || v < 0 || u > W || v > H || dist[Math.floor(v) * W + Math.floor(u)] < 58) continue;
      const size = rand() * 3 + 0.65;
      oval(ctx, u, v, size * 1.65, size * 0.7, j % 3 ? '#8aa87844' : '#153f475c', rand() * 2.5 - 1.25);
    }
  }
  for (const path of paths)
    for (let j = 0; j < path.length * 4; j++) {
      const i = 1 + Math.floor(rand() * (path.length - 2)),
        [x, y] = path[i];
      const a = Math.atan2(path[i + 1][1] - y, path[i + 1][0] - x),
        side = rand() > 0.5 ? 1 : -1;
      const d = (j % 3 ? 45 + rand() * 28 : rand() * 54) * side,
        px = x - Math.sin(a) * d,
        py = y + Math.cos(a) * d;
      if (j % 3) {
        for (let z = 0; z < 5; z++)
          oval(
            ctx,
            px + rand() * 16 - 8,
            py + rand() * 10 - 5,
            1.5 + rand() * 3.5,
            1 + rand() * 1.8,
            ['#3a655c8a', '#34585470', '#7482647a', '#97a1784a'][j % 4],
            rand() * 2 - 1,
          );
      } else {
        const w = rand() ** 3 * 9 + 1.2;
        stone(ctx, px, py + 1, w, w * 0.55, '#34495368');
        stone(ctx, px, py, w, w * 0.45, j % 4 ? '#b8ae9c7e' : '#7a83869c');
      }
    }
}
// A separate river ribbon, including both low banks, with a gap in the blockers under the deck.
const brook = createCanvas(960, 3200),
  water = brook.getContext('2d');
water.scale(2, 2);
water.translate(-1620, 0);
const banks = [];
for (let y = 0; y <= H; y++) banks.push([riverX(y), riverR(y) + Math.sin(y / 8) * 2.5 + rand() * 2]);
for (const [offset, fill] of [
  [18, '#253e41aa'],
  [13, '#44554a'],
  [9, '#5f6460'],
  [4, '#283e46'],
  [0, '#29575c'],
  [-6, '#397978'],
  [-11, '#36757a'],
  [-21, '#306877'],
]) {
  water.beginPath();
  for (let y = 0; y <= H; y++) water.lineTo(banks[y][0] - banks[y][1] - offset, y);
  for (let y = H; y >= 0; y--) water.lineTo(banks[y][0] + banks[y][1] + offset, y);
  water.closePath();
  water.fillStyle = fill;
  water.fill();
}
for (let i = 0; i < 4650; i++) {
  const y = rand() * H,
    s = rand() < 0.5 ? -1 : 1,
    dx = riverR(y),
    x = riverX(y);
  if (i % 3 === 0) {
    const w = 1 + rand() ** 2 * 8;
    stone(
      water,
      x + s * (dx + rand() * 19),
      y,
      w,
      w * 0.59,
      ['#63786b', '#465d57', '#3d5b50', '#233f44', '#657467'][i % 5],
    );
  } else {
    const edge = i % 4 === 0;
    oval(
      water,
      x + s * (edge ? dx - 6 : rand() * (dx - 10)),
      y,
      1 + rand() ** 2 * 9,
      rand() * 1.6 + 0.3,
      edge ? '#9acbb8a6' : i % 2 ? '#9bcbb82e' : '#1e435a38',
      -0.3 * rand(),
    );
  }
}
// Soft reflected canopy patches, shallow pebble bars and little leaf fans on the bank.
water.save();
water.globalCompositeOperation = 'source-atop';
for (let j = 0; j < 120; j++) {
  const y = rand() * H,
    x = riverX(y) + rand() * 100 - 50;
  const g = water.createRadialGradient(x, y, 0, x, y, 24 + rand() * 58);
  g.addColorStop(0, j % 3 ? '#16395554' : '#90b69a47');
  g.addColorStop(1, '#34667600');
  water.fillStyle = g;
  water.fillRect(x - 85, y - 85, 170, 170);
}
water.restore();
for (let j = 0; j < 130; j++) {
  const y = rand() * H,
    dir = j % 2 ? 1 : -1,
    x = riverX(y) + dir * (riverR(y) + 12 + rand() * 7);
  for (let b = 0; b < 10; b++) {
    const u = x + rand() * 20 - 10,
      v = y + rand() * 16 - 8;
    const tilt = rand() * 2.5 - 1.25;
    oval(water, u, v + 1, 5.4, 2.6, '#173f43aa', tilt);
    oval(water, u, v, 5, 2.2, ['#2d5652', '#3d695c', '#417161', '#668570'][b % 4], tilt);
  }
  if (j % 3 === 0) {
    const a = x - dir * (25 + rand() * 16),
      b = y + 4,
      r = 4 + rand() * 8;
    oval(water, a, b + 2, r + 4, r * 0.62 + 2, '#9ec5ba86');
    stone(water, a, b, r, r * 0.65, '#25434a');
    stone(water, a, b - 2, r * 0.9, r * 0.5, '#577072');
    oval(water, a - 2, b - 4, r * 0.56, 1.5, '#9fa98d77', -0.21);
  }
}
const banksHit = [];
for (let y = 0; y < H; y += 16) {
  if (y >= 864 && y < 1024) continue;
  const a = riverX(y),
    b = riverX(y + 16);
  banksHit.push(
    rect(Math.round((a + b) / 2 - 1860), y + 8 - H, Math.ceil(2 * riverR(y + 8) + Math.abs(b - a) + 6), 16),
  );
}
register('brook', brook, [480, 3200], 1600, banksHit, 'water');
place('brook', 1860, 1600);
const bridge = createCanvas(760, 440);
bridge.getContext('2d').drawImage(await loadImage('sources/bridge.png'), 10, 155, 1588, 626, 0, 0, 760, 440);
clean(bridge);
register('bridge', bridge, [380, 410], 220, [rect(0, -186, 360, 26), rect(0, -4, 360, 26)], 'deck');
place('bridge', 1860, 1039);
for (let y = 0; y < 2; y++)
  for (let x = 0; x < 3; x++) {
    const file = 'ground-' + x + '-' + y;
    const tile = createCanvas(1600, 1600);
    tile.getContext('2d').drawImage(surface, x * 1600, y * 1600, 1600, 1600, 0, 0, 1600, 1600);
    await sharp(tile.toBuffer('image/png'))
      .removeAlpha()
      .png()
      .toFile(dest + file + '.png');
    manifest.tiles.push({
      id: file,
      file: file + '.png',
      x: x * 800,
      y: y * 800,
      cell: [1600, 1600],
      anchor: [0, 0],
      worldHeight: 800,
      worldWidth: 800,
      ...staticInfo,
      source,
    });
  }
save('meadow-01.layout.json', layout);
manifest.minimap = {
  id: 'minimap',
  file: 'minimap.png',
  cell: [960, 640],
  anchor: [0, 0],
  worldHeight: H,
  worldWidth: W,
  ...staticInfo,
  source: 'Downsampled from this map and its placement list without units, pins or HUD.',
};
manifest.candidateClearings = [
  [407, 606, 78],
  [1065, 280, 98],
  [1215, 1030, 112],
  [570, 1070, 102],
  [2160, 1160, 90],
];
save('manifest.json', manifest);
save(
  'routes.json',
  paths.map((p) => p.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)])),
);

const map = createCanvas(W, H);
const out = map.getContext('2d');
out.drawImage(surface, 0, 0, W, H);
const images = {};
for (const s of Object.values(defs)) images[s.id] = await loadImage(dest + s.file);
const order = { water: 0, deck: 1, depth: 2 };
const sorted = [...layout].sort((a, b) => order[defs[a.id].layer] - order[defs[b.id].layer] || a.y - b.y);
for (const item of sorted) {
  const s = defs[item.id];
  out.save();
  out.translate(item.x, item.y);
  if (item.flip) out.scale(-1, 1);
  if (s.shadow) {
    const [x, y] = s.shadow;
    out.drawImage(shadow, -x, -y, 2 * x, 2 * y);
  }
  const k = s.worldHeight / s.cell[1];
  out.drawImage(images[s.id], -s.anchor[0] * k, -s.anchor[1] * k, s.worldWidth, s.worldHeight);
  out.restore();
}
await sharp(map.toBuffer('image/png'))
  .resize(960)
  .png()
  .toFile(dest + 'minimap.png');
