import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceSpar, createSpar, DuelSeat } from "../../src/social/sparring.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import type { SeatView } from "../../src/party/party-service.ts";
function fighter(sessionId: string, x: number, maxHp = 100): SeatView {
  return {
    sessionId,
    playerId: sessionId,
    name: sessionId,
    level: 20,
    jobLevel: 10,
    disconnected: false,
    downAt: 0,
    x,
    y: 50,
    hp: 80,
    maxHp,
  };
}
test("5s countdown then 60s, radius in field units and centre fixed", () => {
  const a = fighter("a", 0),
    b = fighter("b", 100);
  const s = createSpar(1000, a, b);
  const p = new DuelSeat(s, 0);
  assert.equal(s.start, 6000);
  assert.equal(s.end, 66000);
  assert.equal(p.hit(100, 5999, "x"), 0);
  assert.equal(p.hit(100, 6000, "x"), Math.round(100 * SPAR.pvpMultiplier));
  a.x = 1000;
  assert.ok(p.inside({ x: 1010, y: 50 }));
  assert.ok(!p.inside({ x: 1011, y: 50 }));
  assert.equal(p.hit(100, 66000, "y"), 0);
  assert.equal(a.hp, 80);
});
test("no kill or further hits after reaching one practice HP", () => {
  const s = createSpar(0, fighter("a", 10), fighter("b", 100));
  const a = new DuelSeat(s, 0),
    b = new DuelSeat(s, 1);
  for (let i = 0; i < 1 / SPAR.actionCap + 1; i++) b.hit(1e6, 5000 + i, `x${i}`);
  assert.equal(b.self.hp, 1);
  assert.equal(s.winner, 0);
  assert.equal(a.hit(999, 5100, "y"), 0);
  advanceSpar(s, s.end);
  assert.equal(s.winner, 0);
});
test("timeout compares remaining fraction, not gear HP totals", () => {
  for (const [damage, winner] of [
    [0, "draw"],
    [50, 1],
  ] as const) {
    const s = createSpar(0, fighter("a", 10, 500), fighter("b", 30));
    new DuelSeat(s, 0).hit(damage, s.start, "x");
    advanceSpar(s, s.end);
    assert.equal(s.winner, winner);
  }
});
test("the damage cap counts the whole action, and healing shrinks like damage", () => {
  const s = createSpar(0, fighter("a", 10, 1000), fighter("b", 100, 1000)), a = new DuelSeat(s, 0);
  const cap = Math.floor(1000 * SPAR.actionCap);
  assert.equal([1, 2, 3].reduce((sum) => sum + a.hit(1e6, s.start, "volley"), 0), cap);
  assert.equal(a.hit(1e6, s.start, "next"), cap);
  assert.equal(a.heal(500, s.start), Math.round(500 * SPAR.pvpMultiplier));
  assert.equal(a.heal(1e6, s.start), 1000 - (1000 - 2 * cap + Math.round(500 * SPAR.pvpMultiplier)));
  assert.equal(a.heal(500, s.end), 0);
});
