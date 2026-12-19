// (G7.72 ทีม G) ค่าจากอุปกรณ์ที่สวม: วันนี้ทุกชิ้นให้ 0 (ยังไม่มีตัวเลขที่เจ้าของอนุมัติ) · ฟังก์ชันรวมค่าถูกเมื่อมีตาราง
import assert from "node:assert/strict";
import { test } from "node:test";
import { EQUIPMENT_ITEM_IDS } from "../../src/data/equipment.ts";
import { MEADOW_GEAR_STATS } from "../../src/data/gear-stats.ts";
import { STAT_IDS } from "../../src/data/growth.ts";
import { emptyGearTotals, gearCombat, gearStatTotals, GEAR_STATS, hasGearStats } from "../../src/rules/gear-stats.ts";
import { warriorCombatStats } from "../../src/rules/derived-stats.ts";

test("only owner-approved numbers: GEAR_STATS is the G7.66 meadow table (G7.75), every other equippable item sums to zero", () => {
  assert.equal(GEAR_STATS, MEADOW_GEAR_STATS, "fill only with owner-approved numbers (G7.13, G7.66)");
  const others = EQUIPMENT_ITEM_IDS.filter((id) => !Object.hasOwn(GEAR_STATS, id));
  const all = gearStatTotals(others.map((itemTypeId) => ({ itemTypeId })));
  assert.deepEqual(all, emptyGearTotals());
  assert.equal(hasGearStats(all), false);
  assert.deepEqual(gearStatTotals([]), emptyGearTotals());
});

test("sums every worn piece, ignores unknown ids and bad numbers", () => {
  const table = {
    "a.sword": { atk: 5, stats: { str: 2 } },
    "b.ring": { mdef: 1, mp: 10, stats: { int: 1, luk: 3 } },
    "c.bad": { atk: Number.NaN, hp: Infinity, stats: { vit: Number.NaN } },
  };
  const t = gearStatTotals([{ itemTypeId: "a.sword" }, { itemTypeId: "b.ring" }, { itemTypeId: "c.bad" }, { itemTypeId: "x.none" }, { itemTypeId: "toString" }], table);
  assert.deepEqual(t.stats, { str: 2, agi: 0, vit: 0, int: 1, dex: 0, luk: 3 });
  assert.deepEqual({ atk: t.atk, def: t.def, matk: t.matk, mdef: t.mdef, hp: t.hp, mp: t.mp }, { atk: 5, def: 0, matk: 0, mdef: 1, hp: 0, mp: 10 });
  assert.equal(hasGearStats(t), true);
  for (const id of STAT_IDS) assert.equal(typeof t.stats[id], "number");
});

test("gearCombat feeds derived-stats: zero gear changes nothing", () => {
  const input = { level: 12, jobId: "warrior", stats: { str: 9, vit: 7, int: 3 } };
  assert.deepEqual(warriorCombatStats({ ...input, gear: gearCombat(emptyGearTotals()) }, true), warriorCombatStats(input, true));
  const plus5 = warriorCombatStats({ ...input, gear: gearCombat({ ...emptyGearTotals(), atk: 5 }) }, true);
  assert.equal(plus5.atk, warriorCombatStats(input, true).atk + 5);
});
