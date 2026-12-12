// Render at one screen pixel per world unit. Test both light and dark edges in Chrome.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const embed = (path, type) => 'data:' + type + ';base64,' + readFileSync(path).toString('base64');
const names = {
  'guild-clerk': 'เจ้าหน้าที่กิลด์', 'gate-guard': 'ยามประตูเมือง', smith: 'ช่างตีเหล็ก',
  'potion-seller': 'แม่ค้าน้ำยา', healer: 'ผู้รักษา', merchant: 'พ่อค้า', traveler: 'นักเดินทาง', hunter: 'นักล่า',
};

export async function review(original, lite, src, out, evidence) {
  const pairs = Object.keys(names).map((id) => {
    const orig = original.cast[id], small = lite.cast[id];
    const { beforeBytes, afterBytes } = lite.mapping[orig.file];
    return {
      id, name: names[id], flip: original.actors.find((a) => a.sprite === id).flip,
      sides: [
        { ...orig, src: embed(src + orig.file, 'image/png'), size: beforeBytes, format: 'PNG' },
        { ...small, src: embed(out + small.file, 'image/webp'), size: afterBytes, format: 'WebP' },
      ],
    };
  });
  const font = (weight) => embed(new URL('../field-hud/prompt/Prompt-' + weight + '.ttf', import.meta.url), 'font/ttf');
  const crest = embed(new URL('../../art/final/quest-ui-v71/guild-crest.png', import.meta.url), 'image/png');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 928 }, deviceScaleFactor: 1 });
    await page.setContent('<style>body{margin:0}canvas{display:block}' +
      '@font-face{font-family:Prompt;src:url(' + font('Medium') + ');font-weight:500}' +
      '@font-face{font-family:Prompt;src:url(' + font('SemiBold') + ');font-weight:600}</style>' +
      '<canvas width="1366" height="928"></canvas>');
    const stats = await page.evaluate(async ({ pairs, crest, bytes }) => {
      const ctx = document.querySelector('canvas').getContext('2d');
      const text = (s, x, y, size, color, align = 'center', weight = 500) => {
        ctx.font = weight + ' ' + size + 'px Prompt';
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(s, x, y);
      };
      await Promise.all([500, 600].map((w) => document.fonts.load(w + ' 20px Prompt', 'หมู่บ้าน')));
      const gold = '#f2d293', ivory = '#ffeed2';
      ctx.fillStyle = '#102d29';
      ctx.fillRect(0, 0, 1366, 928);
      const crestImage = new Image();
      crestImage.src = crest;
      await crestImage.decode();
      ctx.drawImage(crestImage, 27, 18, 54, 54);
      text('ชาวหมู่บ้านนักผจญภัย', 94, 43, 27, ivory, 'left', 600);
      text('เทียบภาพสูง 125 พิกเซลบนพื้นสว่างและพื้นมืด', 95, 69, 16, gold, 'left');
      text('V74   /   รอตรวจ', 1334, 43, 20, gold, 'right', 600);
      text('ซ้าย  PNG เดิม     •     ขวา  WebP ย่อ', 1334, 69, 16, ivory, 'right');
      const stats = [];
      for (const [i, pair] of pairs.entries()) {
        const left = 28 + i % 4 * 332, top = 92 + Math.floor(i / 4) * 390;
        const center = left + 157;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(left, top, 314, 372, 12);
        ctx.clip();
        ctx.fillStyle = '#21443a';
        ctx.fillRect(left, top, 314, 372);
        ctx.fillStyle = '#f6e6c5';
        ctx.fillRect(left, top + 67, 314, 152);
        ctx.fillStyle = '#293133';
        ctx.fillRect(left, top + 219, 314, 153);
        ctx.fillStyle = '#ab966e55';
        ctx.fillRect(center, top + 41, 1, 331);
        text(pair.name, center, top + 29, 19, ivory, 'center', 600);
        const samples = [[], []];
        for (const [j, s] of pair.sides.entries()) {
          const x = left + 79 + 156 * j;
          text(s.format + '  ' + (s.size / 1000).toFixed(1) + ' KB', x, top + 54, 14, gold);
          const data = await (await fetch(s.src)).blob();
          const bitmap = await createImageBitmap(data, {
            resizeWidth: Math.round(s.worldWidth), resizeHeight: s.worldHeight, resizeQuality: 'high',
          });
          const k = s.worldHeight / s.cell[1];
          for (const row of [0, 1]) {
            const y = top + 205 + row * 152;
            ctx.save();
            ctx.translate(x, y);
            if (pair.flip) ctx.scale(-1, 1);
            ctx.drawImage(bitmap, -s.anchor[0] * k, -s.anchor[1] * k, s.worldWidth, s.worldHeight);
            ctx.restore();
            samples[row].push(ctx.getImageData(x - 42, y - 125, 84, 125).data);
          }
          bitmap.close();
        }
        ctx.restore();
        ctx.beginPath();
        ctx.roundRect(left + 0.5, top + 0.5, 313, 371, 12);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#bc9b63';
        ctx.stroke();
        const mae = samples.map(([source, small]) => {
          let absolute = 0;
          for (let p = 0; p < source.length; p++) if (p % 4 !== 3) absolute += Math.abs(source[p] - small[p]);
          return +(absolute / (84 * 125 * 3)).toFixed(3);
        });
        stats.push({ id: pair.id, flip: pair.flip, lightMAE: mae[0], darkMAE: mae[1] });
      }
      text('8 แบบ   •   45 ตำแหน่ง     /     ความสูงไฟล์ 250 พิกเซล', 28, 901, 17, ivory, 'left');
      text((bytes.before / 1e6).toFixed(2) + ' MB     →     ' + (bytes.after / 1e6).toFixed(2) +
        ' MB      •      ลดลง ' + bytes.savedPercent + '%', 1338, 901, 19, gold, 'right', 600);
      return stats;
    }, { pairs, crest, bytes: lite.bytes });
    await page.screenshot({ type: 'png', path: evidence + 'compare-125.png' });
    assert.equal(stats.length, pairs.length);
    return stats;
  } finally {
    await browser.close();
  }
}
