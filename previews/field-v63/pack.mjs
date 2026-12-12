import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
const base = '../../art/final/';
const save = (path, v) => writeFileSync(base + path, JSON.stringify(v, null, 2) + '\n');
const proposal = {
  status: 'proposal',
  rights: 'Original project work for Blackwell-cc/MMORPG. Owner review pending. No third-party art pack.',
};
const staticPose = { layout: 'row', frames: 1, faces: 'none', frameMs: [0], keys: {}, ...proposal };
const poses = await loadImage('sources/poses.png'),
  idle = await loadImage(base + 'warrior-v8/idle.png');
const boxes = [
  [118, 20, 309, 476, 0.92, 0],
  [614, 59, 331, 430, 0.94, -5],
  [1116, 85, 321, 406, 0.94, -5],
  [66, 624, 413, 334, 0.94, 0],
  [550, 670, 441, 280, 0.918, 0],
  [1051, 692, 459, 260, 0.89, 0],
];
for (const [id, order, ms, keys] of [
  [
    'down',
    [-1, 0, 1, 2, 3, 4, 5],
    [60, 85, 95, 90, 85, 85, 100],
    { startMs: 0, kneelMs: 240, groundMs: 500, endMs: 600 },
  ],
  ['hold', [5], [0], { startMs: 0, holdUntilRespawn: true }],
  ['rise', [3, 2, 1, -1], [85, 110, 105, 100], { startMs: 0, standingMs: 300, endMs: 400 }],
]) {
  const sheet = createCanvas(424 * order.length, 512),
    c = sheet.getContext('2d');
  c.imageSmoothingQuality = 'high';
  order.forEach((index, i) => {
    if (index === -1) {
      c.drawImage(idle, i * 424 + 36, 0);
      return;
    }
    const [x, y, w, h, s, dx] = boxes[index];
    const W = Math.round(w * s),
      H = Math.round(h * s);
    c.drawImage(poses, x, y, w, h, 424 * i + 212 - Math.round(W / 2) + dx, 465 - H, W, H);
  });
  const dir = 'warrior-' + id + '-v63/';
  writeFileSync(base + dir + id + '.png', sheet.toBuffer('image/png'));
  save(dir + 'manifest.json', {
    id: 'warrior-' + id,
    file: id + '.png',
    cell: [424, 512],
    layout: 'row',
    frames: order.length,
    anchor: [212, 460],
    worldHeight: 144,
    faces: 'right',
    frameMs: ms,
    loopFrom: id === 'hold' ? 0 : null,
    keys,
    shadow: '../warrior-v8/shadow.png',
    source:
      'OpenAI ImageGen from the project Warrior v8 idle at 233379a, aligned and packed in previews/field-v63/pack.mjs. Standing endpoints reuse idle.png.',
    ...proposal,
  });
}
// A small embossed sprout repeats the shape of the approved meadow slime leaf.
const coin = createCanvas(384, 384),
  c = coin.getContext('2d');
c.scale(3, 3);
const ellipse = (x, y, w, h, fill, stroke, lw = 2) => {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
};
const metal = c.createLinearGradient(20, 25, 100, 85);
['#fff4ae', '#e8a438', '#ffdd70', '#b76720'].forEach((col, i) => metal.addColorStop(i / 3, col));
for (let i = 0; i < 3; i++) {
  const x = 54 + (i === 1 ? -4 : i * 2),
    y = 97 - i * 13;
  ellipse(x, y, 45, 20, '#9d531d', '#382320', 5);
  ellipse(x, y - 5, 44, 19, metal, '#623414', 3);
  for (let j = -3; j <= 3; j++) {
    c.fillStyle = '#9d581f';
    c.fillRect(x + 11 * j, y + Math.sqrt(1 - (j / 4) ** 2) * 17 - 4, 2, 6);
  }
}
c.translate(79, 62);
c.rotate(0.38);
ellipse(3, 3, 37, 46, '#984719', '#352224', 5);
ellipse(0, 0, 36, 45, metal, '#452825', 4);
ellipse(0, 0, 28, 36, '#ad5a1f', '#fff2ad', 3);
ellipse(0, 2, 26, 32, '#e9a433');
c.beginPath();
c.moveTo(1, 20);
c.lineTo(-2, 0);
c.bezierCurveTo(-23, 1, -17, -15, -20, -17);
c.quadraticCurveTo(-5, -18, 0, -5);
c.quadraticCurveTo(3, -18, 16, -22);
c.quadraticCurveTo(20, -2, 4, 0);
c.lineTo(6, 17);
c.closePath();
c.fillStyle = '#ffe690';
c.fill();
c.strokeStyle = '#824310';
c.lineWidth = 2.5;
c.stroke();
await sharp(coin.toBuffer('image/png'))
  .resize(128)
  .png()
  .toFile(base + 'coin-v63/coin.png');
save('coin-v63/manifest.json', {
  id: 'coin',
  file: 'coin.png',
  cell: [128, 128],
  anchor: [64, 128],
  worldHeight: 36,
  ...staticPose,
  source: 'Original Canvas artwork in previews/field-v63/pack.mjs. No external icon.',
});
