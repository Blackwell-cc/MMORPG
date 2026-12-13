import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { start } from './serve.mjs';
import { landmarks } from './world.mjs';
mkdirSync('dist', { recursive: true });
const server = start(0);
const b = await chromium.launch({ channel: 'chrome' });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  p.on('pageerror', (e) => {
    console.error(e);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('response', (r) => {
    if (!r.ok()) errors.push(r.url());
  });
  await p.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:' + server.address().port + '/');
  const settle = async (mode) => {
    await p.waitForFunction(
      (m) => document.body.dataset.view === m && document.body.dataset.pending === '0',
      mode,
      { timeout: 12000 },
    );
    await p.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))),
    );
    assert(!(await p.getAttribute('body', 'data-error')));
  };
  async function save(name) {
    const data = await p.screenshot({ path: 'evidence/' + name + '.jpg', quality: 94 });
    await sharp(data)
      .resize(940)
      .toFile('dist/' + name + '.jpg');
  }
  const camera = async () => (await p.getAttribute('body', 'data-camera')).split(',').map(Number);
  const coords = async () => (await p.locator('#coord').textContent()).match(/\d+/g).map(Number);
  const move = async (key, ms) => {
    await p.keyboard.down(key);
    await p.waitForTimeout(ms);
    await p.keyboard.up(key);
    await settle('field');
  };
  const select = async (a) => {
    if ((await p.getAttribute('body', 'data-view')) !== 'atlas') {
      await p.keyboard.press('m');
      await settle('atlas');
    }
    const box = await p.locator('#atlas').boundingBox();
    await p.mouse.click(box.x + (box.width * a.x) / 7680, box.y + (box.height * (a.y / 4 + 42)) / 1080);
    await settle('field');
    assert.deepEqual(await coords(), [a.x, a.y], a.id);
  };
  await settle('atlas');
  await save('overview');
  await p.click('#go');
  await settle('field');
  await save('glade');
  assert.deepEqual(await camera(), [2880, 1620, 1920, 1080]);
  await move('d', 1050);
  const [x, y, w, h] = await camera(),
    [px, py] = await coords();
  assert.equal(x, px - 960);
  assert.equal(y, py - 540);
  assert(w === 1920 && h === 1080 && px > 3950);
  for (const a of landmarks) {
    await select(a);
    if (['shrine', 'cave', 'city', 'bridge', 'camp', 'well', 'north', 'ruins'].includes(a.id)) await save(a.id);
    if (a.id === 'bridge') {
      await p.keyboard.press('c');
      await save('collision');
      await p.keyboard.press('c');
      await move('d', 1500);
      assert((await coords())[0] > 4700);
    }
    console.log(a.id, await coords(), await camera(), await p.getAttribute('body', 'data-tiles'));
  }
  await p.keyboard.press('m');
  await settle('atlas');
  const view = await p.locator('#atlas').boundingBox();
  await p.mouse.click(view.x + (view.width * 3060) / 7680, view.y + (view.height * 1310) / 4320);
  await settle('field');
  await save('sanctuary');
  await p.setViewportSize({ width: 1366, height: 768 });
  await select(landmarks[1]);
  await save('shrine-1366');
  assert.deepEqual((await camera()).slice(2), [1366, 768]);
  await p.keyboard.press('h');
  await move('ArrowRight', 600);
  assert((await coords())[0] > 2490);
  await p.keyboard.press('h');
  await p.setViewportSize({ width: 844, height: 390 });
  await select(landmarks[0]);
  await p.mouse.move(270, 230);
  await p.mouse.down();
  await p.mouse.move(390, 230, { steps: 5 });
  await p.waitForTimeout(660);
  await p.mouse.up();
  assert((await coords())[0] > 3880);
  await save('compact');
  assert.deepEqual(errors, []);
  console.log('PASS browser navigation, scale, camera, input, HUD, errors');
} finally {
  await b.close();
  server.close();
}
