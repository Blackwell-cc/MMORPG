// (G8.35 แชมป์ 19 ธ.ค. 2026) ค่าตีบวกเดินทางเดียวกับค่าอุปกรณ์: syncGear (ช่อง + ระดับ) → syncGearBonus
// สวม ถอด สวมคืน และตีบวกชิ้นที่สวมอยู่ คิดใหม่จากของที่สวมล้วน ไม่สะสม · HP สูงสุดเปลี่ยนได้แต่ HP ปัจจุบันไม่ฟื้นตอนสลับ
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EquippedItem } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { seatCombatStats } from "../../src/growth/combat-stats.ts";
import { PlayerState } from "../../src/rooms/state.ts";
import { syncGear, syncGearBonus } from "../../src/rooms/gear.ts";

const sword = (forgeLevel?: number): EquippedItem => ({ slot: "right-hand", itemTypeId: ITEM.trackerSword, stackId: "s1", forgeLevel });
const shield = (forgeLevel?: number): EquippedItem => ({ slot: "left-hand", itemTypeId: ITEM.travelerShield, stackId: "s2", forgeLevel });

test("G8.35 equip, forge while equipped, unequip and re-equip all go through syncGearBonus; swaps never heal", async () => {
  const seat = new GrowthSeat(await createMemoryGrowthLedger().loadGrowth("forge-gear"), 10);
  const p = new PlayerState();
  p.level = 10;
  const base = seatCombatStats(seat, 10);
  p.maxHp = base.maxHp;
  p.hp = 30;
  const wear = (items: EquippedItem[]) => { syncGear(p.gear, items, "warrior", p.forgeLevels); syncGearBonus(p, seat); return seatCombatStats(seat, 10); };

  let s = wear([sword(6), shield()]);
  assert.deepEqual([s.atk, s.def, p.maxHp, p.hp], [base.atk + 13, base.def + 3, base.maxHp + 15, 30]);
  // ส่งซ้ำ อ่านซ้ำ: ค่าเดิม ไม่สะสม
  s = wear([sword(6), shield()]);
  assert.equal(s.atk, base.atk + 13);
  // ตีบวกชิ้นที่สวมอยู่ +6 → +7 และโล่ +0 → +2
  s = wear([sword(7), shield(2)]);
  assert.deepEqual([s.atk, s.def, p.hp], [base.atk + 14, base.def + 5, 30]);
  // พลาดลดระดับ +7 → +6
  s = wear([sword(6), shield(2)]);
  assert.equal(s.atk, base.atk + 13);
  // ถอดทั้งหมด: กลับค่าเดิม ระดับตีบวกหายจาก PlayerState · HP ไม่ฟื้น
  s = wear([]);
  assert.deepEqual(s, base);
  assert.equal(p.forgeLevels.size, 0);
  assert.deepEqual([p.maxHp, p.hp], [base.maxHp, 30]);
  // สวมคืน: ระดับมากับของ ค่ากลับมาเท่าเดิม HP สูงสุดเพิ่มแต่ HP ปัจจุบันไม่เพิ่ม
  s = wear([sword(6), shield(2)]);
  assert.deepEqual([s.atk, s.def, p.maxHp, p.hp], [base.atk + 13, base.def + 5, base.maxHp + 15, 30]);
  // HP เต็มแล้วถอดโล่ HP: ลดตาม HP สูงสุด ไม่เกิน
  p.hp = p.maxHp;
  wear([sword(6)]);
  assert.deepEqual([p.maxHp, p.hp], [base.maxHp, base.maxHp]);
  // Mage ใส่ดาบ +6 ไม่ได้: ไม่นับทั้งตัวดาบและค่าตีบวก
  p.mageTrial = true; // อาชีพมาจาก PlayerState เหมือนในห้อง (equipmentClassOf) ทั้ง syncGear และ syncGearBonus
  syncGear(p.gear, [sword(6)], "mage", p.forgeLevels);
  syncGearBonus(p, seat);
  assert.deepEqual(seatCombatStats(seat, 10), base);
});
