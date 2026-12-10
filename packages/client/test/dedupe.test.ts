import { test } from "node:test";
import assert from "node:assert/strict";
import { hitKey, rewardKey, SeenOnce } from "../src/logic/dedupe.ts";

const hit = (actionId: string, hitIndex: number, targetId: string) => ({ actionId, hitIndex, targetId });

test("damage number shows exactly once per (actionId, hitIndex, targetId)", () => {
  const seen = new SeenOnce();
  const events = [
    hit("a1", 0, "m1"),
    hit("a1", 0, "m1"), // duplicate message
    hit("a1", 0, "m2"), // same swing, second target
    hit("a1", 1, "m1"), // second beat of the same move
    hit("a2", 0, "m1"), // a different action
    hit("a1", 1, "m1"), // duplicate again
  ];
  const shown = events.filter((e) => seen.first(hitKey(e)));
  assert.deepEqual(shown, [hit("a1", 0, "m1"), hit("a1", 0, "m2"), hit("a1", 1, "m1"), hit("a2", 0, "m1")]);
});

test("hit keys never collide between different parts", () => {
  assert.notEqual(hitKey(hit("a1", 12, "m3")), hitKey(hit("a11", 2, "m3")));
  assert.notEqual(hitKey(hit("a", 1, "1m")), hitKey(hit("a1", 1, "m")));
});

test("reward key is per player per monster", () => {
  const seen = new SeenOnce();
  assert.equal(seen.first(rewardKey({ playerId: "p1", monsterId: "m1" })), true);
  assert.equal(seen.first(rewardKey({ playerId: "p1", monsterId: "m1" })), false);
  assert.equal(seen.first(rewardKey({ playerId: "p1", monsterId: "m2" })), true);
});

test("seen-once forgets the oldest keys past its capacity", () => {
  const seen = new SeenOnce(3);
  for (const k of ["a", "b", "c", "d"]) assert.equal(seen.first(k), true);
  assert.equal(seen.size, 3);
  assert.equal(seen.first("d"), false);
  assert.equal(seen.first("a"), true, "oldest key was forgotten");
});
