// Run from the repository root: node previews/journey-v73/quest/check.mjs
// Browser requests stay in memory. No server, build, or writes to the V71/V72 previews.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const read = (path) => readFileSync(file(path), 'utf8');
const art = '../../../art/final/';
const meta = JSON.parse(read(art + 'quest-ui-v71/manifest.json'));
const paths = new Map([
  ['/quest/index.mjs', 'index.mjs'], ['/quest/quest.css', 'quest.css'],
  ['/medium.ttf', '../../field-hud/prompt/Prompt-Medium.ttf'],
  ['/prompt.ttf', '../../field-hud/prompt/Prompt-SemiBold.ttf'],
  ['/quest-art/manifest.json', art + 'quest-ui-v71/manifest.json'],
  ['/village/guild-hall.png', art + 'village-v69/guild-hall.png'],
  ['/portrait.png', art + 'village-npc-v70/guild-clerk.png'],
  ['/portrait.mjs', art + 'npc-portraits-v72/paint-portrait.mjs'],
]);
const images = { hall: '/village/guild-hall.png', portrait: '/portrait.png' };
for (const { id, file: name } of Object.values(meta.sprites)) {
  images[id] = '/quest-art/' + name;
  paths.set(images[id], art + 'quest-ui-v71/' + name);
}
// Render the approved demo as a reference with the same solid background under both crops.
images.clerk = images.noticeboard = images.meadow = images.notice;
const reference = read('../../quest-ui-v71/demo.html')
  .replace('PORTRAIT_MODULE', '/portrait.mjs')
  .replace('FONT_MEDIUM', '/medium.ttf').replace('FONT_BOLD', '/prompt.ttf')
  .replace('/*ASSETS*/null', JSON.stringify({ images, meta }))
  .replace('</style>', '#bg,#tools,#tag{display:none}</style>');
const fixture = `<!doctype html><html lang="th"><meta charset="utf-8"><link rel="icon" href="data:,">
<style>
@font-face{font-family:Prompt;src:url(/medium.ttf);font-weight:500}
@font-face{font-family:Prompt;src:url(/prompt.ttf);font-weight:600}
body{background:#112722;margin:0;font:600 16px Prompt}
#stage{position:fixed;inset:0;isolation:isolate;display:grid;place-items:center} #world{position:absolute;inset:0}#host{position:absolute;right:24px;top:24px}
</style>
<main id="stage"><div id="world" tabindex="0"></div><div id="host" hidden></div></main>
<script type="module">
import { mountQuest } from '/quest/index.mjs';
const host = document.querySelector('#host');
window.log = [];
document.querySelector('#world').onclick = () => log.push('world');
window.quest = await mountQuest({ host,
  onOpen() { log.push('open'); host.hidden = true; },
  onClose() { log.push('close'); host.hidden = false; }
});
host.hidden = false;
</script></html>`;

// Software rasterization keeps the two pages' compositing and canvas readbacks deterministic.
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] });
const context = await browser.newContext();
const errors = [];
context.on('weberror', (e) => errors.push(e.error().message));
context.setDefaultTimeout(5000);
await context.route('**/*', (route) => {
  const { pathname, origin } = new URL(route.request().url());
  if (origin === 'http://127.0.0.1') {
    if (pathname === '/' || pathname === '/reference') {
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: pathname === '/' ? fixture : reference });
    }
    if (paths.has(pathname)) return route.fulfill({ path: file(paths.get(pathname)) });
  }
  errors.push(route.request().url());
  return route.abort();
});

