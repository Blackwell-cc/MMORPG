// (G7.77 ทีม G) ค่าจากอุปกรณ์ที่สวม: วันนี้ทุกชิ้นให้ 0 (ยังไม่มีตัวเลขที่เจ้าของอนุมัติ) · ฟังก์ชันรวมค่าถูกเมื่อมีตาราง
import assert from "node:assert/strict";
import { test } from "node:test";
import { EQUIPMENT_ITEM_IDS } from "../../src/data/equipment.ts";
import { FASHION_ITEMS } from "../../src/fashion.ts";
import { STAT_IDS } from "../../src/data/growth.ts";
import { activeGearTotals, emptyGearTotals, gearCombat, gearStatTotals, GEAR_STATS, hasGearStats } from "../../src/rules/gear-stats.ts";
import { FIXED_ATTRIBUTES, gearBonusOf } from "../../src/data/training.ts";
import { ITEM } from "../../src/data/items.ts";
import { warriorCombatStats } from "../../src/rules/derived-stats.ts";

test("(G7.75) GEAR_STATS is the game's one table (data/training.ts gearBonusOf): owner-approved numbers only, items without a bonus sum to zero", () => {
  for (const id of EQUIPMENT_ITEM_IDS) assert.deepEqual(GEAR_STATS[id], FIXED_ATTRIBUTES[id] ? { ...gearBonusOf(id), stats: FIXED_ATTRIBUTES[id] } : gearBonusOf(id), id);
  assert.deepEqual(Object.keys(GEAR_STATS).sort(), [...EQUIPMENT_ITEM_IDS.filter((id) => gearBonusOf(id)), ...FASHION_ITEMS.filter(item => item.stats).map(item => item.id)].sort());
  const none = EQUIPMENT_ITEM_IDS.filter((id) => !gearBonusOf(id));
  assert.ok(none.length > 0);
  assert.deepEqual(gearStatTotals(none.map((itemTypeId) => ({ itemTypeId }))), emptyGearTotals());
  assert.equal(hasGearStats(gearStatTotals([{ itemTypeId: ITEM.trackerSword }])), true);
  assert.deepEqual(gearStatTotals([]), emptyGearTotals());
});

test("(G7.75) only gear the class can use counts, one per slot, like the server", () => {
  const worn = [
    { slot: "right-hand", itemTypeId: ITEM.trackerSword },
    { slot: "left-hand", itemTypeId: ITEM.travelerShield },
    { slot: "legs", itemTypeId: ITEM.travelerPants },
  ];
  const w = activeGearTotals(worn, "warrior");
  assert.deepEqual([w.atk, w.def, w.hp], [7, 5, 15]);
  const m = activeGearTotals(worn, "mage");
  assert.deepEqual([m.atk, m.def, m.hp], [0, 2, 0], "sword and shield are not Mage gear");
  assert.equal(activeGearTotals([{ slot: "left-hand", itemTypeId: ITEM.trackerSword }], "warrior").atk, 0, "wrong hand");
  assert.equal(activeGearTotals([{ slot: "right-hand", itemTypeId: ITEM.trackerSword }, { slot: "right-hand", itemTypeId: ITEM.trackerSword }], "warrior").atk, 7, "no stacking");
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

test("(G8.35) forge levels add through the same forge.ts function as the server, only on gear the class can use", async () => {
  const { wornBonusTotals, forgeBonusOf } = await import("../../src/data/forge.ts");
  const sword = { slot: "right-hand", itemTypeId: ITEM.trackerSword, forgeLevel: 6 };
  const shield = { slot: "left-hand", itemTypeId: ITEM.travelerShield, forgeLevel: 3 };
  const w = activeGearTotals([sword, shield], "warrior");
  assert.deepEqual([w.atk, w.def, w.hp, w.matk], [7 + 6, 3 + 3, 15, 0]);
  assert.deepEqual(wornBonusTotals([sword, shield]), { atk: w.atk, matk: w.matk, def: w.def, hp: w.hp });
  assert.deepEqual(activeGearTotals([sword], "mage"), emptyGearTotals(), "Mage cannot use the sword, so its +6 does not count");
  assert.deepEqual(forgeBonusOf(ITEM.leafStaff, 4), { matk: 4 });
  assert.deepEqual(forgeBonusOf(ITEM.acornBow, 2), { atk: 2 });
  for (const bad of [0, -1, 1.5, 11, undefined]) assert.equal(forgeBonusOf(ITEM.trackerSword, bad), undefined, String(bad));
});
