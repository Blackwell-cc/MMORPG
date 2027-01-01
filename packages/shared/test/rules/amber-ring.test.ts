// (G7.14 เจ้าของสั่ง 1 ม.ค. 2027) แหวนอำพันสวมเป็นเครื่องประดับได้ทุกอาชีพ และไม่ไปลดโอกาสของชิ้นอื่น
import assert from "node:assert/strict";
import { test } from "node:test";
import { gearCapOf } from "../../src/data/drop-rate.ts";
import { allowsEquipment, equipmentOf } from "../../src/data/equipment.ts";
import { ITEM, ITEM_TYPES, itemGrade } from "../../src/data/items.ts";
import { rollForestQuality, rollMeadowQuality } from "../../src/data/meadow-quality.ts";
import { MONSTER_TYPES } from "../../src/data/slime.ts";
import { dropOdds } from "../../src/rules/combat.ts";
import { activeGearTotals } from "../../src/rules/gear-stats.ts";
import { tradable } from "../../src/rules/tradable.ts";

const ROLES = ["novice", "warrior", "mage", "archer", "assassin", "cleric"] as const;
const worn = [{ slot: "accessory-1", itemTypeId: ITEM.amberRing }];

test("G7.14 แหวนอำพัน: ช่องเครื่องประดับ Lv.5 ทุกอาชีพ ยังม่วง แลกและขายได้เหมือนเดิม", () => {
  const def = equipmentOf(ITEM.amberRing)!;
  assert.equal(def.slot, "accessory-1");
  assert.equal(def.minLevel, 5);
  for (const role of ROLES) assert.ok(allowsEquipment(def, role), role);
  assert.equal(itemGrade(ITEM.amberRing), "epic");
  assert.equal(ITEM_TYPES[ITEM.amberRing]!.maxStack, 1);
  assert.ok(tradable(ITEM.amberRing));
});

test("G7.14 ค่าคงที่ VIT 2 LUK 2 HP 25 MP 15 เท่ากันทุกอาชีพ ไม่ต้องมีระดับคุณภาพ และต่ำกว่าแหวนบอส Lv.20", () => {
  for (const role of ROLES) {
    const t = activeGearTotals(worn, role);
    assert.deepEqual(t.stats, { str: 0, agi: 0, vit: 2, int: 0, dex: 0, luk: 2 }, role);
    assert.deepEqual([t.hp, t.mp, t.atk, t.matk, t.def, t.mdef], [25, 15, 0, 0, 0, 0], role);
  }
  const boss = activeGearTotals([{ slot: "accessory-1", itemTypeId: "oakheart-sovereign-ring" }], "warrior");
  assert.ok(boss.hp > 50 && (boss.mp ?? 0) > 30);
  assert.equal(rollMeadowQuality(ITEM.amberRing, "x", () => 0.5), undefined);
  assert.equal(rollForestQuality(ITEM.amberRing, "x", () => 0.5), undefined);
});

test("G7.14 โอกาสตกเท่าเดิม 0.05% และอุปกรณ์ชิ้นอื่นยังใช้เพดานเต็ม", () => {
  let full = 0;
  for (const t of Object.values(MONSTER_TYPES)) {
    if (t.boss || !t.drops.some((d) => d.itemTypeId === ITEM.amberRing)) continue;
    const odds = dropOdds(t.drops, t.level);
    assert.ok(Math.abs(odds.get(ITEM.amberRing)! - 0.0005) < 1e-12, t.typeId);
    const others = [...odds].reduce((n, [id, p]) => n + (id !== ITEM.amberRing && equipmentOf(id) ? p : 0), 0);
    if (Math.abs(others - gearCapOf(t.level)) < 1e-9) full++;
  }
  assert.ok(full >= 10, `ชนิดที่ยังได้เพดานเต็ม ${full}`);
});