const sizes = [[1920,1080,294], [1366,768,294], [844,390,218], [390,844,226], [320,700,226]];
const hostWidths = [350, 246, 220, 196, 184, 175, 160, 145];
const output = {
  browser: 'Chrome ' + browser.version(),
  rendering: 'Software, DPR 1. Matching PNG crops on solid background. Corners compared to source RGBA.',
  cases: [], hostWidths, errors,
};
const shots = {};
try {
  const old = await context.newPage();
  const page = await context.newPage();
  await old.goto('http://127.0.0.1/reference');
  await old.waitForSelector('#tracker');
  await page.goto('http://127.0.0.1/');
  const tracker = page.getByRole('button', { name: 'เปิดกระดานภารกิจ' });
  const board = page.getByRole('dialog', { name: 'กระดานภารกิจ' });
  const cross = board.getByRole('button', { name: 'ปิดกระดาน' });
  await tracker.waitFor();
  assert.equal(await tracker.locator('.q73-status').innerText(), '0 / 1');
  const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const checkLayout = async (root) => {
    await settle();
    const issues = await root.evaluate((element) => {
      const bad = [];
      for (const el of [element, ...element.querySelectorAll('*')]) {
        if (!el.clientWidth) continue;
        const box = el.getBoundingClientRect();
        if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight ||
            el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) bad.push(el.outerHTML.slice(0, 110));
      }
      return bad;
    });
    assert.deepEqual(issues, []);
  };
  // Compare all four entire source corner rectangles, including alpha, after every resize.
  const corners = async (root) => root.evaluate(async (el, sprites) => {
    const canvas = el.querySelector(':scope > canvas');
    const { file, nineSlice: { left, right, top, bottom } } = sprites[el.dataset.skin];
    const source = new Image();
    source.src = '/quest-art/' + file;
    await source.decode();
    const ref = document.createElement('canvas');
    ref.width = source.naturalWidth;
    ref.height = source.naturalHeight;
    const ctx = ref.getContext('2d');
    ctx.drawImage(source, 0, 0);
    let mismatch = 0;
    for (const [w, endX] of [[left, false], [right, true]]) for (const [h, endY] of [[top, false], [bottom, true]]) {
      const pixels = (c) => c.getContext('2d').getImageData(endX ? c.width - w : 0, endY ? c.height - h : 0, w, h).data;
      const a = pixels(canvas), b = pixels(ref);
      for (let i = 0; i < a.length; i += 4) {
        if (a[i] !== b[i] || a[i+1] !== b[i+1] || a[i+2] !== b[i+2] || a[i+3] !== b[i+3]) mismatch++;
      }
    }
    return mismatch;
  }, meta.sprites);

  for (const [width, height, hostWidth] of sizes) {
    for (const p of [page, old]) await p.setViewportSize({ width, height });
    await page.locator('#host').evaluate((el, w) => el.style.width = w + 'px', hostWidth);
    await page.mouse.move(1, 1);
    await page.keyboard.press('e');
    await page.keyboard.press('m');
    assert.equal(await board.count(), 0);
    const result = { width, height, hostWidth, v71Matched: [], cornerPixelsChanged: 0 };
    for (const done of [false, true]) {
      await page.mouse.click(2, 2);
      await page.evaluate((value) => { window.log = []; quest.setDone(value); }, done);
      const status = done ? 'สำเร็จ' : '0 / 1';
      await checkLayout(tracker);
      assert.equal(await tracker.locator('.q73-status').innerText(), status);
      const box = await tracker.boundingBox();
      assert.deepEqual([box.width, box.height], [hostWidth, 75]);
      result.cornerPixelsChanged += await corners(tracker);
      const compare = async (part, current) => {
        const png = await current.screenshot();
        await old.evaluate(({ part, done }) => {
          if (document.querySelector('#done').ariaPressed !== String(done)) document.querySelector('#done').click();
          document.querySelector('[data-view=' + (part === 'tracker' ? 'meadow' : 'board') + ']').click();
          document.querySelector('#tracker').style.visibility = part === 'tracker' ? 'visible' : 'hidden';
        }, { part, done });
        const original = await old.locator('#' + part).screenshot();
        const label = part + '-' + (done ? 'done' : 'start');
        if (width === 320 && part === 'board') {
          // V71 wraps the guild name at 320px. V73 keeps it on one line above the row.
          const sharp = require('sharp');
          const rgb = (data) => sharp(data).removeAlpha().raw().toBuffer();
          const [a, b] = await Promise.all([rgb(png), rgb(original)]);
          const stride = (width - 28) * 3;
          assert(a.subarray(0, 69 * stride).equals(b.subarray(0, 69 * stride)));
          assert(a.subarray(194 * stride).equals(b.subarray(194 * stride)));
          result.v71Matched.push(label + ' outside y=69..193 (single-line guild name)');
          if (done) shots['board-320'] = png;
        } else {
          assert.ok(png.equals(original), width + ' ' + label + ' differs from V71');
          result.v71Matched.push(label);
        }
        if (width === 1920) shots[label] = png;
      };
      if (hostWidth === 294) await compare('tracker', tracker);
      await tracker.click();
      await page.evaluate(() => quest.openBoard());
      await checkLayout(board);
      assert.equal((await board.locator('h3').boundingBox()).height, 24);
      if (height > 550) {
        const row = await board.locator('.q73-row').boundingBox();
        assert(row.y + row.height <= (await board.locator('.q73-hall').boundingBox()).y);
      }
      assert(await board.evaluate((el) => el.matches(':modal') && el.parentNode === document.body));
      assert.equal(await board.locator('.q73-status').innerText(), status);
      result.cornerPixelsChanged += await corners(board) + await corners(board.locator('.q73-row'));
      await compare('board', board);
      if (done) await cross.click();
      else await page.keyboard.press('Escape');
      await board.waitFor({ state: 'hidden' });
      assert(await tracker.evaluate((el) => el === document.activeElement));
      assert.deepEqual(await page.evaluate(() => window.log), ['open', 'close']);
      await page.mouse.move(1, 1);
    }
    assert.equal(result.cornerPixelsChanged, 0);
    output.cases.push(result);
    console.log('PASS', width, height, result.v71Matched);
  }

  await page.evaluate(() => {
    window.log = [];
    document.querySelector('#world').focus();
    quest.openBoard();
    quest.setDone(false);
  });
  assert.equal(await board.locator('.q73-status').innerText(), '0 / 1');
  await page.mouse.click(3, 3);
  await page.evaluate(() => { quest.close(); quest.openBoard(); quest.close(); quest.close(); });
  await settle();
  assert.deepEqual(await page.evaluate(() => window.log), ['open', 'close', 'open', 'close']);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'world');
  await tracker.focus();
  await page.keyboard.press('Enter');
  await board.waitFor();
  await page.keyboard.press('Escape');
  await tracker.waitFor();
  await page.setViewportSize({ width: 1024, height: 700 });
  for (const width of hostWidths) {
    await page.locator('#host').evaluate((el, w) => el.style.width = w + 'px', width);
    await page.evaluate(() => quest.setDone(true));
    await checkLayout(tracker);
    assert.equal((await tracker.boundingBox()).width, Math.min(width, 294));
    assert.equal(await corners(tracker), 0);
  }
  assert.deepEqual(errors, []);
  output.passed = ['Thai text fits', 'tracker and API', 'status change while open',
    'Enter, Escape, X and backdrop', 'focus restored', 'one callback per transition', 'no click through'];
  if (process.argv.includes('--evidence')) {
    mkdirSync(file('evidence'), { recursive: true });
    writeFileSync(file('evidence/checks.json'), JSON.stringify(output, null, 2) + '\n');
    for (const [key, png] of Object.entries(shots)) writeFileSync(file('evidence/' + key + '.png'), png);
  }
  console.log('PASS keyboard, callbacks, focus, backdrop, host sizing, no errors');
} finally {
  await browser.close();
}
