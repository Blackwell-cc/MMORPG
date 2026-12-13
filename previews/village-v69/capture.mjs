import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { landmarks } from './world.mjs';
import { start } from './serve.mjs';
mkdirSync('dist', { recursive: true });
const server = start(0),
  b = await chromium.launch({ channel: 'chrome' });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on('response', (r) => {
    if (!r.ok()) errors.push(r.url());
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const wait = async (view = 'field', area = 'village') => {
    await p.waitForFunction(
      ([v, a]) =>
        document.body.dataset.view === v &&
        document.body.dataset.area === a &&
        document.body.dataset.pending === '0',
      [view, area],
      { timeout: 10000 },
    );
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
    );
    assert(!(await p.getAttribute('body', 'data-error')));
  };
  const camera = async () => (await p.getAttribute('body', 'data-camera')).split(',').map(Number);
  const point = async () => (await p.locator('#coord').textContent()).match(/\d+/g).map(Number);
  const snap = async (name) => {
    const image = await p.screenshot({ path: 'evidence/' + name + '.jpg', quality: 94 });
    await sharp(image)
      .resize(1000)
      .toFile('dist/' + name + '.jpg');
  };
  const key = async (k, ms = 0) => {
    if (!ms) await p.keyboard.press(k);
    else {
      await p.keyboard.down(k);
      await p.waitForTimeout(ms);
      await p.keyboard.up(k);
    }
  };
  const visit = async (id) => {
    if ((await p.getAttribute('body', 'data-view')) !== 'atlas') {
      await key('m');
      await wait('atlas');
    }
    const rect = await p.locator('#atlas').boundingBox();
    const { x, y } = landmarks.find((a) => a.id === id);
    await p.mouse.click(rect.x + (x * rect.width) / 7680, rect.y + ((y + 168) * rect.height) / 4320);
    await wait();
    assert.deepEqual(await point(), [x, y]);
  };
  await p.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:' + server.address().port + '/');
  await wait('atlas');
  await snap('overview');
  await p.click('#go');
  await wait();
  await snap('guild');
  assert.deepEqual(await camera(), [2880, 720, 1920, 1080]);
  await key('d', 655);
  await wait();
  assert.equal((await camera())[0], (await point())[0] - 960);
  await key('e');
  await p.waitForSelector('#card[open]', { timeout: 3500 });
  assert.equal(await p.innerText('#who'), 'เจ้าหน้าที่กิลด์');
  await snap('dialog');
  await key('Escape');
  await p.waitForSelector('#card', { state: 'hidden' });
  await visit('guild');
  await p.mouse.click(465, 137);
  await p.waitForSelector('#card[open]', { timeout: 3500 });
  assert.equal(await p.innerText('#who'), 'กระดานภารกิจ');
  await p.click('#done');
  for (const l of landmarks.slice(1)) {
    await visit(l.id);
    console.log(l.id, await point(), await camera());
    await snap(l.id);
  }
  await visit('gate');
  await key('c');
  await snap('collision');
  await key('c');
  await key('w', 890);
  await wait();
  assert((await point())[1] < 680);
  await key('e');
  await wait('field', 'meadow');
  assert.deepEqual(await point(), [6620, 720]);
  await snap('meadow');
  await p.click('#use');
  await wait();
  assert.deepEqual(await point(), [6060, 785]);
  await p.setViewportSize({ width: 1366, height: 768 });
  await visit('guild');
  await snap('guild-1366');
  assert.deepEqual((await camera()).slice(2), [1366, 768]);
  await key('h');
  await key('ArrowLeft', 420);
  await wait();
  assert((await point())[0] < 3820);
  await key('h');
  await p.setViewportSize({ width: 844, height: 390 });
  await visit('gate');
  await p.mouse.move(160, 230);
  await p.mouse.down();
  await p.mouse.move(240, 230, { steps: 5 });
  await p.waitForTimeout(500);
  await p.mouse.up();
  await wait();
  assert((await point())[0] > 6100);
  await snap('compact');
  assert.deepEqual(errors, []);
  console.log('PASS map, movement, NPC, board, both gates, camera, touch layout, no browser errors');
} finally {
  await b.close();
  server.close();
}
