// (G7.70 · แชมป์ ทีม G 19 ธ.ค. 2026) ค่าที่ได้จากอุปกรณ์ที่สวม: ฟังก์ชันกลางที่หน้าตัวละครใช้วันนี้ และเซิร์ฟเวอร์ใช้เมื่ออุปกรณ์มีค่าพลัง
// **วันนี้อุปกรณ์ยังไม่มีค่าพลัง** GEAR_STATS ว่าง จึงคืน 0 ทุกค่า · ห้ามตั้งค่าเอง: ใส่เมื่อเจ้าของอนุมัติตัวเลข (G7.13 และข้อเสนอ G7.66 ของ Codex)
// เมื่อมีค่าแล้ว เซิร์ฟเวอร์ส่ง gearCombat(...) เข้า warriorCombatStats และรวม stats ใน S2C.growth.stats เอง
// หน้าตัวละครแสดงตัวเลขจากเซิร์ฟเวอร์เสมอ และบอกว่าส่วนไหนมาจากอุปกรณ์ (ซ่อนเมื่อเป็น 0)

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
  stats: StatBlock;
  atk: number;
  def: number;
  matk: number;
  mdef: number;
  hp: number;
  mp: number;
}

/** ค่าต่อชนิดไอเทม (รหัสใน data/items.ts) · ว่างจนกว่าเจ้าของอนุมัติตัวเลข */
export const GEAR_STATS: Readonly<Record<string, GearStatLine>> = {};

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

/** ส่วนที่ warriorCombatStats รับ (input.gear) */
export function gearCombat(t: GearTotals): GearStats {
  return { atk: t.atk, def: t.def, matk: t.matk, mdef: t.mdef, hp: t.hp };
}

/** มีค่าไม่เป็น 0 สักค่าไหม */
export function hasGearStats(t: GearTotals): boolean {
  return STAT_IDS.some((id) => t.stats[id] !== 0) || COMBAT_KEYS.some((k) => t[k] !== 0);
}
