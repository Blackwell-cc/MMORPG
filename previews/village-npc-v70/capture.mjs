import { start } from './serve.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
const dir = fileURLToPath(new URL('.', import.meta.url));
const server = start(0);
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const b = await chromium.launch({ channel: 'chrome' });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (!r.ok()) errors.push(r.url());
  });
  const snap = async (name) => {
    const img = await p.screenshot({ path: dir + 'evidence/' + name + '.jpg', quality: 94, fullPage: true });
    await sharp(img)
      .resize(940)
      .toFile(dir + 'dist/' + name + '.jpg');
  };
  const ready = async () =>
    p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode()));
    });
  await p.goto(new URL('dist/NPC-v70.html', import.meta.url).href);
  await ready();
  assert.equal(await p.locator('.portrait').count(), 8);
  await snap('cast');
  await p.keyboard.press('Space');
  await ready();
  assert.equal(await p.locator('.switch button').first().getAttribute('aria-pressed'), 'true');
  await snap('before');
  await p.locator('.switch button').last().click();
  for (const item of await p.locator('.portrait').all()) {
    await item.click();
    await ready();
    assert(await p.locator('#compare').isVisible());
    await p.keyboard.press('Escape');
  }
  for (const width of [1366, 844, 390, 320]) {
    await p.setViewportSize({ width, height: 810 });
    await ready();
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert(
      await p.evaluate(() =>
        [...document.querySelectorAll('.figure img')].every((i) => i.getBoundingClientRect().height === 125),
      ),
    );
  }
  await p.setViewportSize({ width: 1920, height: 1080 });
  await p.goto(base + '/review');
  await ready();
  await p.goto(base + '/');
  const wait = async (name) =>
    p.waitForFunction(
      (n) => document.body.dataset.view === n && document.body.dataset.pending === '0',
      name,
      { timeout: 15000 },
    );
  await wait('atlas');
  const meta = JSON.parse(readFileSync('../../art/final/village-v69/manifest.json'));
  const { cast } = JSON.parse(readFileSync('../../art/final/village-npc-v70/manifest.json'));
  assert.equal(meta.actors.length, 45);
  for (const a of meta.actors) {
    const s = cast[a.sprite],
      previous = meta.cast[a.sprite];
    for (const key of ['cell', 'worldHeight', 'worldWidth', 'anchor', 'file'])
      assert.deepEqual(s[key], previous[key]);
  }
  for (const s of Object.values(cast)) {
    const r = await p.request.get(base + '/village/' + s.file);
    assert.equal(r.ok(), true);
    assert.deepEqual(await r.body(), readFileSync('../../art/final/village-npc-v70/' + s.file));
  }
  for (const id of ['guild', 'market', 'gate', 'range']) {
    const loc = meta.landmarks.find((l) => l.id === id);
    const box = await p.locator('#atlas').boundingBox();
    await p.mouse.click(box.x + (loc.x * box.width) / 7680, box.y + ((loc.y + 168) * box.height) / 4320);
    await wait('field');
    await ready();
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
    );
    await snap(id);
    await p.keyboard.press('m');
    await wait('atlas');
  }
  assert.deepEqual(errors, []);
  console.log('PASS 8 sprites · 45 placements · review controls · viewport widths · village and gate views');
} finally {
  await b.close();
  server.close();
}
