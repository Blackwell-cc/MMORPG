// (G3.9 G3.10 แชมป์ ทีม H 25 ธ.ค. 2026) ค่าตั้งต้นตีหมู่ รหัสจังหวะตัวข้าง และกติกามอนเลเวลสูงกว่า
import { test } from "node:test";
import assert from "node:assert/strict";
import { GROUP_HITS, GROUP_HIT_INDEX, groupHitIndex, higherMonsterDamagePct, HIGHER_MONSTER, SHIELD_FLOW } from "../../src/data/group-combat.ts";

test("G3.9 side-hit ids start at 200 and never repeat across beats and targets", () => {
  const ids = new Set<number>();
  for (let beat = 0; beat < 12; beat++) for (let k = 0; k < GROUP_HITS.melee.maxTargets; k++) ids.add(groupHitIndex(beat, k));
  assert.equal(ids.size, 12 * GROUP_HITS.melee.maxTargets);
  assert.equal(Math.min(...ids), GROUP_HIT_INDEX);
  // archer and mage multi-hit ids (volley 0–2, split 100+, mage541 contact < 100) stay below
  assert.ok(GROUP_HIT_INDEX >= 200);
});

test("G3.9 G3.10 owner numbers: sides 70% sword / 50% ranged, at most 5, shield takes 65%, refill 5 s after the stun", () => {
  assert.deepEqual([GROUP_HITS.melee.sidePct, GROUP_HITS.melee.maxTargets, GROUP_HITS.ranged.sidePct, GROUP_HITS.ranged.radius], [70, 5, 50, 90]);
  assert.deepEqual([SHIELD_FLOW.splitPct, SHIELD_FLOW.refillAfterStunMs], [65, 5000]);
});

test("G3.10 a monster more than 2 levels above the player takes 22% less per extra level, never below 25%", () => {
  assert.deepEqual(HIGHER_MONSTER, { freeLevels: 2, perLevelPct: 22, floorPct: 25 });
  const row = (lv: number) => [8, 10, 12, 13, 14, 15, 16, 40].map((m) => higherMonsterDamagePct(lv, m));
  assert.deepEqual(row(10), [100, 100, 100, 78, 56, 34, 25, 25]);
  assert.deepEqual(row(1).slice(0, 2), [25, 25], "Lv 1 vs Lv 8 and 10");
  assert.equal(higherMonsterDamagePct(1, 3), 100);
  assert.equal(higherMonsterDamagePct(1, 4), 78);
});
