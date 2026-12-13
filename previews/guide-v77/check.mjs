import { start } from './serve.mjs';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const dir = fileURLToPath(new URL('.', import.meta.url));
const evidence = dir + 'evidence/v80/';
const server = start(0);
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome' });
const url = 'http://127.0.0.1:' + server.address().port + '/';
const errors = [];
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
    hasTouch: true,
  });
  p.setDefaultTimeout(6500);
  p.on('pageerror', (e) => {
    console.log('page error', e.message.slice(0, 140));
    errors.push(e.message.slice(0, 140));
  });
  p.on('response', (r) => {
    if (!r.ok()) errors.push(r.url());
  });
  const wait = (mode, area) =>
    p.waitForFunction(
      ([mode, area]) => document.body.dataset.mode === mode && (!area || document.body.dataset.area === area),
      [mode, area],
    );
  const ready = () => p.waitForFunction(() => document.body.dataset.pending === '0');
  const key = (k) => p.keyboard.press(k);
  mkdirSync(evidence, { recursive: true });
  const shot = async (name) => {
    if (!process.argv.includes('--evidence')) return;
    if (!['glade-1366', 'glade-1920', 'zoom-100', 'zoom-150', 'clerk'].includes(name)) return;
    await ready();
    await p.waitForTimeout(180);
    await p.screenshot({ path: evidence + name + '.jpg', type: 'jpeg', quality: 93 });
  };
  // Look only at what is drawn. No direct reads of the player's intended route or changes to position.
  await p.addInitScript(() => {
    const orig = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...args) {
      if (this.canvas.id === 'world' && img.src?.includes('/ground/')) {
        window.hint = null;
        window.drawnZoom = this.getTransform().a;
      }
      if (this.canvas.id === 'world' && img.src?.endsWith('/guide/arrow.png')) {
        const m = this.getTransform();
        window.hint = { dx: -m.c, dy: -m.d, x: m.e, y: m.f };
      }
      return orig.call(this, img, ...args);
    };
  });
  const pos = () => p.evaluate(() => document.body.dataset.position.split(',').map(Number));
  const state = () => p.evaluate(() => ({ ...document.body.dataset }));
  const waitPrompt = (id) => p.waitForFunction((id) => document.body.dataset.prompt === id, id);
  await p.goto(url);
  await wait('walk', 'meadow-01');
  await ready();
  const button = p.locator('#guide');
  assert.deepEqual(await pos(), [3840, 2160]);
  const expectGuide = (on) =>
    p.waitForFunction((on) => {
      const button = document.getElementById('guide');
      return button.getAttribute('aria-pressed') === String(on) && Boolean(window.hint) === on;
    }, on);
  await expectGuide(false);
  assert.equal(await button.locator('b').textContent(), 'นำทาง');
  await shot('glade-1366');
  // Exercise the eased camera with normal motion before checking the reduced-motion journey.
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.mouse.move(640, 448);
  for (const [dy, level] of [
    [500, 100],
    [-1500, 150],
    [4000, 100],
  ]) {
    await p.mouse.wheel(0, dy);
    await p.waitForFunction(
      (level) =>
        document.getElementById('zoomLevel').value === level + '%' &&
        !document.getElementById('zoomHint').hidden,
      level,
    );
    await p.waitForFunction((level) => Math.abs(window.drawnZoom - (0.805 * level) / 100) < 1e-6, level);
    assert.equal(await p.locator('#zoomLevel').textContent(), level + '%');
    assert.deepEqual(await pos(), [3840, 2160]);
    await shot('zoom-' + level);
  }
  await p.locator('#zoomHint').waitFor({ state: 'hidden' });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await button.locator('b').click();
  await expectGuide(true);
  assert.equal((await state()).mode, 'walk');
  await p.mouse.move(5, 375);
  await shot('guide-on-1366');
  await p.setViewportSize({ width: 1920, height: 1080 });
  await shot('guide-on-1920');
  await key('g');
  await expectGuide(false);
  await shot('glade-1920');
  await key('g');
  await expectGuide(true);
  await key('m');
  await wait('map');
  assert.equal(await p.locator('#guideLine').count(), 1);
  await shot('meadow-map');
  await key('Escape');
  await wait('walk');
  await expectGuide(true);
  await key('g');
  await expectGuide(false);
  await key('m');
  await wait('map');
  assert.equal(await p.locator('#guideLine').count(), 0);
  await key('m');
  await wait('walk');
  await button.locator('b').tap();
  await expectGuide(true);
  await p.setViewportSize({ width: 1366, height: 768 });
  const walk = async (area, id) => {
    await wait('walk', area);
    await ready();
    await p.waitForTimeout(100);
    const cx = 550,
      cy = 410;
    const start = await pos();
    const samples = [];
    let bridge = false;
    await p.mouse.move(cx, cy);
    await p.mouse.down();
    try {
      for (let i = 0; i < 175; i++) {
        const s = await p.evaluate(() => ({
          p: document.body.dataset.prompt,
          xy: document.body.dataset.position,
          dir: window.hint,
        }));
        const [x, y] = s.xy.split(',').map(Number);
        if (Math.abs(x - 4500) < 45 && Math.abs(y - 2304) < 90) bridge = true;
        if (i % 12 === 0) samples.push([x, y]);
        if (s.p === id) break;
        assert.ok(s.dir);
        await p.mouse.move(cx + s.dir.dx * 90, cy + s.dir.dy * 90);
        await p.waitForTimeout(157);
      }
    } finally {
      await p.mouse.up();
    }
    const s = await state();
    console.log(area, start, s.position, s.prompt, samples);
    assert.equal(s.prompt, id);
    assert.equal(s.missing, undefined);
    if (area === 'meadow-01') assert(bridge);
    await ready();
    return { area, start, samples, end: await pos(), prompt: id };
  };
  const trip = [];
  if (!process.argv.includes('--layout')) {
    trip.push(await walk('meadow-01', 'city'));
    await shot('meadow-gate');
    await key('e');
    await wait('walk', 'town-01');
    await shot('town-gate');
    await key('m');
    await wait('map');
    await shot('town-map');
    await key('m');
    trip.push(await walk('town-01', 'guild-clerk'));
    await shot('clerk');
    await key('e');
    await wait('talk');
    assert.equal(await button.isVisible(), false);
    await key('Escape');
    await wait('walk');
    assert.equal((await state()).quest, 'open');
    await key('e');
    await wait('talk');
    await key('e');
    await key('e');
    await wait('walk');
    assert.equal((await state()).quest, 'done');
    assert.equal(await button.isVisible(), false);
    await key('m');
    await wait('map');
    assert.equal(await p.locator('#guideLine').count(), 0);
    await key('m');
    await wait('walk');
    await p.locator('#restart').click();
    await wait('walk', 'meadow-01');
    await ready();
    assert.equal((await state()).quest, 'open');
    await expectGuide(false);
  }
  const screens = [];
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [2560, 1080],
    [390, 844],
    [844, 390],
    [320, 700],
  ]) {
    await p.setViewportSize({ width, height });
    await key('2');
    await p.waitForTimeout(180);
    await ready();
    assert.equal(await button.isVisible(), true);
    if ((await button.getAttribute('aria-pressed')) === 'true') await button.locator('b').tap();
    await expectGuide(false);
    const card = await p.locator('#trackerHost').boundingBox();
    const bounds = await button.boundingBox();
    assert.ok(
      bounds.x >= card.x &&
        bounds.y >= card.y &&
        bounds.x + bounds.width <= card.x + card.width &&
        bounds.y + bounds.height <= card.y + card.height,
      'navigation button outside the quest panel at ' + width,
    );
    await button.locator('b').tap();
    await expectGuide(true);
    assert.equal((await state()).mode, 'walk');
    assert.ok(bounds.height >= 44, 'navigation touch target at ' + width);
    assert.ok(
      await button.evaluate((b) => b.scrollWidth <= b.clientWidth + 1),
      'button overflow at ' + width,
    );
    assert.ok(
      bounds.x >= 0 &&
        bounds.y >= 0 &&
        bounds.x + bounds.width <= width + 1 &&
        bounds.y + bounds.height <= height + 1,
    );
    if (width === 390) await shot('glade-touch');
    await p.locator('#mini').tap();
    await wait('map');
    assert.equal(await p.locator('#guideLine').count(), 1);
    await key('m');
    await wait('walk');
    await p.locator('#q73-title').tap();
    await wait('board');
    await key('Escape');
    await wait('walk');
    await key('1');
    await waitPrompt('city');
    await p.locator('#use').tap();
    await wait('walk', 'town-01');
    await ready();
    await p.waitForTimeout(140);
    const clear = await p.evaluate(() => {
      const { x, y } = window.hint,
        b = document.getElementById('use').getBoundingClientRect();
      return x + 21 < b.left || x - 21 > b.right || y + 21 < b.top || y - 21 > b.bottom;
    });
    assert.ok(clear, 'arrow behind E at ' + width);
    if (width === 320) await shot('gate-touch');
    await p.locator('#use').tap();
    await wait('walk', 'meadow-01');
    console.log('PASS', width, height);
    screens.push([width, height]);
  }
  assert.deepEqual(errors, []);
  if (trip.length)
    writeFileSync(
      evidence + 'checks.json',
      JSON.stringify(
        {
          mode: 'Chrome, preview only. Mouse drag follows displayed arrow. Additional tap tests at simulated sizes.',
          zoom: 'Wheel at entry stays at 100%. Zoom in to 150%, scroll back beyond the limit and stop at 100%. No player movement.',
          guide:
            'Off by default. Click / tap inside quest tracker or press G. Single arrow, solid line on maps.',
          trip,
          screens,
          errors,
        },
        null,
        2,
      ) + '\n',
    );
} finally {
  await browser.close();
  server.close();
}
