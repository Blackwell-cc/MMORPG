import sharp from 'sharp';
import { copyFileSync, readFileSync } from 'node:fs';
export const root = '../../art/final/village-v69/',
  old = '../../art/final/meadow-v64/';
export const ref = JSON.parse(readFileSync('sources/reference.json'));
const source =
  'Blackwell-cc/MMORPG · v69 original ImageGen environment based on approved village direction v68. See coord/visual-handoff-v69.md.';
const still = { layout: 'row', frames: 1, frameMs: [0], faces: 'none', keys: {}, status: 'proposal', source };
const rect = (w, h, dx = 0, dy = 0) => ({ shape: 'rect', dx, dy, w, h });
const circle = (r, dx = 0, dy = 0) => ({ shape: 'circle', dx, dy, r });
const box = (w, h) => [rect(w, h, 0, -h / 2 + 6)];
const sprites = {},
  defs = {};
function put(s, label) {
  sprites[s.id] = s;
  defs[s.id] = { id: s.id, label, height: Math.round(s.worldHeight), colliders: s.colliders };
}
async function sheet(file, columns, rows, entries) {
  const {
    data,
    info: { width, height },
  } = await sharp('sources/' + file + '.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (const [
    index,
    [id, label, worldWidth, colliders, base = 0.94, shadowY = 21, layer = 'depth', ax = 0.5],
  ] of entries.entries()) {
    const row = Math.floor(index / columns),
      col = index % columns;
    const x0 = Math.round((col * width) / columns),
      x1 = Math.round(((col + 1) * width) / columns);
    const y0 = Math.round((row * height) / rows),
      y1 = Math.round(((row + 1) * height) / rows);
    let l = x1,
      t = y1,
      b = y0,
      r = x0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        if (data[4 * (y * width + x) + 3] < 70) continue;
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
    l = Math.max(x0, l - 2);
    r = Math.min(x1 - 1, r + 2);
    t = Math.max(y0, t - 2);
    b = Math.min(y1 - 1, b + 2);
    const w = r - l + 1,
      h = b - t + 1;
    await sharp(data, { raw: { width, height, channels: 4 } })
      .extract({ left: l, top: t, width: w, height: h })
      .png()
      .toFile(root + id + '.png');
    const spr = {
      id,
      file: id + '.png',
      cell: [w, h],
      anchor: [Math.round(w * ax), Math.round(h * base)],
      worldWidth,
      worldHeight: (worldWidth * h) / w,
      layer,
      colliders,
      ...still,
    };
    if (shadowY) spr.shadow = [Math.round(worldWidth * 0.55), shadowY];
    put(spr, label);
  }
}
export async function prepare() {
  await sheet('hall', 1, 2, [
    [
      'guild-hall',
      'กิลด์นักผจญภัย',
      805,
      [
        rect(742, 204, 0, -104),
        rect(284, 40, -231, -1),
        rect(284, 40, 231, -1),
        rect(42, 113, -171, 58),
        rect(42, 113, 171, 58),
      ],
      0.76,
      86,
    ],
    ['gate', 'ซุ้มประตู', 750, [rect(266, 91, -245, -34), rect(266, 91, 245, -34)], 0.975, 0],
  ]);
  await sheet('buildings', 2, 3, [
    ['forge', 'โรงตีเหล็ก', 621, box(553, 146), 0.955, 65],
    ['mill', 'โรงสี', 656, box(601, 138), 0.95, 64],
    ['inn', 'โรงเตี๊ยม', 664, box(561, 149), 0.96, 68],
    ['stable', 'คอกม้า', 602, box(535, 117), 0.96, 64],
    ['cottage', 'บ้านพัก', 435, box(368, 115), 0.949, 54],
    ['herbalist', 'ร้านสมุนไพร', 558, box(489, 119), 0.95, 52],
  ]);
  await sheet('props', 4, 4, [
    ['board', 'กระดานภารกิจ', 210, box(168, 30), 0.953],
    ['fruit', 'แผงผลไม้', 246, box(225, 69)],
    ['bread', 'แผงขนมปัง', 247, box(214, 69)],
    ['potions', 'แผงน้ำยา', 256, box(238, 70)],
    ['maple', 'ต้นเมเปิล', 355, [circle(49)], 0.875, 46],
    ['flowers', 'พุ่มดอกไม้', 130, [circle(31)], 0.85, 16],
    ['bench', 'ม้านั่ง', 164, box(138, 43)],
    ['lamp', 'โคมแขวน', 102, [circle(15)], 0.965, 13, 'depth', 0.46],
    ['fountain', 'น้ำพุ', 311, [rect(222, 132), rect(292, 78)], 0.77, 69],
    ['target', 'เป้าฝึก', 125, box(94, 39)],
    ['fence', 'ราวไม้', 176, box(168, 22), 0.938, 12],
    ['hay', 'ฟางและกล่อง', 183, box(158, 69), 0.884, 27],
    ['shelter', 'ศาลาพัก', 258, box(203, 67), 0.93, 42],
    ['wagon', 'รถขนของ', 198, box(139, 62), 0.9, 38],
    ['planter', 'สมุนไพร', 151, box(137, 42)],
    ['post', 'ป้ายทาง', 111, [circle(22)], 0.937, 17],
  ]);
  await sheet('accents', 3, 3, [
    ['oak', 'โอ๊ก', 402, [circle(53)], 0.867, 54],
    ['fir', 'สน', 233, [circle(32)], 0.883, 37],
    ['birch', 'เบิร์ช', 259, [circle(32)], 0.9, 39],
    [
      'pond',
      'บ่อโรงสี',
      640,
      [rect(544, 153, 0, 26), rect(397, 261, 0, 18), rect(245, 318, 0, 15)],
      0.55,
      0,
      'water',
    ],
    ['wall', 'กำแพงไม้', 300, box(300, 37), 0.97, 24],
    ['store', 'คลังสินค้า', 423, box(395, 111), 0.942, 45],
    ['horse', 'ม้า', 182, box(138, 42), 0.96, 23],
    ['bed', 'แปลงดอกไม้', 245, box(221, 47)],
    ['tent', 'เต็นท์พัก', 314, box(262, 88), 0.919, 41],
  ]);
  const meadow = JSON.parse(readFileSync(old + 'manifest.json'));
  for (const id of [
    'daisy',
    'iris',
    'rock',
    'fern',
    'copper',
    'bush',
    'stump',
    'log',
    'well',
    'prop-shadow',
  ]) {
    copyFileSync(old + id + '.png', root + id + '.png');
    if (id === 'prop-shadow') continue;
    const s = meadow.sprites[id];
    put({ ...s, source: 'Project v64 woodland · 601b9c4' }, id);
  }
  for (const [id, base, w, r] of [
    ['sapling', 'maple', 232, 32],
    ['grove', 'oak', 315, 45],
    ['lilac', 'flowers', 84, 0],
    ['pine', 'fir', 175, 23],
    ['small-home', 'cottage', 373, 0],
  ]) {
    const s = sprites[base];
    put(
      {
        ...s,
        id,
        worldWidth: w,
        worldHeight: (s.worldHeight * w) / s.worldWidth,
        shadow: s.shadow.map((a) => (a * w) / s.worldWidth),
        colliders: r ? [circle(r)] : id === 'small-home' ? box(305, 90) : [],
      },
      defs[base].label,
    );
  }
  for (const dir of ['n', 's', 'e', 'w']) {
    const h = dir === 'n' || dir === 's';
    put(
      { ...sprites.fern, id: 'edge-' + dir, colliders: [rect(h ? 126 : 82, h ? 82 : 126, 0, h ? -32 : 0)] },
      'ขอบป่า',
    );
  }
  const cast = {};
  for (const {
    id,
    rect: [left, top, width, height],
  } of ref.atlas.sprites) {
    await sharp('sources/cast.png')
      .extract({ left, top, width, height })
      .png()
      .toFile(root + id + '.png');
    cast[id] = {
      ...still,
      id,
      file: id + '.png',
      cell: [width, height],
      anchor: [width / 2, height],
      worldWidth: (width * 125) / height,
      worldHeight: 125,
      faces: 'right',
      source: 'Placement reference · project village cast v68 · 661a41f',
    };
  }
  return { sprites, defs, cast, shadow: meadow.shadow };
}
