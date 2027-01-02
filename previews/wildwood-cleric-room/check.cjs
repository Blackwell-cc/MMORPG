const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const urls = ['dawn', 'apostate'].map(
  (s, i) =>
    'http://127.0.0.1:' + (15673 + i) + '/?cleric=1&map=wildwood-01&port=' + (2943 + i) + '&slot=' + s,
);
const wait = () =>
  window.__upclass?.link?.status === 'connected' &&
  window.w01Room?.draws > 0 &&
  !document.querySelector('#arrival,.map-cover:not([hidden])');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on('pageerror', (e) => {
    console.log('error', e.message);
    errors.push(e.message);
  });
  p.on('response', (r) => {
    if (r.status() >= 400 && !['/account-api/status', '/beta'].includes(new URL(r.url()).pathname)) {
      console.log('HTTP', r.status(), r.url().slice(-120));
      errors.push(r.status());
    }
  });
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 220));
  });
  const shot = (k) => p.screenshot({ path: __dirname + '/qa-' + k + '.png' });
  const status = () =>
    p.evaluate(() => {
      const g = window.__upclass,
        l = g?.link,
        a = l?.state?.players.get(l.sessionId),
        kit = window.w01Room;
      return {
        map: l?.state?.mapId,
        level: a?.level,
        cleric: a?.clericTrial,
        x: a?.x,
        y: a?.y,
        face: a?.facing,
        hp: a?.hp,
        gear: g?.equipped?.().map((i) => i.itemTypeId),
        status: l?.status,
        mobs: l?.state?.monsters.size,
        frames: kit?.draws,
        pose: kit?.pose,
        slots: kit?.slots,
      };
    });
  try {
    await p.goto(urls[0], { waitUntil: 'commit' });
    for (const i of [0, 1]) {
      await p.waitForFunction(wait, null, { timeout: 90000 });
      await p.waitForTimeout(900);
      const a = await status();
      console.log('start', i, a);
      assert.equal(a.map, 'wildwood-01');
      assert.ok(a.cleric && a.pose.staff && a.pose.book);
      await p.click('#w01-lens');
      await p.click('#w01-zoom');
      await p.waitForTimeout(500);
      await shot(i + '-idle');
      await p.keyboard.down('a');
      await p.waitForTimeout(700);

      await shot(i + '-run');
      await p.keyboard.up('a');
      await p.waitForTimeout(300);
      const left = await status();
      await p.keyboard.down('d');
      await p.waitForTimeout(840);
      await p.keyboard.up('d');
      await p.waitForTimeout(400);
      const right = await status();
      console.log('walk', a.x, left.x, right.x);
      assert.ok(left.x < a.x && right.x > left.x && left.face !== right.face);
      const switchPart = async (key, slot, on) => {
        const before = await status();
        await p.click('#w01-' + key);
        await p.waitForFunction(
          ({ slot, on }) => {
            const g = window.__upclass,
              items = g.equipped(),
              kit = window.w01Room;
            const item = items.find((i) => i.slot === slot);
            return (
              !g.equip().busy &&
              kit.slots.includes(slot) === on &&
              (on
                ? item?.itemTypeId === kit.set[slot]
                : slot.endsWith('-hand')
                  ? item && item.itemTypeId !== kit.set[slot]
                  : !item)
            );
          },
          { slot, on },
          { timeout: 5500 },
        );
        const after = await status();
        assert.deepEqual(
          before.slots.filter((s) => s !== slot),
          after.slots.filter((s) => s !== slot),
        );
        assert.ok(after.pose.staff && after.pose.book);
        console.log('slot', key, on, after.slots.join(','));
      };
      assert.equal(a.slots.length, 5);
      for (const slot of ['right-hand', 'left-hand']) {
        const requestId = await p.evaluate((slot) => {
          const u = window.__upclass;
          if (u.equip().requestUnequip(slot)) throw Error('Client allowed empty hand');
          const requestId = crypto.randomUUID();
          if (!u.link.sendUnequip({ requestId, slot })) throw Error('Test message not sent');
          return requestId;
        }, slot);
        await p.waitForFunction(
          (id) =>
            window.__upclass
              .equip()
              .log.some((r) => r.requestId === id && !r.ok && r.reason === 'weapon-required'),
          requestId,
          { timeout: 6000 },
        );
        assert.deepEqual((await status()).gear, a.gear);
        console.log('swap only', slot);
      }
      // Use the ordinary bag to replace a worn shirt with a real, different stack.
      await p.keyboard.press('i');
      await p
        .locator('.v88-slot[data-item="top.tracker-outfit"]:visible')
        .first()
        .dblclick({ timeout: 5000 });
      await p.waitForFunction(
        () =>
          !window.w01Room.slots.includes('body') &&
          window.__upclass.equipped().some((i) => i.itemTypeId === 'top.tracker-outfit'),
        null,
        { timeout: 6000 },
      );
      await shot(i + '-inventory');
      const shirt = await p.evaluate(() => window.w01Room.set.body);
      const bagShirt = p.locator('.v88-slot[data-item="' + shirt + '"]:visible').first();
      await bagShirt.dblclick({ timeout: 5000 });
      await p.waitForFunction(() => window.w01Room.slots.includes('body'), null, { timeout: 6000 });
      await p.keyboard.press('i');
      console.log('inventory swap ok', i);
      const slots = [
        ['body', 'body'],
        ['legs', 'legs'],
        ['head', 'head'],
        ['staff', 'right-hand'],
        ['book', 'left-hand'],
      ];
      for (const [key, slot] of slots) {
        await switchPart(key, slot, false);
        await shot(i + '-no-' + key);
      }
      await shot(i + '-base');
      assert.equal((await status()).slots.length, 0);
      for (const [key, slot] of slots) {
        await switchPart(key, slot, true);
        if (key === 'body') await shot(i + '-mixed');
      }
      assert.deepEqual((await status()).gear.sort(), a.gear.sort());
      await p.click('#w01-zoom');
      await p.waitForTimeout(400);
      const t = await p.evaluate(() => {
        const u = window.__upclass,
          { view } = u.cameraProbe(),
          l = u.link,
          a = l.state.players.get(l.sessionId);
        const dist = (m) => Math.hypot(m.x - a.x, m.y - a.y);
        const m = [...l.state.monsters.values()].filter((m) => m.hp).sort((a, b) => dist(a) - dist(b))[0];
        if (!m) return null;
        const box = u.scene.game.canvas.getBoundingClientRect();
        return {
          id: m.id,
          hp: m.hp,
          dist: dist(m),
          x: box.x + (box.width * (m.x - view.x)) / view.width,
          y: box.y + (box.height * (m.y - 24 - view.y)) / view.height,
        };
      });
      console.log('target', t);
      assert.ok(t && t.dist < 630);
      {
        await p.mouse.move(t.x, t.y);
        await p.mouse.down();
        await p.waitForTimeout(440);
        await shot(i + '-cast');
        await p.mouse.up();
        await p.waitForTimeout(1500);
        const hp = await p.evaluate((id) => window.__upclass.link.state.monsters.get(id)?.hp ?? 0, t.id);
        console.log('hp after', hp);
        assert.ok(hp < t.hp);
      }
      await p.click('#w01-switch');
      await p.waitForURL(urls[1 - i], { waitUntil: 'commit' });
    }
    await p.waitForFunction(wait, null, { timeout: 90000 });
    console.log('return', await status());
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log('failure', await status(), (await p.locator('body').innerText()).slice(-450));
    await shot('error');
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
