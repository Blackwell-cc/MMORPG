import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const sharp = require('sharp');
const { chromium } = require('playwright');
const path = (p) => new URL(p, import.meta.url);
const root = '../../art/final/guide-v77/';
const read = (p) => readFileSync(path(p));
const data = (bytes, type = 'image/png') => 'data:' + type + ';base64,' + bytes.toString('base64');
const spec = JSON.parse(read(root + 'manifest.json'));
const metrics = {};
assert.equal(spec.status, 'proposal');
for (const [id, w, h, ax, ay] of [['arrow', 128, 128, 64, 64], ['pin', 96, 112, 48, 112]]) {
  const s = spec.sprites[id];
  assert.deepEqual(s.cell, [w, h]);
  assert.deepEqual(s.anchor, [ax, ay]);
  assert.equal(s.status, 'proposal');
  const png = sharp(read(root + s.file));
  const m = await png.metadata();
  assert.deepEqual([m.format, m.width, m.height, m.hasAlpha], ['png', w, h, true]);
  const pixels = await png.raw().toBuffer();
  let weight = 0, xSum = 0, ySum = 0, radius = 0;
  let tip = [];
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = Math.floor(i / w), a = pixels[4 * i + 3];
    if (x === 0 || x === w - 1 || y === 0 || (id === 'arrow' && y === h - 1)) assert.equal(a, 0);
    if (!a) continue;
    weight += a;
    xSum += (x + 0.5) * a;
    ySum += (y + 0.5) * a;
    if (a >= 4) radius = Math.max(radius, Math.hypot(x + 0.5 - ax, y + 0.5 - ay));
    if (y === h - 1 && a >= 4) tip.push(x);
  }
  const center = [xSum / weight, ySum / weight].map((n) => +n.toFixed(2));
  assert(Math.abs(center[0] - ax) < 0.1);
  if (id === 'arrow') {
    assert(Math.abs(center[1] - ay) < 1.5);
    assert(radius < 64);
    metrics[id] = { cell: s.cell, anchor: s.anchor, alphaCentroid: center, radiusAtAlpha4: +radius.toFixed(2) };
  } else {
    assert(tip.length && tip[0] + tip.at(-1) === w - 1);
    metrics[id] = { cell: s.cell, anchor: s.anchor, alphaCentroid: center, bottomPixelsAtAlpha4: tip };
  }
}
const crop = async (p, left, top) => data(await sharp(read('../../art/final/' + p)).extract({ left, top, width: 944, height: 156 }).png().toBuffer());
const meadow = 'meadow-v64/ground/2-0.webp';
const images = {
  arrow: data(read(root + 'arrow.png')), pin: data(read(root + 'pin.png')),
  meadow: await crop(meadow, 740, 480), path: await crop(meadow, 950, 1110),
  town: await crop('village-v69/ground/4-1.webp', 8, 460),
};
const browser = await chromium.launch({ channel: 'chrome' });
mkdirSync(path('evidence/'), { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
  const font = (w) => data(read('../field-hud/prompt/Prompt-' + w + '.ttf'), 'font/ttf');
  await page.setContent('<style>body{margin:0}canvas{display:block}' +
    '@font-face{font-family:Prompt;src:url(' + font('Medium') + ');font-weight:500}' +
    '@font-face{font-family:Prompt;src:url(' + font('SemiBold') + ');font-weight:600}</style>' +
    '<canvas width="1366" height="768"></canvas>');
  const tested = await page.evaluate(async (images) => {
    const ctx = document.querySelector('canvas').getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const gold = '#eabe73', cream = '#fff0ca';
    const box = (x, y, w, h, r, fill, edge) => {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
      ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = edge; ctx.stroke();
    };
    const label = (s, x, y, size, color = cream, weight = 500, align = 'left') => {
      ctx.font = weight + ' ' + size + 'px Prompt';
      ctx.fillStyle = color; ctx.textAlign = align;
      ctx.fillText(s, x, y);
    };
    await Promise.all([500,600].map((w) => document.fonts.load(w + ' 20px Prompt', 'นำทาง')));
    const tex = {};
    await Promise.all(Object.entries(images).map(async ([id, src]) => {
      const image = new Image(); image.src = src; await image.decode(); tex[id] = image;
    }));
    const draw = (c, x, y, angle, r) => {
      c.save(); c.translate(x,y); c.rotate(angle * Math.PI / 180);
      c.drawImage(tex.arrow, -r / 2, -r / 2, r, r); c.restore();
    };
    ctx.fillStyle = '#102b26'; ctx.fillRect(0, 0, 1366, 768);
    label('เครื่องหมายนำทาง', 30, 58, 31, cream, 600);
    label('V77   /   รอตรวจ', 1336, 55, 20, gold, 600, 'right');
    label('ขนาดไฟล์ต้นฉบับ', 29, 119, 19, gold, 600);
    const cards = [
      [140,'ลูกศรนำทาง','128 × 128 พิกเซล','หมุนรอบจุดกึ่งกลาง','แสดง 36–44 พิกเซล'],
      [434,'หมุดหมายตรากิลด์','96 × 112 พิกเซล','ยึดที่ปลายกลางล่าง','แสดง 34 × 40 พิกเซล'],
    ];
    for (const [i,[y,name,file,anchor,display]] of cards.entries()) {
      box(29, y, 336, 267, 14, '#1b4137', '#987545');
      if (i === 0) ctx.drawImage(tex.arrow, 133, y + 10);
      else ctx.drawImage(tex.pin, 149, y + 18);
      label(name, 197, y+158, 22, cream, 600, 'center');
      label(file, 197, y+189, 16, gold, 500, 'center');
      label(anchor, 197, y+218, 16, cream, 500, 'center');
      label(display, 197, y+242, 16, cream, 500, 'center');
    }
    const rows = [['meadow','ทุ่งใบอ่อน',36],['path','ทางดิน',40],['town','ลานหินหมู่บ้าน',44]];
    for(const [i, [id,name,size]] of rows.entries()) {
      const y = 140 + i * 202;
      label(name, 394, y-16, 19, gold, 600);
      label('ลูกศร ' + size + ' พิกเซล      /      หมุด 34 × 40 พิกเซล', 1336, y-16, 16, cream, 500, 'right');
      ctx.save();
      box(394, y, 944, 156, 12, '#143730', '#e2b56b'); ctx.clip();
      ctx.drawImage(tex[id], 394, y);
      for (let n = 0; n < 8; n++) draw(ctx, 450 + 104 * n, y + 78, n * 45, size);
      ctx.drawImage(tex.pin, 1265, y + 58, 34, 40);
      ctx.restore();
    }
    label('ขนาดจริงที่จอ 1366 × 768    •    ไม่ใส่เงาหรือแสงเพิ่มจากไฟล์ต้นฉบับ', 1338, 739, 15, gold, 500, 'right');
    // Rotate offscreen at one-degree intervals and check the centre stays opaque.
    const tile = document.createElement('canvas'); tile.width = tile.height = 56;
    const c = tile.getContext('2d', {willReadFrequently:true});
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    const samples = [];
    for (const size of [36, 40, 44]) {
      let minimumCenterAlpha = 255;
      for(let n=0;n<360;n++){
        c.clearRect(0,0,56,56);
        draw(c,28,28,n,size);
        const d = c.getImageData(27,27,2,2).data;
        for (let k=3;k<d.length;k+=4)minimumCenterAlpha=Math.min(minimumCenterAlpha,d[k]);
      }
      samples.push({size, angles:360, minimumCenterAlpha});
    }
    return samples;
  }, images);
  assert(tested.every((s) => s.minimumCenterAlpha >= 250));
  writeFileSync(path('evidence/compare-1366.png'), await page.screenshot({ type: 'png' }));
  const report = { status: spec.status, viewport: [1366,768], dpr:1, metrics, rotations:tested };
  writeFileSync(path('evidence/checks.json'), JSON.stringify(report,null,2) + '\n');
  console.log(report);
} finally {
  await browser.close();
}
