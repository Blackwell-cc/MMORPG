// Optional browser check. Run with Playwright available to Node and Chrome installed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1200 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
      if (m.text().includes('Phaser v')) console.log(m.text().slice(0, 45));
    });
    await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:5187/');
    await page.waitForSelector('body[data-ready="4.2.1"]', { timeout: 20000 });
    const canvas = page.locator('canvas');
    const click = (id) => page.locator('#' + id).click();
    const snap = async (name) => {
      await page.waitForTimeout(220);
      return canvas.screenshot(
        name && process.env.CAPTURE
          ? { path: 'evidence/' + name + '.jpg', quality: 94 }
          : { type: 'jpeg', quality: 94 },
      );
    };
    const strike = await snap('strike');
    await click('warn');
    const warn = await snap('warning');
    await click('idle');
    const idle = await snap();
    assert(!strike.equals(warn) && !idle.equals(warn));
    await click('wide');
    assert(!(await snap('field')).equals(idle));
    await click('home');
    await click('strike'); // Tiny GPU sampling differences can change JPEG bytes after zooming.
    const reset = await snap();
    const meanError = await page.evaluate(
      async (urls) => {
        const pixels = await Promise.all(
          urls.map(async (url) => {
            const img = new Image();
            img.src = url;
            await img.decode();
            const c = document.createElement('canvas');
            c.width = 480;
            c.height = 270;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, 480, 270);
            return ctx.getImageData(0, 0, 480, 270).data;
          }),
        );
        return pixels[0].reduce((sum, v, i) => sum + Math.abs(v - pixels[1][i]), 0) / pixels[0].length;
      },
      [strike, reset].map((b) => 'data:image/jpeg;base64,' + b.toString('base64')),
    );
    assert(meanError < 1, 'camera did not return to the starting view');
    const corner = async () => {
      const b = await canvas.boundingBox();
      return page.screenshot({ clip: { x: b.x + 40, y: b.y + 40, width: 190, height: 105 } });
    };
    const hud = await corner();
    await click('zoom');
    await snap();
    assert((await corner()).equals(hud));
    const before = await snap();
    await page.mouse.move(920, 540);
    await page.mouse.down();
    await page.mouse.move(740, 500, { steps: 10 });
    await page.mouse.up();
    assert(!(await snap()).equals(before));
    assert((await corner()).equals(hud));
    await click('hud');
    await snap();
    assert(!(await corner()).equals(hud));
    await click('hud');
    await click('home');
    await click('play');
    await page.waitForTimeout(450);
    assert.notEqual(await page.inputValue('#time'), '1380');
    await click('play');
    await page.setViewportSize({ width: 1280, height: 720 });
    await click('warn');
    await snap();
    const box = await canvas.boundingBox();
    assert(box.width <= 1281 && box.height <= 720);
    assert.deepEqual(errors, []);
    console.log('PASS: phases, camera, fixed HUD, replay, resize, console');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
