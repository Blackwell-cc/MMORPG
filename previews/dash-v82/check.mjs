import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { start } from './serve.mjs';
import { inputs } from '../guide-v77/bake.mjs';
import { gap } from '../village-v69/world.mjs';
import { sample, sets, moveS } from './samples.mjs';
import { durationS } from '../../art/final/dash-v82/paint-dash.mjs';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const { createCanvas } = require('@napi-rs/canvas');
const { paintDash } = await import('../../art/final/dash-v82/paint-dash.mjs');
const dir = fileURLToPath(new URL('./evidence/', import.meta.url));
mkdirSync(dir, { recursive: true });
const report = { trajectories: [], screens: [], errors: [] };
for (const id of Object.keys(sets)) {
  const { blocks } = inputs(id === 'town');
  for (const face of [1, -1]) {
    let clearance = Infinity;
    for (let i = 0; i <= moveS * 1000; i++) {
      const { x, y } = sample(id, face, i / 1000);
      for (const block of blocks) clearance = Math.min(clearance, gap(x, y, block));
    }
    assert(clearance >= 16, id + ' crossed a blocker');
    const { path } = sample(id, face, moveS);
    const distance = Math.abs(path[0].x - path[1].x);
    assert.equal(distance, id === 'bank' ? 88 : 180);
    assert.deepEqual(sample(id, face, durationS).path, path);
    report.trajectories.push({ id, face, distance, clearance });
  }
}
const ink = (path, t, calm = false) => {
  const c = createCanvas(360, 240).getContext('2d');
  c.translate(80, 70);
  paintDash(c, t, { path, moveS }, calm);
  assert.equal(c.globalAlpha, 1);
  assert.equal(c.getTransform().e, 80);
  const data = c.getImageData(0, 0, 360, 240).data;
  let alpha = 0;
  for (let i = 3; i < data.length; i += 4) alpha += data[i];
  return alpha;
};
const a = { x: 0, y: 0 },
  b = { x: 140, y: 0 },
  d = { x: 140, y: 85 };
assert.equal(ink([a, a], 0.08), 0);
assert.equal(ink([a, b], durationS), 0);
assert.equal(ink([a, b], 0), 0);
assert(ink([a, b, d], 0.16) > 0);
assert(ink([a, b], 0.13) > ink([a, b], 0.13, true));
const server = start(0);
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
  page.setDefaultTimeout(10000);
  page.on('response', (r) => {
    if (!r.ok()) report.errors.push(r.url());
  });
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  const ready = (name) =>
    page.waitForFunction(
      (name) =>
        document.body.dataset.place === name &&
        document.body.dataset.pending === '0' &&
        document.getElementById('loading').hidden,
      name,
    );
  const at = (ms) => page.waitForFunction((ms) => document.body.dataset.ms === String(ms), ms);
  const shot = async (name) => {
    await page.mouse.move(2, 2);
    await page.waitForTimeout(135);
    await page.screenshot({ path: dir + name + '.jpg', type: 'jpeg', quality: 94 });
  };
  await ready('meadow');
  await shot('meadow-1366');
  await page.keyboard.press('Shift');
  await at(360);
  await page.locator('#slow').click();
  await page.waitForFunction(() => +document.body.dataset.ms > 0 && +document.body.dataset.ms < 360);
  await at(360);
  await page.locator('#time').focus();
  await page.keyboard.press('Home');
  await at(0);
  await page.keyboard.press('End');
  await at(360);
  await page.locator('#reverse').tap();
  await at(135);
  assert.equal(await page.getAttribute('body', 'data-face'), '-1');
  await page.locator('#calm').tap();
  assert.equal(await page.getAttribute('#calm', 'aria-pressed'), 'true');
  await shot('calm-left');
  await page.locator('#calm').tap();
  await page.locator('[data-place=bank]').click();
  await ready('bank');
  await at(88);
  await shot('bank-left');
  await page.keyboard.press('d');
  await page.waitForFunction(
    () => document.body.dataset.face === '1' && document.body.dataset.pending === '0',
  );
  await shot('bank-right');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.locator('[data-place=town]').tap();
  await ready('town');
  await shot('guild-1920');
  await page.mouse.move(700, 480);
  await page.mouse.wheel(0, -1100);
  await page.waitForFunction(() => document.querySelector('#zoomHint output').value === '150%');
  await page.keyboard.press('0');
  await page.waitForFunction(() => document.querySelector('#zoomHint output').value === '100%');
  await page.locator('#zoomHint').waitFor({ state: 'hidden' });
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1024, 768],
    [740, 540],
    [390, 844],
    [844, 390],
    [320, 700],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    assert(
      await page.evaluate(() => {
        const r = (e) => e.getBoundingClientRect();
        const header = r(document.querySelector('header')),
          nav = r(document.querySelector('nav'));
        return (
          header.right <= nav.left &&
          [...document.querySelectorAll('button,input')].every(
            (el) => r(el).left >= 0 && r(el).right <= innerWidth && r(el).bottom <= innerHeight,
          )
        );
      }),
      String(width),
    );
    report.screens.push([width, height]);
    if (width === 390) await shot('phone');
  }
  assert.deepEqual(report.errors, []);
  writeFileSync(dir + 'checks.json', JSON.stringify(report, null, 2) + '\n');
  console.log(
    'PASS',
    report.trajectories.length,
    'tracks, both directions, normal and calm,',
    report.screens.length,
    'viewports',
  );
} finally {
  await browser?.close();
  server.close();
}
