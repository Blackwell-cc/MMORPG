import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCHER_VOLLEY } from "@upclass/shared/data/archer.ts";
import { volleyReady, volleyTapUntil } from "../src/logic/archer-volley.ts";

test("G5.109 the volley is asked for a moment before its cooldown ends, never earlier", () => {
  assert.equal(volleyReady(0, 0), true);
  assert.equal(volleyReady(1899, 2000), false);
  assert.equal(volleyReady(1900, 2000), true, "inside the server's 150 ms buffer");
});

test("G5.109 one tap during the cooldown is remembered until the volley can leave, even behind a normal shot", () => {
  const recovery = 800;
  assert.equal(volleyTapUntil(500, 9000, 0, recovery), 1350, "ready: the same short window as before");
  // tapped right after the cast: 2 s of cooldown, then at most one normal shot still in the air
  assert.ok(volleyTapUntil(500, 9000, 9000 + ARCHER_VOLLEY.cooldownMs, recovery) >= 500 + 2000 + recovery);
});

test("G5.109 scene wiring: own cooldown on the slot, normal shots while it cools down, one tap survives them", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(scene, /if \(skillId===VOLLEY\.id\) return cooldownFace\(this\.volleyReadyAt-this\.serverNow,ARCHER_VOLLEY\.cooldownMs\);/);
  assert.match(scene, /if \(e\.moveId === VOLLEY\.id\) this\.volleyReadyAt = e\.startedAt \+ ARCHER_VOLLEY\.cooldownMs;/);
  assert.match(scene, /wantsVolley && volleyReady\(this\.serverNow, this\.volleyReadyAt\) \? VOLLEY : wantsSeed/);
  assert.match(scene, /if \(id === VOLLEY\.id\) return volleyReady\(this\.serverNow, this\.volleyReadyAt\);/);
  assert.match(scene, /if \(requested === VOLLEY\) this\.volleyQueuedUntil = 0;/, "a normal shot does not eat the tap");
  assert.match(scene, /this\.volleyReadyAt = this\.tempestReady = 0;/, "a new map starts ready, like the other skills");
});
