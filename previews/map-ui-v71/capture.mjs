import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
const dir = '../../art/final/map-ui-v71/';
mkdirSync('evidence', { recursive: true });
const report = { images: [], screens: [], checks: [] };
const m = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8'));
for (const item of [m, ...Object.values(m.sprites), ...Object.values(m.maps)]) {
  assert.equal(item.status, 'approved', item.file ?? 'map UI');
}
assert.equal(Object.values(m.sprites).filter((s) => s.role === 'legend').length, 4);
for (const s of Object.values(m.sprites)) {
  const f = dir + s.file;
  const meta = await sharp(f).metadata();
  assert.deepEqual([meta.width, meta.height], s.cell, s.id);
  assert.equal(meta.hasAlpha, true);
  const raw = await sharp(f).ensureAlpha().raw().toBuffer();
  assert(raw[3] < 25, s.id + ' transparent corner');
  if (s.nineSlice) {
    const { left, right, top, bottom } = s.nineSlice;
    assert(left + right < meta.width && top + bottom < meta.height);
  }
  report.images.push({ id: s.id, alpha: meta.hasAlpha, cell: s.cell });
}
for (const [id, s] of Object.entries(m.maps)) {
  const im = await sharp(dir + s.file).metadata();
  assert.equal(im.format, 'webp');
  assert.deepEqual([im.width, im.height], [1920, 1080]);
  assert(readFileSync(dir + s.file).length <= 8e5);
  const src = '../../art/final/' + s.source.split('/')[0] + '/minimap.png';
  const a = await sharp(src).removeAlpha().raw().toBuffer();
  const b = await sharp(dir + s.file)
    .removeAlpha()
    .raw()
    .toBuffer();
  assert.equal(a.length, b.length);
  let mse = 0;
  for (let i = 0; i < a.length; i++) mse += (a[i] - b[i]) ** 2;
  const psnr = 10 * Math.log10(255 ** 2 / (mse / a.length));
  report.images.push({
    id,
    cell: s.cell,
    bytes: s.bytes,
    ratio: +(s.bytes / s.sourceBytes).toFixed(3),
    psnr: +psnr.toFixed(2),
  });
}
const b = await chromium.launch({ channel: 'chrome' });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (r.url().startsWith('http')) errors.push(r.url());
  });
  const ready = async () => {
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode()));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
  };
  const shot = async (name) => {
    await ready();
    const img = await p.screenshot({ path: 'evidence/' + name + '.jpg', quality: 95 });
    await sharp(img)
      .resize(1010)
      .jpeg({ quality: 92 })
      .toFile('dist/' + name + '.jpg');
  };
  const check = async () => {
    await ready();
    const result = await p.evaluate(() => {
      const $ = (s) => document.querySelector(s),
        b = (n) => n.getBoundingClientRect(),
        port = b($('#port')),
        panel = b($('#panel'));
      const overflow = [],
        overlaps = [];
      const labels = [...document.querySelectorAll('.tag,.badge')].filter(
        (n) => n.getBoundingClientRect().width > 0 && getComputedStyle(n).visibility !== 'hidden',
      );
      const marks = [...document.querySelectorAll('.actor,.pin')];
      for (const [i, n] of labels.entries()) {
        const a = b(n);
        if (a.left < port.left || a.right > port.right || a.top < port.top || a.bottom > port.bottom)
          overflow.push(n.textContent);
        for (const other of [...labels.slice(i + 1), ...marks]) {
          const q = b(other);
          if (
            Math.min(a.right, q.right) > Math.max(a.left, q.left) + 1 &&
            Math.min(a.bottom, q.bottom) > Math.max(a.top, q.top) + 1
          )
            overlaps.push([n.textContent, other.textContent || other.alt || other.parentNode.dataset.id]);
        }
      }
      return {
        map: document.body.dataset.area,
        size: [innerWidth, innerHeight],
        mapPixels: [port.width, port.height],
        aspectError: Math.abs(port.width / port.height - 16 / 9),
        inside: panel.left >= 0 && panel.top >= 0 && panel.right <= innerWidth && panel.bottom <= innerHeight,
        places: document.querySelectorAll('.place').length,
        tagCount: labels.length,
        overflow,
        overlaps,
        slice: getComputedStyle($('#panel'), ':before').borderImageSlice,
        legend:
          b($('.legend')).right < b($('.actions')).left || b($('.legend')).bottom <= b($('.actions')).top,
      };
    });
    console.log(
      result.map,
      result.size,
      result.tagCount,
      result.overlaps,
      result.overflow,
      result.inside,
      result.legend,
    );
    report.screens.push(result);
  };
  await p.goto(new URL('dist/Map-v71.html', import.meta.url).href);
  await ready();
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [2560, 1080],
    [844, 390],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    const record = width === 1920 || width === 1366,
      suf = width === 1920 ? '' : '-' + width;
    await check();
    if (record) await shot('map' + suf);
    if (width === 390 || width === 844) await p.screenshot({ path: 'dist/m' + width + '.png' });
    await p.locator('#change').click();
    await check();
    if (record) await shot('town' + suf);
    await p.locator('#travelDemo').click();
    if (record) await shot('transfer' + suf);
    await p.locator('#arrive').click();
    assert.equal(await p.locator('#destination').textContent(), 'ทุ่งใบอ่อน');
    if (record) await shot('arrive' + suf);
    await p.keyboard.press('Escape');
    await p.locator('#change').click();
    await p.keyboard.press('t');
    assert.equal(await p.locator('#destination').textContent(), 'หมู่บ้านนักผจญภัย');
    if (record) await shot('transfer-town' + suf);
    await p.locator('#back').click();
    await p.keyboard.press('m');
    assert(await p.locator('#open').isVisible());
    await p.keyboard.press('m');
    await p.locator('#close').click();
    await p.locator('#open').click();
  }
  assert.deepEqual(errors, []);
  report.checks.push('No network, no browser errors. Map controls, travel, arrival, Esc, M and T passed.');
  for (const s of report.screens) {
    assert(s.aspectError < 0.001 && s.inside && s.legend);
    assert.equal(s.slice, '96 fill');
    assert.equal(s.places, 11);
    const compact = s.size[0] <= 650 || s.size[1] <= 500;
    assert.equal(s.tagCount, (compact ? 1 : 11) + (s.map === 'meadow-01' ? (compact ? 2 : 1) : 0));
    assert.equal(s.overlaps.length, 0);
    assert.equal(s.overflow.length, 0);
  }
  writeFileSync('evidence/report.json', JSON.stringify(report, null, 2) + '\n');
  console.log('PASS');
} finally {
  await b.close();
}
