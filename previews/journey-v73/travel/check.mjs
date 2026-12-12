// Run from the repo root: node previews/journey-v73/travel/check.mjs
// Serve the module and the approved art entirely through Playwright's local route fixture.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const path = file => fileURLToPath(new URL(file, import.meta.url));
const art = '../../../art/final/';
const world = dir => JSON.parse(readFileSync(path(art + dir + '/manifest.json')));
const zones = { 'town-01': world('village-v69'), 'meadow-01': world('meadow-v64') };
const data = Object.fromEntries(Object.entries(zones).map(([area, { landmarks, spawn }]) =>
  [area, { area, x: spawn.x, y: spawn.y, points: landmarks }]));

// V73 uses the portal artwork as the pin and the safe approach as the arrival location.
const portals = {
  gate: { x: 6060, y: 550, exit: true },
  city: { x: 6620, y: 560, exit: true },
  cave: { x: 960, y: 762, exit: true, closed: true },
};
const arrivals = { 'town-01': { x: 6060, y: 785 }, 'meadow-01': { x: 6620, y: 720 } };
const sceneData = Object.fromEntries(Object.entries(data).map(([area, zone]) => [area, {
  area, ...arrivals[area], points: zone.points.map(p => ({ ...p, ...portals[p.id] })),
}]));
const files = {
  '/travel/index.mjs': 'index.mjs', '/travel/travel.css': 'travel.css',
  '/medium.ttf': '../../field-hud/prompt/Prompt-Medium.ttf',
  '/prompt.ttf': '../../field-hud/prompt/Prompt-SemiBold.ttf',
  '/town-01.jpg': '../../village-npc-v70/evidence/guild.jpg',
  '/meadow-01.jpg': '../../youngleaf-v64/evidence/glade.jpg',
};
const html = `<!doctype html><html lang="th"><meta charset="utf-8"><link rel="icon" href="data:,">
<style>
@font-face{font-family:Prompt;src:url(/prompt.ttf);font-weight:600}
@font-face{font-family:Prompt;src:url(/medium.ttf);font-weight:500}
body{background:#102826 center/cover;height:100dvh;margin:0}
#mini{position:fixed;inset:0;opacity:0}
</style><button id="mini">เปิดแผนที่</button></html>`;
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
const page = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true });
page.setDefaultTimeout(4000);
page.on('pageerror', e => errors.push(e.message));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
await page.route('**/*', route => {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
  const file = files[pathname] ?? (/^\/map-art\/[\w.-]+$/.test(pathname) &&
    art + 'map-ui-v71/' + pathname.slice(9));
  if (!file) {
    errors.push(pathname);
    return route.abort();
  }
  return route.fulfill({ path: path(file), ...(file.endsWith('.mjs') && { contentType: 'text/javascript' }) });
});
try {
  await page.goto('http://127.0.0.1/');
  await page.evaluate(async ({ input, raw }) => {
    const { mountTravel } = await import('/travel/index.mjs');
    window.events = [];
    window.travel = await mountTravel({
      onOpen: () => events.push('open'),
      onClose: () => events.push('close'),
      onPick: point => events.push(!ui('#panel').open && current.points.includes(point) ? point.id : 'bad pick'),
    });
    window.ui = s => document.querySelector('#travel').shadowRoot.querySelector(s);
    window.preview = (area, rawPoints = false) => {
      events.length = 0;
      document.body.style.backgroundImage = 'url(/' + area + '.jpg)';
      document.querySelector('#mini').focus();
      window.current = rawPoints ? raw[area] : input[area];
      travel.openMap(current);
    };
    document.querySelector('#mini').onclick = () => events.push('leak');
    for (const { points } of [...Object.values(input), ...Object.values(raw)]) points.forEach(Object.freeze);
  }, { input: sceneData, raw: data });
  const shot = async name => {
    if (!process.argv.includes('--shots')) return;
    mkdirSync(path('dist'), { recursive: true });
    await page.screenshot({ path: path('dist/' + name + '.jpg'), quality: 93 });
  };
  const sizes = [[1920,1080], [1366,768], [1280,720], [2560,1080], [1024,600],
    [844,390], [390,844], [320,700], [568,320]];
  const summary = { browser: 'Chrome ' + browser.version(), sizes, maps: 0, positions: 0,
    clicks: 0, taps: 0, blockedCave: 0, cards: 0, portals, arrivals };
  const events = () => page.evaluate(() => window.events);
  const panel = page.locator('#travel #panel');
  const card = page.locator('#travel #card');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.mouse.move(1, 1);
    const touch = width <= 844;
    const press = async locator => {
      const r = await locator.boundingBox();
      await (touch ? page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
        : page.mouse.click(r.x + r.width / 2, r.y + r.height / 2));
    };
    for (const zone of [...Object.values(data), ...Object.values(sceneData)]) {
      const { area } = zone;
      const raw = zone === data[area];
      const open = () => page.evaluate(args => preview(...args), [area, raw]);
      await open();
      await page.evaluate(async () => {
        await document.fonts.ready;
        const images = document.querySelector('#travel').shadowRoot.querySelectorAll('img');
        await Promise.all([...images].map(i => i.decode()));
      });
      if (!raw && [1366, 390, 320].includes(width)) await shot(area + '-' + width);
      summary.maps++;
      summary.positions += await page.evaluate(() => {
        const bounds = node => node.getBoundingClientRect();
        const inside = (a, b) => a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
        const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const check = (ok, name) => {
          if (!ok) throw Error([innerWidth, current.area, name].join(' '));
        };
        const port = bounds(ui('#port'));
        check(ui('#panel').matches(':modal') && ui('#close').matches(':focus'), 'modal focus');
        check(inside(bounds(ui('#panel')), { left: 0, right: innerWidth, top: 0, bottom: innerHeight }), 'frame');
        check(Math.abs(port.width / port.height - 16 / 9) < 0.001, 'aspect ratio');
        check(ui('#map').src.endsWith(current.area + '.webp'), 'art');
        check(!intersects(bounds(ui('.legend')), bounds(ui('#hint'))), 'footer');
        // Start at spawn or at the portal's safe approach. Include fractional walks and tight corners.
        const positions = [current, { x: 3931.75, y: 1232.25 }, { x: 1120, y: 922 }, { x: 5820, y: 1040 }];
        for (const p of current.points) {
          for (const [dx, dy] of [[0,0],[240,0],[-240,0],[0,240],[0,-240]]) {
            positions.push({ x: p.x + dx, y: p.y + dy });
          }
        }
        for (const { x, y } of positions) {
          travel.openMap({ ...current, x, y });
          const all = s => [...ui('#places').querySelectorAll(s)];
          const marks = all('.pin, #self').map(bounds);
          check(marks.length === 12 && all('#self').length === 1 && !ui('img[src*="other"]'), 'markers');
          for (const [i, point] of [...current.points, { x, y }].entries()) {
            const r = marks[i];
            check(Math.abs(r.left + r.width / 2 - port.left - port.width * point.x / 7680) < 0.1 &&
              Math.abs(r.top + r.height / 2 - port.top - port.height * point.y / 4320) < 0.1, 'projection');
          }
          for (const label of all('.tag, .badge')) {
            if (getComputedStyle(label).visibility === 'hidden') {
              check(port.width < 600 && !label.closest('.exit'), 'missing ' + label.textContent + ' at ' + x + ',' + y);
              continue;
            }
            const rect = bounds(label);
            check(inside(rect, port) && !marks.some(m => intersects(m, rect)), 'overlap ' + label.textContent);
            marks.push(rect);
          }
        }
        travel.openMap(current);
        return positions.length;
      });
      assert.deepEqual(await events(), ['open']);
      for (const point of zone.points) {
        if (!await panel.isVisible()) await open();
        const place = panel.locator('[data-id="' + point.id + '"]');
        await press(place.locator('.pin'));
        if (point.id === 'cave') {
          assert(await place.isDisabled());
          assert.equal(await place.locator('.badge').innerText(), 'ยังไม่เปิด');
          await press(place.locator('.badge'));
          assert.deepEqual(await events(), ['open']);
          assert(await panel.isVisible());
          summary.blockedCave++;
        } else {
          assert.deepEqual(await events(), ['open', 'close', point.id]);
          assert(await page.locator('#mini').evaluate(n => n.matches(':focus')));
          summary[touch ? 'taps' : 'clicks']++;
        }
      }
      await page.evaluate(() => { events.length = 0; });
      if (raw) continue;
      for (const arrived of [false, true]) {
        await page.evaluate(state => travel.showTransfer(state), { area, arrived });
        if (width === 1366) await shot(area + '-' + width + (arrived ? '-arrived' : '-going'));
        assert.equal(await card.locator('#phase').textContent(), arrived ? 'มาถึง' : 'กำลังเดินทางไป');
        assert.equal(await card.locator('#destination').textContent(),
          area === 'town-01' ? 'หมู่บ้านนักผจญภัย' : 'ทุ่งใบอ่อน');
        assert.equal(await card.locator('#badge').getAttribute('src'), '/map-art/' + area + '-badge.png');
        assert(await card.evaluate(n => {
          const box = n.getBoundingClientRect(), text = n.querySelector('#travelText').getBoundingClientRect();
          return n.matches(':modal') && box.width <= innerWidth && box.height <= innerHeight &&
            text.left > box.left && text.right < box.right && text.top >= box.top && text.bottom <= box.bottom;
        }));
        await page.keyboard.press('Escape');
        await page.keyboard.press('m');
        await page.mouse.click(1, 1);
        assert(await card.isVisible());
        summary.cards++;
      }
      await page.evaluate(() => travel.hideTransfer());
      assert.deepEqual(await events(), []);
      assert(!await card.isVisible());
    }
  }

  // Only the parent handles M outside the modal.
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.keyboard.press('m');
  assert(!await panel.isVisible());
  for (const action of ['m', 'Escape', 'X', 'API', 'Enter', 'tag']) {
    await page.evaluate(() => preview('town-01'));
    if (action === 'API') await page.evaluate(() => { travel.close(); travel.close(); });
    else if (action === 'X') await panel.locator('#close').click();
    else if (action === 'tag') await panel.locator('[data-id="guild"] .tag').click();
    else {
      if (action === 'Enter') await page.keyboard.press('Tab');
      await page.keyboard.press(action);
    }
    assert.deepEqual(await events(), ['open', 'close', ...(['Enter','tag'].includes(action) ? ['guild'] : [])]);
    assert(await page.locator('#mini').evaluate(n => n.matches(':focus')));
  }
  assert.deepEqual(errors, []);
  summary.controls = 'M, Escape, X, close twice, Tab + Enter, label click, restored focus, callback order';
  summary.errors = errors;
  writeFileSync(path('checks.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log('PASS', summary);
} finally {
  await browser.close();
}
