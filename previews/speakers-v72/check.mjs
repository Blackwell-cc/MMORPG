import { start } from './serve.mjs';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const sharp = require('sharp');
const root = fileURLToPath(new URL('.', import.meta.url));
const routes = JSON.parse(readFileSync(root + 'routes.json'));
const cast = JSON.parse(readFileSync('../../art/final/npc-motion-v71/manifest.json')).cast;
const old = JSON.parse(readFileSync('../../art/final/village-npc-v70/manifest.json')).cast;
mkdirSync(root + 'evidence/', { recursive: true });
const report = { speakers: routes.length, illustrations: Object.keys(cast).length, checks: [] };
for (const [id, s] of Object.entries(cast)) {
  const a = old[id];
  const [width, height] = a.cell;
  assert.equal(s.status, 'approved');
  assert.deepEqual(s.cell, [width + 20, height + 20]);
  const frame = await sharp('../../art/final/npc-motion-v71/' + s.file)
    .extract({ left: 10, top: 20, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer();
  const original = await sharp('../../art/final/village-npc-v70/' + a.file)
    .ensureAlpha()
    .raw()
    .toBuffer();
  assert(frame.equals(original), id + ' differs from the original');
}
const server = start(0);
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message.slice(0, 160));
  });
  p.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url());
  });
  await p.goto('http://127.0.0.1:' + server.address().port + '/');
  const open = async (i) => {
    await p.waitForSelector('#speech[open][data-route="' + i + '"]');
    await p.waitForFunction(() => document.body.dataset.pending === '0');
    await p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))));
    });
  };
  const capture = async (name, keep) => {
    const img = await p.screenshot({ type: 'jpeg', quality: 94 });
    if (keep) writeFileSync(root + 'evidence/' + name + '.jpg', img);
    await sharp(img)
      .resize({ width: 1000, withoutEnlargement: true })
      .jpeg({ quality: 86 })
      .toFile(root + 'dist/' + name + '.jpg');
  };
  const hashes = new Map();
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [390, 844],
    [844, 390],
    [320, 700],
  ]) {
    await p.setViewportSize({ width, height });
    for (const [i, r] of routes.entries()) {
      await open(i);
      const q = await p.evaluate(() => {
        const el = document.querySelector('#speech'),
          $ = (s) => document.querySelector('#mount').shadowRoot.querySelector(s);
        const body = $('#message'),
          dialog = $('#dialog').getBoundingClientRect();
        const port = $('#portrait canvas'),
          box = port.getBoundingClientRect();
        const data = port.getContext('2d').getImageData(0, 0, port.width, port.height).data;
        let hash = 0,
          solid = 0;
        for (let i = 0; i < data.length; i++) {
          hash = Math.imul(hash ^ data[i], 16777619);
          if (i % 4 === 3 && data[i] > 240) solid++;
        }
        return {
          label: $('#clerkName').textContent,
          text: body.textContent,
          flip: el.dataset.flip,
          id: el.dataset.actor,
          panel:
            dialog.left >= 0 &&
            dialog.right <= innerWidth &&
            dialog.top >= 0 &&
            dialog.bottom <= $('#tools').getBoundingClientRect().top,
          portrait:
            box.width === 127 &&
            box.height === 146 &&
            box.left >= dialog.left &&
            box.right <= $('#message').getBoundingClientRect().left,
          scroll: body.scrollHeight - body.clientHeight,
          hash,
          solid,
        };
      });
      assert.equal(q.label, r.label);
      assert.equal(q.id, r.id);
      assert.equal(q.flip, String(r.flip));
      assert(
        q.text && q.text !== 'undefined' && q.panel && q.portrait && q.solid > 20000,
        JSON.stringify({ i, width, q }),
      );
      if (q.scroll > 1) console.log('overflow', width, i, q.scroll);
      if (width === 1920) hashes.set(i, q.hash);
      else assert.equal(q.hash, hashes.get(i));
      if (i === 0 || i === 4 || width === 1920) {
        await capture(
          'speaker-' + (i + 1) + '-' + width,
          (i === 0 && width === 1920) || (i === 4 && width === 1366),
        );
      }
      if (width === 1920 || width === 1366) {
        await p.keyboard.press('Escape');
        await p.waitForSelector('#speech[open]', { state: 'hidden' });
        assert((await p.textContent('#use')).includes(r.label));
        await p.keyboard.press('e');
        await open(i);
        if (i === 0) {
          await p.keyboard.press('e');
          assert.equal(await p.innerText('#page'), '2 / 2');
          await p.click('#next');
          await p.waitForSelector('#speech[open]', { state: 'hidden' });
          await p.keyboard.press('e');
          await open(i);
        }
      }
      report.checks.push({ width, height, label: r.label, id: q.id, flip: r.flip, scroll: q.scroll });
      if (width === 390) await p.click('#advance');
      else await p.keyboard.press('ArrowRight');
    }
    await open(0);
    console.log('PASS', width, '×', height, routes.length, 'speakers');
  }
  assert.equal(new Set(hashes.values()).size, new Set(routes.map((r) => r.id + '-' + r.flip)).size);
  await p.click('#previous');
  await open(routes.length - 1);
  await p.click('.close');
  await p.keyboard.press('m');
  await p.waitForSelector('#overview:not([hidden])');
  await p.keyboard.press('m');
  await p.waitForFunction(() => document.body.dataset.view === 'field');
  assert.deepEqual(errors, []);
  assert(
    report.checks.every((q) => q.scroll <= 1),
    'Scrollable message area',
  );
  writeFileSync(root + 'evidence/checks.json', JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
  server.close();
}
