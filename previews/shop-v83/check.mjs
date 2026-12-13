import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { start } from './serve.mjs';
import { buyer, coinId, jellyId, initialInventory, sampleResult, interaction } from './samples.mjs';
import { inputs } from '../guide-v77/bake.mjs';

const { chromium } = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url))('playwright');
const dir = fileURLToPath(new URL('./evidence/', import.meta.url));
mkdirSync(dir, { recursive: true });
const report = { sizes: [], checks: [], errors: [] };

const { map } = inputs(true);
const market = map.landmarks.find((m) => m.id === 'market');
const dist = (a) => Math.hypot(a.x - market.x, a.y - market.y);
const nearest = map.actors.filter((a) => a.sprite === 'merchant').sort((a, b) => dist(a) - dist(b))[0];
assert.deepEqual([nearest.x, nearest.y], [buyer.x, buyer.y]);
assert.equal(interaction.shop.npcId, buyer.id);
assert.equal(interaction.shop.offers.length, 1);
const msg = { requestId: 'preview-check', npcId: buyer.id, itemTypeId: jellyId, qty: 3 };
const before = structuredClone(initialInventory);
for (const [patch, reason] of [
  [{ qty: 0 }, 'bad-qty'],
  [{ qty: 2.5 }, 'bad-qty'],
  [{ qty: 13 }, 'not-enough'],
  [{ npcId: 'other' }, 'not-shop'],
  [{ itemTypeId: coinId }, 'not-sellable'],
]) {
  const result = sampleResult({ ...msg, ...patch }, initialInventory);
  assert.equal(result.reason, reason);
  assert.deepEqual(result.inventory, before);
}
const emptyWallet = {
  stacks: [
    { itemTypeId: jellyId, qty: 4, stackId: 'a' },
    { itemTypeId: jellyId, qty: 2, stackId: 'b' },
  ],
};
assert.deepEqual(sampleResult(msg, emptyWallet).inventory.stacks, [
  { stackId: 'wallet', itemTypeId: coinId, qty: 6 },
  { stackId: 'a', itemTypeId: jellyId, qty: 3 },
]);
assert.deepEqual(initialInventory, before);
report.checks.push('market merchant, offers, fixture errors, multiple stacks, missing wallet');
const server = start(0);
await once(server, 'listening');
const root = 'http://127.0.0.1:' + server.address().port + '/';
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => report.errors.push(e.message));
  page.on('response', (r) => {
    if (!r.ok() || !r.url().startsWith(root)) report.errors.push(r.url());
  });
  const at = (id) => page.locator('#' + id);
  const text = (id) => at(id).textContent();
  const waitUI = async () => {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
        ),
    );
    await page.waitForFunction(
      () =>
        document.body.dataset.pending === '0' &&
        !document.body.dataset.missing &&
        document.getElementById('loading').hidden,
    );
  };
  const open = async (query = '') => {
    await page.goto(root + query);
    await waitUI();
    assert.ok(await at('store').isVisible());
  };
  const capture = async (name) => page.screenshot({ path: dir + name + '.jpg', quality: 93 });
  const checkUI = async (width, height) => {
    await page.setViewportSize({ width, height });
    await waitUI();
    const problems = await page.evaluate(() => {
      const problems = [];
      const rc = (id) => document.getElementById(id).getBoundingClientRect();
      const overlaps = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
      for (const id of [
        'counter',
        'speech',
        'heading',
        'balance',
        'product',
        'stock',
        'quantity',
        'less',
        'more',
        'all',
        'sum',
        'sell',
        'reset',
        'close',
        'portrait',
      ]) {
        const r = rc(id),
          el = document.getElementById(id);
        if (
          r.left < 0 ||
          r.right > innerWidth ||
          r.top < 0 ||
          r.bottom > innerHeight ||
          r.width <= 0 ||
          r.height <= 0
        )
          problems.push(id + ' outside viewport');
        if (el.scrollWidth > el.clientWidth + 1 && id !== 'counter') problems.push(id + ' content overflow');
      }
      for (const [a, b] of [
        ['portrait', 'quantity'],
        ['speech', 'counter'],
        ['speech', 'reset'],
        ['sum', 'sell'],
        ['stock', 'product'],
      ]) {
        if (overlaps(rc(a), rc(b)) && !(b === 'product' && innerWidth <= 610))
          problems.push(a + ' overlaps ' + b);
      }
      const p = document.querySelector('.portrait').getBoundingClientRect();
      if (overlaps(p, document.querySelector('.choose').getBoundingClientRect()))
        problems.push('portrait on quantity row');
      for (const id of ['more', 'less', 'quantity', 'sell', 'close', 'all', 'reset']) {
        const r = rc(id);
        if (
          !document
            .getElementById(id)
            .contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
          problems.push(id + ' blocked');
      }
      return problems;
    });
    assert.deepEqual(problems, [], width + 'x' + height + ' ' + problems.join(', '));
    report.sizes.push([width, height]);
  };
  const waitSale = async () => page.waitForSelector('#counter[aria-busy=false]');
  await open();
  await checkUI(1366, 768);
  await capture('market-1366');
  assert.equal(await text('balance'), '48');
  assert.equal(await text('stock'), '12');
  assert.equal(await text('sum'), '2');
  await at('more').click();
  await at('more').click();
  assert.equal(await text('sum'), '6');
  await at('less').click();
  assert.equal(await text('sum'), '4');
  for (const invalid of ['', '13', '-1', '0', '1.5', '2e1']) {
    await at('quantity').fill(invalid);
    assert.ok(await at('sell').isDisabled(), invalid);
  }
  await at('quantity').fill('๓');
  await page.keyboard.press('ArrowUp');
  assert.equal(await text('sum'), '8');
  await page.keyboard.press('ArrowDown');
  assert.equal(await text('sum'), '6');
  await page.keyboard.press('Enter');
  assert.equal(await text('balance'), '48');
  await page.evaluate(() => {
    const sell = document.getElementById('sell');
    sell.click();
    sell.click();
  });
  assert.ok(await at('sell').isDisabled());
  assert.ok(await at('reset').isDisabled());
  assert.equal(await text('balance'), '48');
  assert.equal(await text('stock'), '12');
  await waitSale();
  assert.equal(await text('balance'), '54');
  assert.equal(await text('stock'), '9');
  assert.match(await text('speech'), /3 ชิ้น.*6 เหรียญ/);
  await page.waitForTimeout(660);
  await capture('sold-1366');
  report.checks.push('quantity validation, Thai digits, arrows, partial sale, no early or duplicate credit');
  await page.keyboard.press('Escape');
  await at('talk').waitFor();
  await page.mouse.move(100, 110);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(250);
  assert.equal(await text('zoom').then((s) => s.trim().endsWith('100%')), true);
  await page.mouse.wheel(0, -120);
  await page.waitForFunction(() => document.querySelector('#zoom output').value === '105%');
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -120);
  await page.waitForFunction(() => document.querySelector('#zoom output').value === '150%');
  await page.keyboard.press('e');
  await at('store').waitFor();
  await checkUI(390, 580);
  assert.ok(await at('store').evaluate((el) => el.hasAttribute('data-compact')));
  await at('close').click();
  await at('talk').waitFor();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.keyboard.press('0');
  await page.waitForTimeout(280);
  assert.equal(await page.locator('#zoom output').textContent(), '100%');
  await page.keyboard.press('e');
  await at('store').waitFor();
  assert.equal(await text('balance'), '54');
  await at('all').tap();
  assert.equal(await text('sum'), '18');
  await at('sell').tap();
  await at('close').click();
  await at('talk').waitFor();
  await at('talk').tap();
  await waitSale();
  assert.equal(await text('balance'), '72');
  assert.equal(await text('stock'), '0');
  assert.equal(await text('sum'), '18');
  for (const id of ['quantity', 'less', 'more', 'all', 'sell']) assert.ok(await at(id).isDisabled());
  await at('reset').tap();
  report.checks.push(
    'Esc, E, merchant tap, both zoom limits, compact receipt at 150%, reset, close while pending, sold out',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await checkUI(1920, 1080);
  await at('all').click();
  await capture('market-1920');
  await at('reset').click();
  for (const [w, h] of [
    [1280, 720],
    [1024, 768],
    [844, 390],
    [740, 590],
    [640, 610],
    [611, 590],
    [610, 590],
    [568, 320],
    [430, 932],
    [375, 667],
    [360, 740],
    [320, 568],
    [390, 844],
  ]) {
    await checkUI(w, h);
    if (w === 390 || w === 844 || w === 568 || w === 640 || w === 320 || w === 360)
      await capture('market-' + w);
  }
  await at('all').tap();
  await at('sell').tap();
  await waitSale();
  assert.equal(await text('balance'), '72');
  assert.equal(await text('stock'), '0');
  assert.equal(
    await at('wallet')
      .locator('img')
      .evaluate((e) => getComputedStyle(e).animationName),
    'none',
  );
  await capture('empty-390');
  report.checks.push('touch sale, narrow portrait, short landscape, reduced motion');
  for (const reason of ['too-far', 'save-error']) {
    await open('?fail=' + reason);
    await at('all').tap();
    await at('sell').tap();
    await waitSale();
    assert.equal(await text('balance'), '48');
    assert.equal(await text('stock'), '12');
    assert.equal(await at('speech').getAttribute('data-tone'), 'bad');
    if (reason === 'too-far') await capture('distance-390');
    await at('sell').tap();
    await waitSale();
    assert.equal(await text('balance'), '72');
  }
  report.checks.push('sellResult and rejected previews, unchanged wallet on failure, second sale');
  assert.deepEqual(report.errors, []);
  writeFileSync(dir + 'checks.json', JSON.stringify(report, null, 2) + '\n');
  console.log(report);
} finally {
  await browser?.close();
  server.close();
}
