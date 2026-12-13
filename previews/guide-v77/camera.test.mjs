import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { start } from './serve.mjs';

const { chromium } = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url))('playwright');
const server = start(0);
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    // Wheel input is asynchronous. Let the game repaint before checking even an ignored event.
    window.wheels = 0;
    addEventListener(
      'wheel',
      (e) => {
        window.ctrlWheel = e.ctrlKey;
        requestAnimationFrame(() => requestAnimationFrame(() => window.wheels++));
      },
      true,
    );
    let shadow;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (this.canvas.id === 'world') {
        const src = image.src || '';
        const { a, d, e, f } = this.getTransform();
        if (src.includes('/ground/')) window.ground = { a, d, e, f };
        // Measure destination widths after scaling and mirroring. The shadow immediately precedes its slime.
        const width = Math.abs(a * args.at(-2));
        if (src.endsWith('/hero/slime.png')) window.slime = { width, shadow };
        shadow = src.endsWith('/prop-shadow.png') ? width : undefined;
      }
      return draw.call(this, image, ...args);
    };
  });
  const near = (actual, expected) => assert(Math.abs(actual - expected) < 0.01, actual + ' vs ' + expected);
  const ready = (area, prompt) =>
    page.waitForFunction(
      ([area, prompt]) => {
        const d = document.body.dataset;
        return d.mode === 'walk' && d.area === area && d.pending === '0' && (!prompt || d.prompt === prompt);
      },
      [area, prompt],
    );
  const scale = (percent) => (0.805 * percent) / 100;
  const key = (k) => page.keyboard.press(k);
  let wheels = 0;
  async function wheel(delta, percent) {
    await page.mouse.wheel(0, delta);
    await page.waitForFunction((n) => window.wheels === n, ++wheels);
    near(await page.evaluate(() => window.ground.a), scale(percent));
  }
  async function camera(percent, x = 3840, y = 2160) {
    const m = await page.evaluate(() => window.ground);
    near(m.a, scale(percent));
    near(m.d, scale(percent));
    assert(Math.abs(m.e + x * m.a - 683) < 1 && Math.abs(m.f + y * m.d - 384) < 1, 'camera center');
    near((await page.locator('#mini').boundingBox()).width, 1366 * 0.19);
    near((await page.locator('#info #badge').boundingBox()).width, 55);
    return m;
  }
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  await ready('meadow-01');
  await camera(100);
  const slime = await page.evaluate(() => window.slime);
  near(slime.width, 98.4 * 0.8 * scale(100));
  near(slime.shadow, 80 * 0.8 * scale(100));

  await page.mouse.move(683, 384);
  const entry = await camera(100);
  await wheel(100, 100);
  await wheel(4000, 100);
  assert.deepEqual(await camera(100), entry);
  assert.equal(await page.locator('#zoomLevel:visible').innerText(), '100%');
  await wheel(-100, 105);
  assert.equal(await page.locator('#zoomLevel:visible').innerText(), '105%');
  await page.keyboard.down('Control');
  await wheel(-100, 105);
  await page.keyboard.up('Control');
  assert(await page.evaluate(() => window.ctrlWheel));
  await page.locator('#mini').hover();
  await wheel(-100, 105);
  await key('m');
  await page.waitForFunction(() => document.body.dataset.mode === 'map');
  await page.mouse.move(683, 384);
  await wheel(-100, 105);
  await key('Escape');
  await ready('meadow-01');
  await camera(105);

  for (let z = 110; z <= 155; z += 5) await wheel(-100, Math.min(z, 150));
  await key('0');
  await page.waitForFunction(() => Math.abs(window.ground.a - 0.805) < 0.001);
  await wheel(-500, 125);
  await wheel(100, 120);
  await wheel(2000, 100);
  assert.deepEqual(await camera(100), entry);
  await wheel(-500, 125);

  await key('1');
  await ready('meadow-01', 'city');
  await key('e');
  await ready('town-01');
  await key('1');
  await ready('town-01', 'guild-clerk');
  await page.locator('#zoomLevel').waitFor({ state: 'hidden' });
  const m = await camera(125, 3931, 1232);
  // Click the clerk's torso at the projected world position, without using the E prompt.
  await page.mouse.click(m.e + 4055 * m.a, m.f + (1206 - 62) * m.d);
  await page.locator('#speech[open][data-actor="guild-clerk"][data-x="4055"]').waitFor();
  await key('Escape');
  await ready('town-01');
  await page.mouse.move(683, 384);
  await wheel(1500, 100);
  await camera(100, 3931, 1232);
  await wheel(-200, 110);
  await page.locator('#restart').click();
  await ready('meadow-01');
  await camera(100);
  console.log('PASS zoom 100-150%, wheel guards, HUD, slime, shadow, clerk click at 125% and resets');
} finally {
  await browser?.close();
  server.close();
}
