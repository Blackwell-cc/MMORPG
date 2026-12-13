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
  async function camera(x, y) {
    const m = await page.evaluate(() => window.ground);
    near(m.a, 0.7);
    near(m.d, 0.7);
    assert(Math.abs(m.e + x * m.a - 683) < 1 && Math.abs(m.f + y * m.d - 384) < 1, 'camera center');
    near((await page.locator('#mini').boundingBox()).width, 1366 * 0.19);
    near((await page.locator('#info #badge').boundingBox()).width, 55);
    return m;
  }
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  await ready('meadow-01');
  await camera(3840, 2160);
  const slime = await page.evaluate(() => window.slime);
  near(slime.width, 98.4 * 0.8 * 0.7);
  near(slime.shadow, 80 * 0.8 * 0.7);

  await page.keyboard.press('1');
  await ready('meadow-01', 'city');
  await page.keyboard.press('e');
  await ready('town-01');
  await page.keyboard.press('1');
  await ready('town-01', 'guild-clerk');
  const m = await camera(3931, 1232);
  // Click the clerk's torso at the projected world position, without using the E prompt.
  await page.mouse.click(m.e + 4055 * m.a, m.f + (1206 - 62) * m.d);
  await page.locator('#speech[open][data-actor="guild-clerk"][data-x="4055"]').waitFor();
  console.log('PASS camera, HUD, slime, shadow and guild clerk click');
} finally {
  await browser?.close();
  server.close();
}
