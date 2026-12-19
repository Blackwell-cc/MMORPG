// (G7.77 · แชมป์ ทีม G 19 ธ.ค. 2026) ค่าที่ได้จากอุปกรณ์ที่สวม: ฟังก์ชันกลางที่หน้าตัวละครใช้วันนี้ และเซิร์ฟเวอร์ใช้เมื่ออุปกรณ์มีค่าพลัง
// **วันนี้อุปกรณ์ยังไม่มีค่าพลัง** GEAR_STATS ว่าง จึงคืน 0 ทุกค่า · ห้ามตั้งค่าเอง: ใส่เมื่อเจ้าของอนุมัติตัวเลข (G7.13 และข้อเสนอ G7.66 ของ Codex)
// เมื่อมีค่าแล้ว เซิร์ฟเวอร์ส่ง gearCombat(...) เข้า warriorCombatStats และรวม stats ใน S2C.growth.stats เอง
// หน้าตัวละครแสดงตัวเลขจากเซิร์ฟเวอร์เสมอ และบอกว่าส่วนไหนมาจากอุปกรณ์ (ซ่อนเมื่อเป็น 0)

import { STAT_IDS } from "../data/growth.ts";
import { activeEquipment, EQUIPMENT_ITEM_IDS, type EquipmentClass } from "../data/equipment.ts";
import { gearBonusOf } from "../data/training.ts";
import { forgeBonusOf } from "../data/forge.ts";
import type { StatBlock } from "../services.ts";
import type { GearStats } from "./derived-stats.ts";

/** ค่าที่ของชิ้นหนึ่งให้ · ไม่ใส่ = 0 */
export interface GearStatLine {
  stats?: Partial<StatBlock>;
  atk?: number;
  def?: number;
  matk?: number;
  mdef?: number;
  hp?: number;
  mp?: number;
}

/** ผลรวมจากของที่สวมทั้งชุด */
export interface GearTotals {
  stats: StatBlock;
  atk: number;
  def: number;
  matk: number;
  mdef: number;
  hp: number;
  mp: number;
}

/**
 * ค่าต่อชนิดไอเทม (รหัสใน data/items.ts) · (G7.75 แชมป์ ทีม H 19 ธ.ค. 2026) มาจากตารางเดียวของเกม data/training.ts (gearBonusOf)
 * ตัวเดียวกับที่เซิร์ฟเวอร์ใช้ (rooms/gear.ts syncGearBonus): ของฝึกหัด G8.33 + ของเดิม G7.66 ที่เจ้าของรับ · ไม่มีตารางที่สอง
 */
export const GEAR_STATS: Readonly<Record<string, GearStatLine>> = Object.fromEntries(
  EQUIPMENT_ITEM_IDS.flatMap((id) => {
    const b = gearBonusOf(id);
    return b ? [[id, { ...b }] as const] : [];
  }),
);

const COMBAT_KEYS = ["atk", "def", "matk", "mdef", "hp", "mp"] as const;
const num = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) ? n : 0);

export function emptyGearTotals(): GearTotals {
  return { stats: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 }, atk: 0, def: 0, matk: 0, mdef: 0, hp: 0, mp: 0 };
}

/** รวมค่าของที่สวม · ชนิดที่ไม่มีในตาราง = 0 · table ใส่ได้เพื่อทดสอบ */
export function gearStatTotals(equipped: readonly { itemTypeId: string }[], table: Readonly<Record<string, GearStatLine>> = GEAR_STATS): GearTotals {
  const out = emptyGearTotals();
  for (const e of equipped) {
    const line = Object.hasOwn(table, e.itemTypeId) ? table[e.itemTypeId] : undefined;
    if (!line) continue;
    for (const id of STAT_IDS) out.stats[id] += num(line.stats?.[id]);
    for (const k of COMBAT_KEYS) out[k] += num(line[k]);
  }
  return out;
}

/** (G7.75 ทีม H) ของที่สวมจริงต่อช่อง (หน้าตัวละครใช้ this.equipped) */
export interface WornGear {
  slot: string;
  itemTypeId: string;
  /** (G8.35) ระดับตีบวกของชิ้นนี้ */
  forgeLevel?: number;
}

/**
 * (G7.75 ทีม H) รวมเฉพาะของที่ใช้ได้กับอาชีพนี้ (activeEquipment ตามกฎมือ) ช่องละชิ้น · ตรงกับเซิร์ฟเวอร์ที่นับจาก PlayerState.gear
 * (เช่น Mage ที่เซฟเก่ายังสวมโล่ Warrior อยู่: โล่ไม่นับ)
 */
export function activeGearTotals(worn: Iterable<WornGear>, role: EquipmentClass, table: Readonly<Record<string, GearStatLine>> = GEAR_STATS): GearTotals {
  const bySlot = new Map<string, WornGear>();
  for (const w of worn) if (w.itemTypeId) bySlot.set(w.slot, w);
  const active: WornGear[] = [];
  for (const [slot, w] of bySlot) if (activeEquipment(slot, w.itemTypeId, role)) active.push(w);
  const out = gearStatTotals(active, table);
  // (G8.35) ค่าตีบวกจากฟังก์ชันเดียวกับเซิร์ฟเวอร์ (forge.ts wornBonusTotals)
  for (const w of active) {
    const b = forgeBonusOf(w.itemTypeId, w.forgeLevel);
    if (b) for (const k of ["atk", "matk", "def", "hp"] as const) out[k] += b[k] ?? 0;
  }
  return out;
}

/** ส่วนที่ warriorCombatStats รับ (input.gear) */
export function gearCombat(t: GearTotals): GearStats {
  return { atk: t.atk, def: t.def, matk: t.matk, mdef: t.mdef, hp: t.hp };
}

/** มีค่าไม่เป็น 0 สักค่าไหม */
export function hasGearStats(t: GearTotals): boolean {
  return STAT_IDS.some((id) => t.stats[id] !== 0) || COMBAT_KEYS.some((k) => t[k] !== 0);
}
