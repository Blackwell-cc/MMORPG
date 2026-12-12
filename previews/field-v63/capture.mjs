import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import './build.mjs';
const b = await chromium.launch({ channel: 'chrome' });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1220 }, reducedMotion: 'reduce' });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(String(e));
    console.error(e);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.goto(process.env.PREVIEW_URL || pathToFileURL(resolve('dist/index.html')).href);
  await p.waitForSelector('body[data-ready="true"]', { timeout: 15000 });
  const click = (mode) => p.click('button[data-scene="' + mode + '"]');
  const settle = () =>
    p.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))),
    );
  const seek = async (ms) => {
    await p.locator('#seek').evaluate((e, m) => {
      e.value = m;
      e.dispatchEvent(new Event('input'));
    }, ms);
    await settle();
  };
  mkdirSync('evidence', { recursive: true });
  async function snap(name) {
    await settle();
    const bytes = Buffer.from(
      await p.locator('canvas').evaluate((c) => c.toDataURL('image/jpeg', 0.945).split(',')[1]),
      'base64',
    );
    const meta = await sharp(bytes).metadata();
    assert.equal(meta.width, 1920);
    assert.equal(meta.height, 1080);
    if (name) writeFileSync('evidence/' + name + '.jpg', bytes);
    return bytes;
  }
  for (const mode of ['field', 'bridge', 'map', 'group', 'fall', 'spawn']) {
    await click(mode);
    if (mode === 'fall') await seek(720);
    if (mode === 'spawn') await seek(160);
    await snap(mode);
    if (mode === 'map') {
      await p.click('#hit');
      await snap('collision');
      await p.click('#hit');
      await p.click('#bare');
      await snap('floor');
      await p.click('#bare');
    }
  }
  await p.click('#calm');
  const calm = await snap();
  await p.click('#calm');
  assert(!(await snap()).equals(calm));
  await click('bridge');
  await seek(180);
  await snap('click');
  await click('fall');
  const strip = [];
  for (const [i, t] of [0, 65, 146, 241, 331, 416, 501, 2999, 3000, 3086, 3196, 3300].entries()) {
    await seek(t);
    const buf = await snap();
    strip.push({
      input: await sharp(buf)
        .extract({ left: t < 3000 ? 595 : 795, top: t < 3000 ? 340 : 232, width: 330, height: 330 })
        .resize(248)
        .png()
        .toBuffer(),
      left: (i % 6) * 248,
      top: Math.floor(i / 6) * 248,
    });
  }
  await sharp({ create: { width: 1488, height: 496, channels: 3, background: '#10232a' } })
    .composite(strip)
    .jpeg({ quality: 94 })
    .toFile('evidence/poses.jpg');
  await click('run');
  const run = [];
  for (let i = 0; i < 8; i++) {
    const t = 10 + i * 150;
    await seek(t);
    const a = await snap();
    run.push({
      input: await sharp(a)
        .extract({ left: Math.round(960 + (-330 + t * 0.22) * 1.35 - 95), top: 343, width: 190, height: 220 })
        .png()
        .toBuffer(),
      left: i * 190,
      top: 0,
    });
  }
  await sharp({ create: { width: 1520, height: 220, channels: 3, background: '#10232a' } })
    .composite(run)
    .jpeg({ quality: 94 })
    .toFile('evidence/stride.jpg');
  await p.click('#play');
  await p.waitForTimeout(1310);
  await p.click('#play');
  assert.notEqual(await p.inputValue('#seek'), '1060');
  await click('field');
  const a = await snap();
  await p.locator('canvas').click({ position: { x: 640, y: 350 } });
  assert(!(await snap()).equals(a));
  await p.waitForTimeout(750);
  const after = await snap();
  const crop = async (buf) =>
    sharp(buf).extract({ left: 565, top: 265, width: 150, height: 170 }).raw().toBuffer();
  const beforePixels = await crop(a),
    afterPixels = await crop(after);
  const diff = beforePixels.reduce((v, b, i) => v + Math.abs(b - afterPixels[i]), 0) / beforePixels.length;
  console.log('marker restore mean difference', diff);
  assert(diff < 1);
  await p.setViewportSize({ width: 1366, height: 768 });
  await settle();
  const box = await p.locator('canvas').boundingBox();
  console.log('1366 view', box);
  assert(box.x >= -1 && box.y >= 0 && box.y + box.height <= 768 && box.width <= 1367);
  await p.screenshot({ path: 'evidence/review-1366.jpg', quality: 92 });
  await p.mouse.move(570, 350);
  await p.mouse.down();
  await p.mouse.move(440, 305, { steps: 5 });
  await p.mouse.up();
  assert(!(await snap()).equals(a));
  assert.deepEqual(errors, []);
  console.log('PASS: offline demo, captures, poses, run playback, reduced motion, markers, pan and resize');
} finally {
  await b.close();
}
