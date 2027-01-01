// (G6.186 แชมป์ 1 ม.ค. 2027) มอนตรึงหรือหนีบเท้าผู้เล่น: ผลโดนบอกเวลาที่เดินได้อีก ตรงกับเวลาที่ห้องให้ยืนจริง
import { test } from "node:test";
import assert from "node:assert/strict";
import { BaseFieldRoom } from "../../src/rooms/FieldRoom.ts";

function hit(sourceKey: string, o: { hp?: number; held?: number; dodge?: boolean } = {}) {
  const hits: any[] = [], rt: any = { state: { x: 100, y: 0, hp: o.hp ?? 1000, level: 40 }, growth: { noviceProfile: true }, banners: new Map() };
  const room: any = Object.assign(Object.create(BaseFieldRoom.prototype), {
    now: 5000, evades: () => !!o.dodge, defend: (_: unknown, amount: number) => ({ amount, absorbed: 0 }), onPlayerKilled() {},
    sendPlayerHit: (...a: any[]) => hits.push(a[4]),
    monsterRoot: new WeakMap(o.held ? [[rt, o.held]] : []), pinchedUntil: new WeakMap(), grovePush: new WeakMap(), monsterSlow: new WeakMap(),
  });
  room.hitPlayer("s", rt, { actionId: "a", area: { shape: "rect", x: 0, y: 0, angle: 0 } }, 10, { x: 0, y: 0 }, sourceKey);
  const standsUntil = [...Array(3000).keys()].map((i) => 5000 + i).find((t) => { room.now = t; return !room.feetHeld(rt) && !room.pinched(rt); });
  return { told: hits[0].feetUntil, standsUntil };
}

test("every monster that holds the feet tells the page until when, exactly as long as the room holds them", () => {
  for (const key of ["mm-moon-lotus", "tp-jaw", "bp-bell-tortoise", "wr-crab"]) {
    const r = hit(key);
    assert.ok(r.told > 5000, key);
    assert.equal(r.told, r.standsUntil, key);
  }
});

test("a hit that holds nothing says nothing; a second hit repeats the longer hold; a dodge or a fall says nothing", () => {
  assert.equal(hit("slime").told, undefined);
  assert.equal(hit("slime", { held: 5900 }).told, 5900);
  assert.equal(hit("tp-jaw", { held: 6100 }).told, 6100);
  assert.equal(hit("mm-moon-lotus", { dodge: true }).told, undefined);
  assert.equal(hit("mm-moon-lotus", { hp: 5 }).told, undefined);
});
