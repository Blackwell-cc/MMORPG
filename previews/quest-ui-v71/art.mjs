import { createCanvas, loadImage } from '@napi-rs/canvas';
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
const root = '../../art/final/quest-ui-v71/';
mkdirSync(root, { recursive: true });
const source =
  'Blackwell-cc/MMORPG · v71 original vector artwork and illustrated guild motifs via OpenAI ImageGen using v69 guild hall reference.';
const sprites = {};
function save(id, label, c, slice, content, extra = {}) {
  const { width: w, height: h } = c;
  const file = id + '.png';
  writeFileSync(root + file, c.toBuffer('image/png'));
  const s = (sprites[id] = {
    id,
    label,
    file,
    cell: [w, h],
    anchor: [0, 0],
    frames: 1,
    layout: 'row',
    worldWidth: w / 2,
    worldHeight: h / 2,
    faces: 'none',
    frameMs: [0],
    keys: {},
    status: 'proposal',
    source,
    ...extra,
  });
  if (slice) {
    const [left, top, right, bottom] = slice;
    s.nineSlice = { left, top, right, bottom };
  }
  if (content) s.contentInsets = content;
}
const icons = {};
const src = sharp('sources/guild-emblems.png');
const { width: iw, height: ih } = await src.metadata();
const art = [
  ['guild-crest', 'ตรากิลด์', 96],
  ['notice', 'ใบประกาศ', 80],
  ['stamp', 'ตราประทับสำเร็จ', 64],
  ['corner', 'ประดับมุม', 86],
  ['ledger', 'สมุดกิลด์', 88],
  ['close', 'ปิด', 64],
];
for (const [i, [id, label, size]] of art.entries()) {
  const x = Math.round(((i % 3) * iw) / 3),
    y = Math.round((Math.floor(i / 3) * ih) / 2);
  const crop = {
    left: x,
    top: y,
    width: Math.round((((i % 3) + 1) * iw) / 3) - x,
    height: Math.round(((Math.floor(i / 3) + 1) * ih) / 2) - y,
  };
  const sample = await src.clone().extract(crop).ensureAlpha().raw().toBuffer();
  let l = crop.width,
    t = crop.height,
    r = 0,
    b = 0;
  for (let k = 0; k < sample.length; k += 4) {
    if (sample[k + 3] < 64) continue;
    const u = (k >> 2) % crop.width,
      v = Math.floor((k >> 2) / crop.width);
    l = Math.min(l, u);
    t = Math.min(t, v);
    r = Math.max(r, u);
    b = Math.max(b, v);
  }
  const picture = await sharp(sample, { raw: { width: crop.width, height: crop.height, channels: 4 } })
    .extract({ left: l, top: t, width: r - l + 1, height: b - t + 1 })
    .resize(size - 2, size - 2, { fit: 'contain', background: '#00000000' })
    .png()
    .toBuffer();
  const c = createCanvas(size, size);
  c.getContext('2d').drawImage(await loadImage(picture), 1, 1);
  icons[id] = c;
  save(id, label, c, null, null);
}
function layer(w, h, draw) {
  const c = createCanvas(w, h),
    g = c.getContext('2d');
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const grad = (palette, hor = false) => {
    if (typeof palette === 'string') return palette;
    const f = g.createLinearGradient(0, 0, hor ? w : 0, hor ? 0 : h);
    palette.forEach((s, i) => f.addColorStop(i / (palette.length - 1), s));
    return f;
  };
  const box = (a, r, palette) => {
    g.beginPath();
    g.roundRect(a, a, w - a * 2, h - a * 2, r);
    g.fillStyle = grad(palette);
    g.fill();
  };
  const zone = (x, y, width, height, r, palette) => {
    g.beginPath();
    g.roundRect(x, y, width, height, r);
    g.fillStyle = grad(palette);
    g.fill();
  };
  const line = (x1, y1, x2, y2, color, width) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokeStyle = grad(color);
    g.lineWidth = width;
    g.stroke();
  };
  const mark = (x, y, size, palette) => {
    g.save();
    g.translate(x, y);
    g.rotate(Math.PI / 4);
    g.fillStyle = grad(palette);
    g.fillRect(-size / 2, -size / 2, size, size);
    g.restore();
  };
  const grain = (value = 8) => {
    const data = g.getImageData(0, 0, w, h);
    let n = 728753;
    for (let j = 0; j < data.data.length; j += 4) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      const d = (n / 4294967296 - 0.5) * value;
      for (let k = 0; k < 3; k++) data.data[j + k] += d;
    }
    g.putImageData(data, 0, 0);
  };
  const edge = (r = 32) => {
    box(0, r, '#241a12');
    box(4, r - 4, ['#fff3bc', '#e9c07e', '#cea458', '#8d582c']);
    box(7, r - 7, ['#d19f50', '#f1d089', '#ae793e', '#d6a358']);
    box(11, r - 11, '#634428');
    box(13, r - 13, ['#f7df98', '#9b682f', '#d2a35c']);
  };
  const metal = (x, y, s, dx = 1, dy = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(dx, dy);
    g.drawImage(icons.corner, 0, 0, s, s);
    g.restore();
  };
  const pin = (x, y, r) => {
    for (const [d, clr] of [
      [0, '#452f1c'],
      [2, '#ecd294'],
      [4, '#986332'],
    ]) {
      g.beginPath();
      g.arc(x, y, r - d, 0, Math.PI * 2);
      g.fillStyle = clr;
      g.fill();
    }
    g.fillStyle = '#fff6c2';
    g.beginPath();
    g.arc(x - 1, y - 2, 2, 0, Math.PI * 2);
    g.fill();
  };
  draw({ g, w, h, grad, box, line, zone, edge, grain, mark, pin, metal });
  return c;
}
const paper = ['#ead19c', '#ffedc9', '#fff2d5', '#f8e7bf', '#e8c98c'];
const forest = ['#30594a', '#20483e', '#173c36', '#122d2a', '#102826'];
const board = layer(1120, 640, ({ g, w, h, box, zone, edge, grain, line, metal, mark }) => {
  edge(34);
  box(15, 19, '#1e2017');
  box(18, 17, forest);
  zone(25, 111, w - 50, h - 204, 12, '#1c150f');
  zone(28, 114, w - 56, h - 210, 10, ['#fff3bb', '#cf9a4d', '#b98641', '#ffe4a3']);
  zone(31, 117, w - 62, h - 216, 8, paper);
  line(102, 32, w - 102, 32, '#9b966028', 2);
  line(53, 529, w - 53, 529, '#ad834c65', 1.5);
  for (const x of [45, w - 45]) mark(x, 529, 7, '#bc9158');
  for (const s of [1, -1]) {
    metal(s === 1 ? 5 : w - 5, 4, 80, s, 1);
    metal(s === 1 ? 6 : w - 6, h - 5, 79, s, -1);
  }
  grain();
});
save('quest-board', 'กระดานภารกิจ', board, [96, 120, 96, 116], [40, 136, 40, 120]);
const dialog = layer(1280, 340, ({ g, w, h, zone, edge, grain, box, line, mark, metal }) => {
  edge();
  box(15, 17, forest);
  zone(289, 16, w - 305, h - 32, 14, paper);
  line(290, 16, 290, h - 16, '#66401e', 9);
  line(290, 16, 290, h - 16, '#dfb46b', 5);
  line(292, 16, 292, h - 16, '#ffefc9', 1);
  zone(21, 22, 259, h - 44, 10, '#d6c27d');
  zone(23, 24, 255, h - 48, 9, ['#143128', '#2a5a45', '#427450', '#224938', '#132d26']);
  for (let i = 0; i < 2; i++) metal(5, i ? h - 5 : 5, 76, 1, i ? -1 : 1);
  for (const y of [25, h - 25]) {
    mark(290, y, 24, '#583a22');
    mark(290, y, 20, '#f5d28b');
    mark(290, y, 12, '#457155');
  }
  line(341, 97, w - 66, 97, '#c59b62', 2);
  for (const x of [335, w - 60]) mark(x, 97, 9, '#a67839');
  line(329, 219, w - 46, 219, '#b884403d', 2);
  grain();
});
save('dialog', 'กล่องบทพูด', dialog, [308, 110, 96, 128], [324, 28, 50, 30], {
  portraitWindow: [24, 25, 253, 290],
  portraitMode: 'clip to inset, anchor bottom centre',
});
const row = layer(1040, 120, ({ w, h, box, grain, pin, mark, line }) => {
  box(0, 16, '#835930');
  box(2, 14, '#efd198');
  box(4, 12, '#fff7dc');
  box(7, 10, ['#ffefc9', '#fff7df', '#faebc9']);
  line(12, 17, 12, h - 17, '#d7b479', 1.5);
  line(w - 12, 17, w - 12, h - 17, '#d7b479', 1.5);
  for (const x of [13, w - 13]) mark(x, h / 2, 8, '#b28651');
  grain(6);
});
save('quest-row', 'แถวภารกิจ', row, [42, 30, 42, 30], [30, 12, 30, 12]);
const tracker = layer(588, 150, ({ w, h, box, line, mark, grain }) => {
  box(0, 22, '#2e2017');
  box(4, 18, ['#ffeab0', '#be8644', '#724922']);
  box(9, 14, '#574229');
  box(12, 11, paper);
  line(31, 74, w - 35, 74, '#cfab6d', 1.5);
  mark(w - 27, 74, 7, '#b98848');
  grain(7);
});
save('tracker', 'ตัวติดตามภารกิจ', tracker, [44, 42, 44, 42], [26, 16, 26, 16]);
for (const [id, label, fill, edge] of [
  ['next', 'ปุ่มต่อไป', ['#fff0ae', '#ffdf86', '#efb756', '#ce8533'], '#71391b'],
  ['next-hover', 'ปุ่มเมื่อชี้', ['#fffdd4', '#ffe999', '#ffc756', '#e09935'], '#844d13'],
  ['next-pressed', 'ปุ่มเมื่อกด', ['#d48837', '#f1ba60', '#f8cf75'], '#743b16'],
]) {
  const c = layer(240, 80, ({ w, h, box, grain, line, mark }) => {
    box(0, 20, '#382311');
    box(4, 16, edge);
    box(8, 12, '#ffe895');
    box(11, 9, fill);
    line(21, 12, w - 21, 12, '#fff4bf', 2);
    for (const x of [19, w - 19]) mark(x, 40, 8, '#a96923');
    grain(6);
  });
  save(id, label, c, [30, 23, 30, 23], [32, 12, 32, 12]);
}
const E = layer(56, 56, ({ w, h, g, box, grain }) => {
  box(0, 12, '#2c1f16');
  box(3, 9, ['#fff0bd', '#cb944e', '#78471e']);
  box(6, 7, '#68451e');
  box(8, 6, ['#fff4cb', '#ffe4a0', '#dfb871']);
  grain(5);
});
save('key-e', 'กรอบปุ่ม E', E, null, [8, 7, 8, 9], { labelKey: 'E', renderTextSeparately: true });
const complete = layer(56, 56, ({ g }) => {
  g.beginPath();
  g.arc(28, 28, 26, 0, Math.PI * 2);
  g.fillStyle = '#554023';
  g.fill();
  g.beginPath();
  g.arc(28, 28, 24, 0, Math.PI * 2);
  g.fillStyle = '#deb45c';
  g.fill();
  g.beginPath();
  g.arc(28, 28, 21, 0, Math.PI * 2);
  g.fillStyle = '#236743';
  g.fill();
  g.beginPath();
  g.moveTo(15, 28);
  g.lineTo(24, 37);
  g.lineTo(40, 19);
  g.strokeStyle = '#fff5d1';
  g.lineWidth = 6;
  g.stroke();
});
save('check', 'ไอคอนสำเร็จ', complete, null, null);
const meta = {
  id: 'quest-ui-v71',
  status: 'proposal',
  scale: 2,
  source,
  units:
    'Integral native pixels. Insets are left,top,right,bottom. worldWidth and worldHeight in screen pixels at 100% UI scale.',
  sprites,
};
writeFileSync(root + 'manifest.json', JSON.stringify(meta, null, 2) + '\n');
