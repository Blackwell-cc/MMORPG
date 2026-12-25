import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hitKey, rewardKey, RoomSeen, SeenOnce } from "../src/logic/dedupe.ts";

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

test("reward key is per player per kill: a respawned monster keeps its id (G9.92)", () => {
  const seen = new SeenOnce();
  const reward = (monsterId: string, exp: number, level = 1) => ({ playerId: "p1", monsterId, level, exp });
  assert.equal(seen.first(rewardKey(reward("m1", 10))), true);
  assert.equal(seen.first(rewardKey(reward("m1", 10))), false, "same message twice");
  assert.equal(seen.first(rewardKey(reward("m2", 20))), true);
  assert.equal(seen.first(rewardKey(reward("m1", 30))), true, "m1 respawned and was killed again");
  assert.equal(seen.first(rewardKey(reward("m1", 10, 2))), true, "same exp after a level up");
});

test("G9.92: ids start again in every room, so a new room forgets the ones already shown", () => {
  const seen = new RoomSeen();
  const reward = { playerId: "p1", monsterId: "m1", level: 1, exp: 10 };
  const all = () => [seen.firstAction("a1"), seen.firstHit(hit("a1", 0, "m1")), seen.firstReward(reward)];
  assert.deepEqual(all(), [true, true, true]);
  assert.deepEqual(all(), [false, false, false], "same room: a repeated message is dropped");
  seen.roomChanged();
  assert.deepEqual(all(), [true, true, true], "after a warp the first answer must get through");
});

test("G9.92: the scene forgets them when it clears the old room", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  const clear = scene.slice(scene.indexOf("private clearWorld(): void {"));
  assert.match(clear.slice(0, clear.indexOf("\n  }")), /this\.roomSeen\.roomChanged\(\);/);
});

test("seen-once forgets the oldest keys past its capacity", () => {
  const seen = new SeenOnce(3);
  for (const k of ["a", "b", "c", "d"]) assert.equal(seen.first(k), true);
  assert.equal(seen.size, 3);
  assert.equal(seen.first("d"), false);
  assert.equal(seen.first("a"), true, "oldest key was forgotten");
});
