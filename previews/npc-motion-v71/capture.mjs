import { start } from './serve.mjs';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import assert from 'node:assert/strict';
const dir = fileURLToPath(new URL('.', import.meta.url)),
  server = start(0);
await once(server, 'listening');
const base = process.env.PREVIEW_URL || 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on('response', (r) => {
    if (!r.ok()) errors.push(r.url());
  });
  const snap = async (name) => {
    await p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))));
    });
    const image = await p.screenshot({ path: dir + 'evidence/' + name + '.jpg', quality: 94 });
    await sharp(image)
      .resize(870)
      .toFile(dir + 'dist/' + name + '.jpg');
  };
  const review = async () => {
    await p.waitForSelector('body[data-ready=true] #players canvas[data-draw]');
    const cards = p.locator('#players .panel');
    assert.equal(await cards.count(), 8);
    assert(await p.locator('#walk').isHidden());
    const first = await p.locator('main canvas').first().getAttribute('data-draw');
    await p.waitForFunction((v) => document.querySelector('main canvas').dataset.draw !== v, first);
    await p.click('#pause');
    await snap('motion-1366');
    await cards.first().click();
    await p.click('#next');
    let index = await p.innerText('#frame');
    await p.keyboard.press('ArrowLeft');
    assert.notEqual(await p.innerText('#frame'), index);
    await p.keyboard.press('Escape');
    await p.click('#still');
    await p.waitForFunction(() =>
      Array.from(document.querySelectorAll('main canvas')).every((c) => c.dataset.draw.startsWith('0-')),
    );
    for (const i of [0, 2]) {
      await cards.nth(i).click();
      await p.waitForFunction(
        (i) => document.querySelector('dialog canvas').dataset.draw.endsWith(i),
        ['guild-clerk', 'smith', 'potion-seller'][i],
      );
      await p.keyboard.press('Escape');
    }
    await p.click('#still');
    await p.click('#size');
    await snap('real-scale');
    await p.click('#size');
    await p.click('#slow');
    await p.click('#pause');
    await p.setViewportSize({ width: 1920, height: 1080 });
    await snap('motion');
    const f = p.frameLocator('iframe');
    await p.locator('.tabs button').nth(1).click();
    await f.locator('#dialog').waitFor();
    await f.locator('#next').click();
    await f.locator('button[data-view=board]').click();
    await f.locator('#board').waitFor();
    await p.locator('.tabs button').nth(2).click();
    await f.locator('#change').click();
    await f.locator('#travelDemo').click();
    await f.locator('#arrive').click();
    await f.locator('body[data-phase=arrived]').waitFor();
    await p.locator('.tabs button').first().click();
    for (const width of [844, 390, 320]) {
      await p.setViewportSize({ width, height: 760 });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    console.log(
      'PASS team offline gallery, sheet selection, individual frame controls, UI tabs and interactions',
    );
  };
  await p.goto(new URL('dist/Team-v71.html', import.meta.url).href);
  await review();
  await p.setViewportSize({ width: 1920, height: 1080 });
  await p.goto(base + '/review');
  await p.waitForSelector('body[data-ready=true] #players canvas[data-draw]');
  assert(await p.locator('#walk').isVisible());
  await p.goto(new URL(await p.getAttribute('#walk', 'href'), base).href);
  const wait = async (view) =>
    p.waitForFunction((v) => document.body.dataset.view === v && document.body.dataset.pending === '0', view);
  await wait('field');
  const before = await p.locator('#world').screenshot();
  await snap('guild');
  await p.waitForTimeout(360);
  assert(
    !before.equals(await p.locator('#world').screenshot()),
    'World should animate while the player stands still',
  );
  const map = JSON.parse(readFileSync('../../art/final/village-v69/manifest.json'));
  for (const id of ['market', 'gate', 'range', 'garden']) {
    await p.keyboard.press('m');
    await wait('atlas');
    const a = map.landmarks.find((l) => l.id === id),
      box = await p.locator('#atlas').boundingBox();
    await p.mouse.click(box.x + (box.width * a.x) / 7680, box.y + (box.height * (a.y + 168)) / 4320);
    await wait('field');
    await snap(id);
  }
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.keyboard.down('d');
  await p.waitForTimeout(470);
  await p.keyboard.up('d');
  await wait('field');
  await snap('walk-1366');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(base + '/review');
  await p.waitForSelector('body[data-ready=true] #players canvas[data-draw]');
  assert.equal(await p.innerText('#pause'), 'เล่นต่อ');
  assert.deepEqual(errors, []);
  console.log('PASS live village animation, M, walking, 1920 and 1366');
} finally {
  await browser.close();
  server.close();
}
