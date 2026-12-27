import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceSpar, createSpar } from "../../src/social/sparring.ts";

test("spar ignores early, unknown and forged input and enforces separate action recovery and cooldown", () => {
  const s = createSpar(10, ["M04:2:0", "F05:0:1"]);
  const f = s.fighters[0];
  const { start } = s;
  assert.equal(f.appearance, "M04:2:0");
  advanceSpar(s, start - 1, 0, "heavy");
  for (const m of ["", "toString", "__proto__", { damage: 900 }, ["heavy"], 2, null]) advanceSpar(s, start, 0, m);
  assert.equal(f.move, null);
  advanceSpar(s, start, 0, "slash");
  advanceSpar(s, start + 200, 0, "heavy");
  assert.equal(f.move, "slash");
  advanceSpar(s, start + 550, 0, "heavy");
  assert.equal(f.move, null);
  assert.equal(s.fighters[1].hp, 84);
  advanceSpar(s, start + 830, 0, "slash");
  assert.equal(f.move, null);
  advanceSpar(s, start + 830, 0, "heavy");
  assert.equal(f.move, "heavy");
});

test("defense is evaluated at impact, even when a tick covers multiple events", () => {
  for (const [move, delay, hp] of [
    ["guard", 0, 65], ["guard", 200, 88], ["guard", 500, 88],
    ["dodge", 400, 65], ["dodge", 700, 100], ["dodge", 1060, 65],
  ] as const) {
    const s = createSpar(0);
    advanceSpar(s, s.start, 0, "heavy");
    advanceSpar(s, s.start + delay, 1, move);
    advanceSpar(s, s.start + 2000);
    assert.equal(s.fighters[1].hp, hp, move + " at " + delay);
    assert.equal(s.fighters[1].lastHit?.at, s.start + 1050);
  }
  const s = createSpar(0);
  advanceSpar(s, s.start, 1, "slash");
  advanceSpar(s, s.start + 300, 0, "guard");
  advanceSpar(s, s.start + 600);
  assert.equal(s.fighters[0].hp, 100);
});

test("PvP reduces each hit to 40%, caps heavy at 35% max HP, then stops at 1 HP", () => {
  const s = createSpar(0);
  for (const [i, expected, final] of [[0, 35, 65], [1, 35, 30], [2, 29, 1]] as const) {
    const now = s.start + i * 3000;
    advanceSpar(s, now, 0, "heavy");
    advanceSpar(s, now + 1050);
    assert.equal(s.fighters[1].lastHit?.damage, expected);
    assert.equal(s.fighters[1].hp, final);
    assert.equal(s.winner, i === 2 ? 0 : null);
  }
});

test("simultaneous knockout draws and an earlier knockout prevents retaliation on a delayed tick", () => {
  for (const [delay, winner] of [[0, "draw"], [1, 0]] as const) {
    const s = createSpar(0);
    for (let i = 0; i < 3; i++) {
      const now = s.start + i * 3000;
      advanceSpar(s, now, 0, "heavy");
      advanceSpar(s, now + delay, 1, "heavy");
    }
    advanceSpar(s, s.start + 8000);
    assert.equal(s.winner, winner);
    assert.equal(s.fighters[0].hp, delay ? 30 : 1);
    assert.equal(s.fighters[1].hp, 1);
    const final = structuredClone(s);
    advanceSpar(s, s.end, 1, "slash");
    assert.deepEqual(s, final);
  }
});

test("timeout counts attacks landing exactly at the deadline, skips later hits", () => {
  const s = createSpar(0);
  advanceSpar(s, s.end - 550, 1, "slash");
  advanceSpar(s, s.end - 500, 0, "slash");
  advanceSpar(s, s.end + 200);
  assert.equal(s.winner, 1);
  assert.equal(s.fighters[1].hp, 100);
  const idle = createSpar(0);
  advanceSpar(idle, idle.end);
  assert.equal(idle.winner, "draw");
});
