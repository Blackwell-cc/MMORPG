import { start } from './serve.mjs';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const directory = fileURLToPath(new URL('.', import.meta.url));
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const server = start(0);
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [],
  results = [];
const url = 'http://127.0.0.1:' + server.address().port + '/';
mkdirSync(directory + 'evidence/', { recursive: true });
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.setDefaultTimeout(8500);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message.slice(0, 160));
  });
  p.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url());
  });
  await p.goto(url);
  const mode = (mode, area) =>
    p.waitForFunction(
      ([name, id]) => {
        const s = document.body.dataset;
        return s.mode === name && (!id || s.area === id) && (name !== 'walk' || s.pending === '0');
      },
      [mode, area],
    );
  const scene = async () => p.evaluate(() => ({ ...document.body.dataset }));
  const frame = () =>
    p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
    );
  const shot = async (name) => {
    await frame();
    if (process.argv.includes('--evidence')) {
      const pixels = await p.screenshot({ type: 'jpeg', quality: 94 });
      writeFileSync(directory + 'evidence/' + name + '.jpg', pixels);
    }
  };
  const key = (k) => p.keyboard.press(k);
  const step = async (action, state, area) => {
    await action;
    await mode(state, area);
    await frame();
  };
  const click = (selector) => p.locator(selector).click();
  async function checkMap(area) {
    await mode('map');
    assert.equal(await p.getAttribute('#travel #panel', 'data-area'), area);
    const [x, y] = (await scene()).position.split(',').map(Number);
    const [a, b] = await p
      .locator('#travel #self')
      .evaluate((el) => [parseFloat(el.style.left) * 76.8, parseFloat(el.style.top) * 43.2]);
    assert(Math.abs(x - a) < 1 && Math.abs(y - b) < 1);
    if (area === 'meadow-01') assert(await p.isDisabled('#travel .place[data-id=cave]'));
  }
  async function checkHUD() {
    const boxes = await p.evaluate(() => {
      const ids = ['info', 'mini', 'trackerHost', 'use', 'stops', 'hint'];
      return ids
        .map((id) => [id, document.getElementById(id).getBoundingClientRect().toJSON()])
        .filter(([, r]) => r.width && r.height);
    });
    for (const [i, [id, a]] of boxes.entries()) {
      const { width, height } = p.viewportSize();
      assert(
        a.left >= -1 && a.top >= -1 && a.right <= width + 1 && a.bottom <= height + 1,
        id + ' clipped at ' + width,
      );
      for (const [other, b] of boxes.slice(i + 1))
        assert(
          a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom,
          id + ' overlaps ' + other + ' at ' + width,
        );
    }
  }
  const town = 'town-01',
    meadow = 'meadow-01';
  await mode('walk', town);
  const sizes = [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [2560, 1080],
    [390, 844],
    [844, 390],
    [320, 700],
  ];
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await frame();
    await step(click('#restart'), 'walk', town);
    await checkHUD();
    const s = await scene();
    assert.equal(s.quest, 'open');
    assert.equal(s.prompt, 'guild-clerk');
    if (width === 1920) await shot('plaza');
    if (width === 390) await shot('narrow');
    await step(click('#trackerHost button'), 'board');
    assert.equal(await p.innerText('.q73-board .q73-status'), '0 / 1');
    await step(key('Escape'), 'walk');
    await step(key('e'), 'talk');
    await key('m');
    await p.keyboard.down('a');
    await p.waitForTimeout(90);
    await p.keyboard.up('a');
    assert.equal((await scene()).position, s.position);
    assert.equal((await scene()).mode, 'talk');
    await step(key('Escape'), 'walk');
    assert.equal((await scene()).quest, 'open');
    await step(click('#use'), 'talk');
    assert.equal(await p.innerText('#clerkName'), 'เจ้าหน้าที่กิลด์');
    assert.equal(await p.getAttribute('#speech', 'data-flip'), 'true');
    if ([1920, 1366].includes(width)) await shot('talk-' + width);
    await key('e');
    assert.equal(await p.innerText('#page'), '2 / 2');
    await step(click('#next'), 'walk');
    assert.equal(await p.innerText('#trackerHost .q73-status'), 'สำเร็จ');
    await step(click('[data-stop="1"]'), 'walk');
    assert.equal((await scene()).prompt, 'board');
    await step(key('e'), 'board');
    assert.equal(await p.innerText('.q73-board .q73-status'), 'สำเร็จ');
    if (width === 1920) await shot('board');
    await step(click('.q73-board button'), 'walk');
    await step(click('#mini'), 'map');
    await checkMap(town);
    if (width === 1920) await shot('map');
    await step(key('m'), 'walk');
    await step(click('[data-stop="2"]'), 'walk');
    assert.equal((await scene()).prompt, 'gate');
    await checkHUD();
    if (width === 1920) await shot('gate');
    results.push({ width, height, talk: true, tracker: true, board: true, townMap: true });
    console.log('PASS', width, height);
  }
  for (const [width, height] of [sizes[0], sizes[1], sizes[4]]) {
    await p.setViewportSize({ width, height });
    await frame();
    await mode('walk', town);
    await step(key('m'), 'map');
    await step(click('#travel .place[data-id=gate]'), 'walk');
    assert.equal((await scene()).position, '6060,785');
    if (width === 1920) {
      await p.keyboard.down('w');
      await mode('travel');
      await p.keyboard.up('w');
      await shot('depart');
    } else await step(key('e'), 'travel');
    await key('Escape');
    await key('m');
    await mode('walk', meadow);
    assert.equal((await scene()).position, '6620,720');
    assert.equal((await scene()).quest, 'done');
    await checkHUD();
    if (width === 1920) await shot('meadow-gate');
    await step(key('m'), 'map');
    await checkMap(meadow);
    await step(click('#travel .place[data-id=glade]'), 'walk');
    assert.equal((await scene()).position, '3840,2160');
    if (width === 1366) await shot('glade');
    await step(click('[data-stop="0"]'), 'walk');
    assert.equal((await scene()).prompt, 'city');
    await step(click('#use'), 'travel');
    await mode('walk', town);
    assert.equal((await scene()).position, '6060,785');
    assert.equal(await p.innerText('#trackerHost .q73-status'), 'สำเร็จ');
    results.find((r) => r.width === width).roundTrip = true;
    console.log('PASS return', width, height);
  }
  await step(click('#restart'), 'walk', town);
  await key('h');
  assert(await p.isHidden('#hud'));
  await key('h');
  assert.equal((await scene()).quest, 'open');
  assert(!(await scene()).missing);
  assert.deepEqual(errors, []);
  writeFileSync(directory + 'evidence/checks.json', JSON.stringify({ results, errors }, null, 2) + '\n');
} finally {
  await browser.close();
  server.close();
}
