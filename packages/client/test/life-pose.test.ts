import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_COMBAT, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { lifeLockedUntil, lifePoseAt, samePose } from "../src/logic/life-pose.ts";
import { ActionGate } from "../src/logic/action-gate.ts";

const UP = PLAYER.getUpMs;
const opts = { getUpMs: UP };

test("standing player is alive (never fell, or got up long ago)", () => {
  assert.deepEqual(lifePoseAt({ hp: 80, downAt: 0, upAt: 0 }, 10_000, opts), { kind: "alive" });
  assert.deepEqual(lifePoseAt({ hp: 80, downAt: 0, upAt: 5_000 }, 10_000, opts), { kind: "alive" });
});

test("down counts from downAt and never goes negative when our clock is a bit behind", () => {
  assert.deepEqual(lifePoseAt({ hp: 0, downAt: 9_000, upAt: 0 }, 9_250, opts), { kind: "down", elapsedMs: 250 });
  assert.deepEqual(lifePoseAt({ hp: 0, downAt: 9_000, upAt: 0 }, 8_990, opts), { kind: "down", elapsedMs: 0 });
});

test("get-up lasts PLAYER.getUpMs from upAt, then alive", () => {
  const p = { hp: 100, downAt: 0, upAt: 12_000 };
  assert.deepEqual(lifePoseAt(p, 12_000, opts), { kind: "getUp", elapsedMs: 0 });
  assert.deepEqual(lifePoseAt(p, 12_000 + UP - 1, opts), { kind: "getUp", elapsedMs: UP - 1 });
  assert.deepEqual(lifePoseAt(p, 12_000 + UP, opts), { kind: "alive" });
});

test("the later of downAt and upAt wins, so a stale field cannot flip the pose", () => {
  // ฟื้นแล้ว แต่เซิร์ฟเวอร์ไม่ได้ล้าง downAt: upAt ใหม่กว่า = กำลังลุก
  assert.equal(lifePoseAt({ hp: 100, downAt: 9_000, upAt: 12_000 }, 12_100, opts).kind, "getUp");
  // ล้มอีกรอบหลังลุก: downAt ใหม่กว่า = ล้ม
  assert.equal(lifePoseAt({ hp: 0, downAt: 20_000, upAt: 12_000 }, 20_100, opts).kind, "down");
});

test("older server without downAt: HP 0 still shows down, timed from when we first saw it", () => {
  assert.deepEqual(lifePoseAt({ hp: 0, downAt: 0, upAt: 0 }, 5_600, { getUpMs: UP, seenDownAt: 5_000 }), { kind: "down", elapsedMs: 600 });
  assert.deepEqual(lifePoseAt({ hp: 0, downAt: 0, upAt: 0 }, 5_600, opts), { kind: "down", elapsedMs: 0 });
});

test("locked while down (until the server revives us) and until get-up ends", () => {
  const down = { hp: 0, downAt: 9_000, upAt: 0 };
  assert.equal(lifeLockedUntil(down, lifePoseAt(down, 9_500, opts), UP), Number.POSITIVE_INFINITY);
  const up = { hp: 100, downAt: 0, upAt: 12_000 };
  assert.equal(lifeLockedUntil(up, lifePoseAt(up, 12_100, opts), UP), 12_000 + UP);
  assert.equal(lifeLockedUntil(up, lifePoseAt(up, 13_000, opts), UP), Number.NEGATIVE_INFINITY);
});

test("samePose ignores sub-millisecond changes only", () => {
  assert.ok(samePose({ kind: "alive" }, { kind: "alive" }));
  assert.ok(samePose({ kind: "down", elapsedMs: 10 }, { kind: "down", elapsedMs: 10.4 }));
  assert.ok(!samePose({ kind: "down", elapsedMs: 10 }, { kind: "down", elapsedMs: 12 }));
  assert.ok(!samePose({ kind: "down", elapsedMs: 10 }, { kind: "getUp", elapsedMs: 10 }));
  assert.ok(!samePose(undefined, { kind: "alive" }));
});

test("action gate sends no attack while down or getting up, and resumes when get-up ends", () => {
  const g = new ActionGate({
    basicMoveId: "warrior.basic",
    skillMoveId: WARRIOR_SKILL1.moveId,
    comboStages: WARRIOR_BASIC_COMBO.length,
    comboWindowMs: WARRIOR_COMBAT.comboWindowMs,
    sendEarlyMs: WARRIOR_COMBAT.inputBufferMs - 50,
  });
  g.lockUntil(Number.POSITIVE_INFINITY);
  assert.equal(g.plan("basic", 9_500), null, "down: no basic");
  assert.equal(g.plan("skill", 9_500), null, "down: no skill");
  g.lockUntil(12_000 + UP);
  assert.equal(g.plan("basic", 12_000 + UP - 1), null, "still getting up");
  assert.ok(g.plan("basic", 12_000 + UP), "arrives right when get-up ends: allowed");
  g.lockUntil(Number.NEGATIVE_INFINITY);
  assert.ok(g.plan("skill", 1_000));
  g.lockUntil(Number.POSITIVE_INFINITY);
  g.reset();
  assert.ok(g.plan("basic", 1_000), "reset clears the lock");
});
