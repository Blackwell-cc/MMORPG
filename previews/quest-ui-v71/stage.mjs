// Capture the review scenes at native scale without baking any HUD into their backgrounds.
import { start } from '../village-npc-v70/serve.mjs';
import { chromium } from 'playwright';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

import assert from 'node:assert/strict';
const path = fileURLToPath(new URL('.', import.meta.url));
const s = start(0);
await once(s, 'listening');
const b = await chromium.launch({ channel: 'chrome' });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('http://127.0.0.1:' + s.address().port + '/');
  const wait = async (view, area = 'village') => {
    await p.waitForFunction(
      ([v, a]) =>
        document.body.dataset.view === v &&
        document.body.dataset.pending === '0' &&
        document.body.dataset.area === a,
      [view, area],
    );
    await p.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))),
    );
  };
  async function jump(x, y) {
    if ((await p.getAttribute('body', 'data-view')) !== 'atlas') {
      await p.keyboard.press('m');
      await wait('atlas');
    }
    const box = await p.locator('#atlas').boundingBox();
    await p.mouse.click(box.x + (box.width * x) / 7680, box.y + (box.height * y) / 4320);
    await wait('field');
  }
  const snap = async (name) => {
    if (await p.locator('#mini').isVisible()) await p.keyboard.press('h');
    await p.waitForTimeout(150);
    assert(!(await p.locator('#mini').isVisible()));
    await p.screenshot({ path: path + 'dist/' + name + '.jpg', quality: 93 });
    console.log(name, await p.getAttribute('body', 'data-camera'));
  };
  await wait('atlas');
  await jump(3960, 1240);
  await snap('clerk');
  await jump(3345, 1190);
  await snap('noticeboard');
  await jump(6060, 785);
  await p.keyboard.press('e');
  await wait('field', 'meadow');
  await snap('meadow');
} finally {
  await b.close();
  s.close();
}
