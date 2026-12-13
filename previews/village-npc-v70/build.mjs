import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { old, out, village, regions } from './reference.mjs';
import { createCanvas } from '@napi-rs/canvas';
import assert from 'node:assert/strict';
mkdirSync('dist', { recursive: true });
mkdirSync('evidence', { recursive: true });
// Polygons are in doubled portrait coordinates. Transfer only the expression, excluding gear, silhouette and collar.
const coords = [
  [
    [147, 200],
    [192, 166],
    [219, 173],
    [250, 154],
    [272, 118],
    [302, 153],
    [314, 187],
    [306, 249],
    [303, 271],
    [264, 301],
    [239, 307],
    [213, 302],
    [156, 275],
  ],
  [
    [504, 150],
    [519, 139],
    [568, 125],
    [607, 133],
    [637, 130],
    [651, 121],
    [680, 158],
    [670, 211],
    [661, 222],
    [643, 227],
    [628, 238],
    [596, 230],
    [560, 243],
    [535, 243],
    [505, 232],
    [498, 209],
  ],
  [
    [864, 171],
    [898, 132],
    [913, 166],
    [938, 180],
    [951, 177],
    [969, 158],
    [1011, 186],
    [1033, 221],
    [1030, 255],
    [1000, 287],
    [950, 306],
    [900, 297],
    [874, 273],
    [871, 232],
  ],
  [
    [1283, 174],
    [1354, 156],
    [1391, 154],
    [1423, 155],
    [1443, 159],
    [1442, 209],
    [1434, 268],
    [1401, 293],
    [1368, 300],
    [1311, 284],
    [1300, 253],
    [1287, 230],
  ],
  [
    [145, 598],
    [174, 564],
    [212, 533],
    [239, 542],
    [255, 503],
    [289, 535],
    [301, 566],
    [289, 620],
    [285, 663],
    [256, 683],
    [215, 682],
    [156, 663],
  ],
  [
    [521, 584],
    [567, 558],
    [605, 552],
    [639, 546],
    [660, 516],
    [679, 533],
    [687, 568],
    [679, 637],
    [677, 653],
    [648, 680],
    [620, 687],
    [584, 680],
    [541, 656],
    [539, 627],
  ],
  [
    [923, 592],
    [953, 511],
    [985, 529],
    [998, 512],
    [1043, 507],
    [1080, 531],
    [1078, 599],
    [1062, 655],
    [1023, 682],
    [971, 676],
    [922, 638],
  ],
  [
    [1299, 580],
    [1320, 533],
    [1371, 518],
    [1418, 506],
    [1459, 548],
    [1459, 592],
    [1441, 648],
    [1414, 679],
    [1365, 681],
    [1314, 665],
    [1303, 636],
  ],
];
const descriptions = [
  ['เจ้าหน้าที่กิลด์', 'ยิ้มต้อนรับ', 'warm welcome'],
  ['ช่างตีเหล็ก', 'เลิกคิ้วอย่างมั่นใจ', 'knowing look'],
  ['แม่ค้าน้ำยา', 'ขยิบตาขี้เล่น', 'playful wink'],
  ['ยามประตู', 'คิ้วเข้ม เคร่งขรึม', 'stern watch'],
  ['ผู้รักษา', 'หลับตายิ้มอ่อน', 'gentle smile'],
  ['พ่อค้า', 'ยิ้มกว้างเห็นฟัน', 'broad grin'],
  ['นักเดินทาง', 'ตาโต สงสัย', 'curious surprise'],
  ['นักล่า', 'หรี่ตาเพ่งมอง', 'focused stare'],
];
const img = await sharp('sources/expressions.png')
  .resize(1536, 768, { fit: 'fill' })
  .ensureAlpha()
  .raw()
  .toBuffer();
const source =
  'Blackwell-cc/MMORPG · v68 cast 661a41f, v69 sprites 11142cb, expression edits via OpenAI ImageGen, masked onto original sprites.';
const manifest = {
  status: 'proposal',
  source,
  map: 'village-01',
  baseCommit: '11142cb4761a9fe7584d2feac5e5a820cb729136',
  cast: {},
};
const audit = [],
  heads = [],
  full = [];
for (const [i, { id, ...region }] of regions.entries()) {
  const base = village.cast[id],
    [width, height] = base.cell;
  const { data: original, info } = await sharp(old + base.file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(info.width, width);
  assert.equal(info.height, height);
  const output = Buffer.from(original);
  const ctx = createCanvas(384, 384).getContext('2d');
  const gx = (i % 4) * 384,
    gy = Math.floor(i / 4) * 384;
  ctx.moveTo(coords[i][0][0] - gx, coords[i][0][1] - gy);
  for (const [x, y] of coords[i].slice(1)) ctx.lineTo(x - gx, y - gy);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();
  const mask = await sharp(ctx.canvas.toBuffer('image/png'))
    .extractChannel(3)
    .blur(2.2)
    .resize(192, 192)
    .raw()
    .toBuffer();
  const layer = await sharp(img, { raw: { width: 1536, height: 768, channels: 4 } })
    .extract({ left: gx, top: gy, width: 384, height: 384 })
    .resize(192)
    .raw()
    .toBuffer();
  let changed = 0,
    minimum = height,
    maximum = 0;
  for (let y = 0; y < 192; y++)
    for (let x = 0; x < 192; x++) {
      const p = 192 * y + x,
        q = (x + region.left + width * (y + region.top)) * 4;
      const a = mask[p] / 255;
      if (a <= 0.01 || original[q + 3] < 210 || layer[p * 4 + 3] < 210) continue;
      for (let k = 0; k < 3; k++)
        output[q + k] = Math.round(layer[p * 4 + k] * a + original[q + k] * (1 - a));
      if (output.readUInt32LE(q) !== original.readUInt32LE(q)) {
        changed++;
        minimum = Math.min(minimum, y + region.top);
        maximum = Math.max(maximum, y + region.top);
      }
    }
  const file = out + base.file;
  await sharp(output, { raw: { width, height, channels: 4 } })
    .png()
    .toFile(file);
  const verify = await sharp(file).raw().toBuffer();
  for (let p = 0; p < original.length; p += 4) assert.equal(verify[p + 3], original[p + 3]);
  assert.deepEqual(verify.subarray(width * 4 * 200), original.subarray(width * 4 * 200));
  assert(changed > 800 && maximum < 200);
  const [label, description, key] = descriptions[i];
  const worldHeight = base.worldHeight;
  manifest.cast[id] = {
    ...base,
    source,
    status: 'proposal',
    faces: id === 'potion-seller' ? 'left' : 'right',
    label,
    description,
    expression: key,
  };
  audit.push({
    id,
    changed,
    changedRows: [minimum, maximum],
    alphaIdentical: true,
    rows200OnwardIdentical: true,
    placements: village.actors.filter((a) => a.sprite === id).length,
  });
  heads.push({
    input: await sharp(file).extract(region).resize(310).png().toBuffer(),
    left: (i % 4) * 310,
    top: Math.floor(i / 4) * 310,
  });
  full.push({
    input: await sharp(file).resize({ height: worldHeight }).png().toBuffer(),
    left: i * 123 + 15,
    top: 12,
  });
}
for (const [list, name, w, h] of [
  [heads, 'faces', 1240, 620],
  [full, 'size', 984, 157],
]) {
  await sharp({ create: { width: w, height: h, channels: 3, background: '#e0c49b' } })
    .composite(list)
    .png()
    .toFile('dist/' + name + '.png');
}
writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
writeFileSync('evidence/audit.json', JSON.stringify(audit, null, 2) + '\n');
console.table(audit);
