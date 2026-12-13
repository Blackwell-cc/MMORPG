import sharp from 'sharp';
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const root = '../../art/final/quest-ui-v71/';
execFileSync(process.execPath, ['art.mjs']);
execFileSync(process.execPath, ['offline.mjs']);
mkdirSync('evidence', { recursive: true });
const spec = JSON.parse(readFileSync(root + 'manifest.json'));
assert.equal(spec.status, 'approved');
assert.equal(Object.keys(spec.sprites).length, 15);
const requested = {
  dialog: [1280, 340],
  next: [240, 80],
  'quest-board': [1120, 640],
  'quest-row': [1040, 120],
  stamp: [64, 64],
  tracker: [588, 150],
  check: [56, 56],
  'key-e': [56, 56],
};
for (const [key, cell] of Object.entries(requested)) assert.deepEqual(spec.sprites[key].cell, cell);
for (const s of Object.values(spec.sprites)) {
  const m = await sharp(root + s.file).metadata();
  assert.equal(m.hasAlpha, true);
  assert.deepEqual([m.width, m.height], s.cell);
  assert.equal(s.worldHeight, m.height / 2);
  assert.equal(s.worldWidth, m.width / 2);
  assert.equal(s.status, 'approved');
}
const b = await chromium.launch({ channel: 'chrome' });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => {
    console.error(e);
    errors.push(e.message);
  });
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('network ' + r.url());
  });
  await p.goto(new URL('dist/Quest-v71.html', import.meta.url).href);
  const idle = async () => {
    await p.waitForFunction(() => document.body.dataset.scene, {}, { timeout: 3000 });
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode()));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))));
    });
  };
  const snap = async (name, keep = true) => {
    await idle();
    // Preserve approved captures outside the portrait review unless explicitly refreshing them.
    const target = 'evidence/' + name + '.jpg';
    const update = name.startsWith('dialog') || process.argv.includes('--refresh') || !existsSync(target);
    const data = await p.screenshot(
      keep && update ? { path: target, quality: 94 } : { type: 'jpeg' },
    );
    await sharp(data)
      .resize(960)
      .jpeg({ quality: 90 })
      .toFile('dist/' + name + '.jpg');
  };
  const check = async () => {
    await idle();
    const issues = await p.evaluate(() =>
      [...document.querySelectorAll('#message,.row,.body,#tracker,#tools,.d-head,#next,.note')]
        .filter((e) => e.offsetWidth)
        .flatMap((e) => {
          const r = e.getBoundingClientRect();
          return r.left < -0.5 ||
            r.right > innerWidth + 0.5 ||
            r.top < 0 ||
            r.bottom > innerHeight + 0.5 ||
            e.scrollWidth > e.clientWidth + 2 ||
            e.scrollHeight > e.clientHeight + 2
            ? [
                [
                  innerWidth,
                  innerHeight,
                  e.id || e.className,
                  e.scrollWidth,
                  e.clientWidth,
                  e.scrollHeight,
                  e.clientHeight,
                ],
              ]
            : [];
        }),
    );
    if (issues.length) console.log('CHECK', issues);
    return issues;
  };
  const results = [];
  const corners = {};
  async function inspectCorners(view, width) {
    const piece = await p.evaluate((view) => {
      const c = document.querySelector('#' + view + '>canvas');
      const g = c.getContext('2d');
      const data = [];
      for (const x of [0, c.width - 40])
        for (const y of [0, c.height - 40]) {
          const a = g.getImageData(x, y, 40, 40).data;
          let hash = 1;
          for (const v of a) hash = (Math.imul(hash, 31) + v) >>> 0;
          data.push(hash);
        }
      return { width: c.width, height: c.height, hash: data.join('/') };
    }, view);
    if (!corners[view]) corners[view] = [];
    else assert.equal(piece.hash, corners[view][0].hash);
    corners[view].push({ ...piece, viewport: width });
  }
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [844, 390],
    [390, 844],
    [320, 700],
  ]) {
    const suffix = width === 1920 ? '' : '-' + width;
    await p.setViewportSize({ width, height });
    await idle();
    if ((await p.getAttribute('#done', 'aria-pressed')) === 'true') await p.click('#done');
    await p.click('[data-view=dialog]');
    await snap('dialog' + suffix, width >= 1366);
    await inspectCorners('dialog', width);
    const portrait = await p.locator('#portrait canvas').evaluate((canvas) => {
      const holder = canvas.parentElement.getBoundingClientRect();
      const box = canvas.getBoundingClientRect();
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      let solid = 0;
      for (let i = 3; i < pixels.data.length; i += 4) if (pixels.data[i] >= 245) solid++;
      const coverage = solid / (canvas.width * canvas.height);
      const filled = coverage > 0.4 && coverage < 0.9;
      return [canvas.width, canvas.height, box.width, box.height, box.bottom - holder.bottom, filled];
    });
    assert.deepEqual(portrait, [254, 292, 127, 146, 0, true]);
    results.push(...(await check()));
    await p.keyboard.press('e');
    assert.equal(await p.innerText('#page'), '2 / 2');
    if (width === 1366) await snap('dialog-end-1366');
    results.push(...(await check()));
    await p.keyboard.press('Escape');
    assert(await p.isHidden('#dialog'));
    await p.keyboard.press('e');
    assert(await p.isVisible('#dialog'));
    await p.click('#next');
    await p.click('#next');
    assert(await p.isHidden('#dialog'));
    await p.click('[data-view=board]');
    if (width === 1920) await snap('board-open');
    await p.click('#done');
    results.push(...(await check()));
    await snap('board' + suffix, width >= 1366);
    await inspectCorners('board', width);
    await p.keyboard.press('Escape');
    assert(await p.isHidden('#board'));
    await p.click('[data-view=meadow]');
    await idle();
    results.push(...(await check()));
    if (width === 1920) await snap('meadow');
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(results, []);
  for (const series of Object.values(corners)) assert(new Set(series.map((q) => q.width)).size >= 3);
  writeFileSync(
    'evidence/checks.json',
    JSON.stringify(
      {
        pngCount: Object.keys(spec.sprites).length,
        requested,
        alpha: true,
        networkRequests: 0,
        screenOverflow: results,
        corners,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(
    'PASS',
    Object.keys(spec.sprites).length,
    'PNG assets, 5 viewports, toggles, keyboard, no network',
  );
} finally {
  await b.close();
}
