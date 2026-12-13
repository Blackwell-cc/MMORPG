// Optional visual regression against v71. Rebuilds both offline pages with identical scene plates.
import sharp from 'sharp';
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { build } from './offline.mjs';

const baseline = '41b8b2a2505727cfd3915d48054f777fe8013932';
const old = (name) => execFileSync('git', ['show', baseline + ':' + name], { maxBuffer: 2 ** 24 });
const root = 'art/final/quest-ui-v71/';
const before = JSON.parse(old(root + 'manifest.json'));
const after = JSON.parse(readFileSync('../../' + root + 'manifest.json'));
for (const { file } of Object.values(before.sprites))
  assert(readFileSync('../../' + root + file).equals(old(root + file)), 'changed ' + file);
const previous = build(
  old('previews/quest-ui-v71/demo.html').toString(),
  old('previews/quests/concepts/mina.png'),
  before,
);
writeFileSync('dist/Quest-baseline.html', previous);
const changedStatus = structuredClone(before);
for (const s of [changedStatus, ...Object.values(changedStatus.sprites)]) s.status = 'approved';
assert.deepEqual(after, changedStatus);

const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (const [width, height] of [[1920, 1080], [1366, 768]]) {
    const shots = [];
    for (const version of ['baseline', 'v71']) {
      const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      await p.goto(new URL('dist/Quest-' + version + '.html', import.meta.url).href);
      await p.waitForFunction(() => document.body.dataset.scene === 'dialog', {}, { timeout: 5000 });
      const bounds = await p.locator('#portrait').boundingBox();
      const pages = [];
      for (const n of [1, 2]) {
        if (n === 2) await p.keyboard.press('e');
        assert.equal(await p.innerText('#page'), n + ' / 2');
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode()));
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))));
        });
        const png = await p.screenshot({ type: 'png', path: 'dist/' + version + '-' + width + '-' + n + '.png' });
        pages.push(await sharp(png).ensureAlpha().raw().toBuffer());
      }
      await p.close();
      shots.push({ bounds, pages });
    }
    assert.deepEqual(shots[0].bounds, shots[1].bounds);
    const box = shots[0].bounds;
    // Chrome snaps the bounds of this clip to device pixels at DPR 1.
    const x = Math.round(box.x), y = Math.round(box.y);
    for (const n of [0, 1]) {
      const a = shots[0].pages[n], b = shots[1].pages[n];
      assert.equal(a.length, width * height * 4);
      assert.equal(b.length, a.length);
      let inside = 0, outside = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (a.readUInt32LE(i) === b.readUInt32LE(i)) continue;
        const px = (i / 4) % width, py = Math.floor(i / 4 / width);
        if (px >= x && py >= y && px < x + box.width && py < y + box.height) inside++;
        else outside++;
      }
      const diff = { width, height, page: n + 1, portrait: [x, y, box.width, box.height], inside, outside };
      console.log(diff);
      assert(inside > 0);
      assert.equal(outside, 0);
      results.push(diff);
    }
  }
} finally {
  await browser.close();
}
const report = {
  baseline, unchangedPNG: Object.keys(before.sprites).length, manifestStatusOnly: true,
  format: 'PNG RGBA, DPR 1. Portrait [x,y,width,height]. Counts of changed pixels inside and outside.',
  results,
};
writeFileSync('evidence/portrait-v72.json', JSON.stringify(report, null, 2) + '\n');
