// (G7.72 · แชมป์ ทีม G 19 ธ.ค. 2026) ค่าที่ได้จากอุปกรณ์ที่สวม: ฟังก์ชันกลางที่หน้าตัวละครใช้วันนี้ และเซิร์ฟเวอร์ใช้เมื่ออุปกรณ์มีค่าพลัง
// (G7.75 ทีม H 19 ธ.ค. 2026) GEAR_STATS = ค่าทดลองของอุปกรณ์ทุ่งใบอ่อนที่เจ้าของรับ (data/gear-stats.ts · ข้อเสนอ G7.66) · ห้ามตั้งค่าเอง
// เซิร์ฟเวอร์รวมเฉพาะของที่ใช้ได้จริง (activeGearTotals) แล้วส่ง gearCombat(...) เข้า warriorCombatStats (ห้องทุ่งและเมือง)
// หน้าตัวละครใช้ appliedGearTotals: ตัวเลขเดียวกับที่เซิร์ฟเวอร์ใช้ (สวิตช์ปิด สเตตัสจากอุปกรณ์ยังไม่ใช้ = 0)
// หน้าตัวละครแสดงตัวเลขจากเซิร์ฟเวอร์เสมอ และบอกว่าส่วนไหนมาจากอุปกรณ์ (ซ่อนเมื่อเป็น 0)

import { CAPS, type Quality } from "../data/meadow-quality.ts";
import { activeEquipment, type EquipmentClass } from "../data/equipment.ts";
import { MEADOW_GEAR_STATS } from "../data/gear-stats.ts";
import { STAT_IDS } from "../data/growth.ts";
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
  bonus?: Partial<Record<keyof typeof CAPS,number>>;
  stats: StatBlock;
  atk: number;
  def: number;
  matk: number;
  mdef: number;
  hp: number;
  mp: number;
}

/** ค่าต่อชนิดไอเทม (รหัสใน data/items.ts) · ค่าทดลองที่เจ้าของรับ (G7.75 จาก G7.66) */
export const GEAR_STATS: Readonly<Record<string, GearStatLine>> = MEADOW_GEAR_STATS;

const COMBAT_KEYS = ["atk", "def", "matk", "mdef", "hp", "mp"] as const;
const num = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) ? n : 0);

export function emptyGearTotals(): GearTotals {
  return { stats: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 }, atk: 0, def: 0, matk: 0, mdef: 0, hp: 0, mp: 0 };
}

/** รวมค่าของที่สวม · ชนิดที่ไม่มีในตาราง = 0 · table ใส่ได้เพื่อทดสอบ */
export function gearStatTotals(equipped: readonly { itemTypeId: string; quality?: Quality }[], table: Readonly<Record<string, GearStatLine>> = GEAR_STATS): GearTotals {
  const out = emptyGearTotals();
  const seen = new Set<string>();
  for (const e of equipped) {
    const line = Object.hasOwn(table, e.itemTypeId) ? table[e.itemTypeId] : undefined;
    if (!line) continue;
    if (e.quality) {
      if (seen.has(e.quality.instanceId)) continue;
      seen.add(e.quality.instanceId);
      const bonus = out.bonus ??= {};
      for (const {id,value} of e.quality.options) {
        bonus[id] = Math.min(CAPS[id], (bonus[id] ?? 0) + value);
      }
    }
    for (const id of STAT_IDS) out.stats[id] += num(line.stats?.[id]);
    for (const k of COMBAT_KEYS) out[k] += num(line[k]);
  }
  out.hp += out.bonus?.hp ?? 0;
  out.mp += out.bonus?.mp ?? 0;
  return out;
}

/** ส่วนที่ warriorCombatStats รับ (input.gear) */
export function gearCombat(t: GearTotals): GearStats {
  return { atk: t.atk, def: t.def, matk: t.matk, mdef: t.mdef, hp: t.hp, ...(t.mp && {mp:t.mp}), ...(t.bonus && {bonus:t.bonus}) };
}

/** มีค่าไม่เป็น 0 สักค่าไหม */
export function hasGearStats(t: GearTotals): boolean {
  return STAT_IDS.some((id) => t.stats[id] !== 0) || COMBAT_KEYS.some((k) => t[k] !== 0);
}

/** ของที่สวมหนึ่งช่อง (equipped ของกระเป๋า หรือ PlayerState.gear) */
export interface WornGear {
  quality?: Quality;
  slot: string;
  itemTypeId: string;
}

/**
 * (G7.75 ทีม H) รวมเฉพาะของที่ใช้ได้จริงตาม activeEquipment (HAND_RULES) · ของผิดอาชีพหรือของเก่าในเซฟ = 0
 * ช่องละชิ้น: ช่องซ้ำในรายการนับชิ้นสุดท้ายชิ้นเดียว (สวมซ้ำหรือส่งซ้ำไม่ซ้อนโบนัส)
 */
export function activeGearTotals(worn: Iterable<WornGear>, role: EquipmentClass, table: Readonly<Record<string, GearStatLine>> = GEAR_STATS): GearTotals {
  const bySlot = new Map<string, WornGear>();
  for (const w of worn) if (w.itemTypeId) bySlot.set(w.slot, w);
  const active = [...bySlot.values()].filter(w => activeEquipment(w.slot, w.itemTypeId, role));
  return gearStatTotals(active, table);
}

/**
 * (G7.75 ทีม H) ส่วนที่เซิร์ฟเวอร์ใช้จริงตอนนี้ (หน้าตัวละครแสดงตัวนี้ จึงตรงกับเซิร์ฟเวอร์)
 * live = S2C.growth.combat.live · ปิด = 0 ทุกค่า
 * MP และสเตตัส (STR ฯลฯ) จากอุปกรณ์ยังไม่มีผลบนเซิร์ฟเวอร์ = 0
 */
export function appliedGearTotals(worn: Iterable<WornGear>, role: EquipmentClass, live: boolean, table: Readonly<Record<string, GearStatLine>> = GEAR_STATS): GearTotals {
  if (!live) return emptyGearTotals();
  const t = activeGearTotals(worn, role, table);
  return { ...t, stats: emptyGearTotals().stats };
}
