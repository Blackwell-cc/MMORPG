import { FASHION_ITEMS } from "../fashion.ts";
import {gearSets,combineSetOptions} from "./gear-sets.ts";
import { CAPS, type Quality } from "../data/meadow-quality.ts";
import { accessoryOf, accessoryPower } from "../data/accessories.ts";
// (G7.77 · แชมป์ ทีม G 19 ธ.ค. 2026 · แก้หัวไฟล์ G5.78 23 ธ.ค.) ค่าที่ได้จากอุปกรณ์ที่สวม: ฟังก์ชันกลางที่หน้าตัวละครและเซิร์ฟเวอร์ใช้ตัวเดียวกัน
// ค่าต่อชิ้นมาจาก data/training.ts (GEAR_STATS = gearBonusOf) · ของมีเกรดได้สเตตัสจาก FIELD_ATTRIBUTES และออปชันที่สุ่มได้ · ตีบวก (G8.35) และชุด (gear-sets) รวมใน activeGearTotals
// ห้ามตั้งตัวเลขเอง: ตัวเลขอุปกรณ์เป็นของเจ้าของ (ใส่ในตาราง data/ เมื่ออนุมัติแล้ว)
// เซิร์ฟเวอร์: rooms/gear.ts syncGearBonus เก็บ activeGearTotals ไว้ที่ seat.worn · ทาง Warrior ส่ง gearCombat(seat.worn) เข้าสูตร และ S2C.growth.stats รวมสเตตัสจากของ (equippedStats)
// ทาง Novice ใช้ seat.noviceGear() (atk matk def hp + MP MDEF สเตตัสจากของ G7.103 G7.108) · หน้าตัวละครแสดงตัวเลขจากเซิร์ฟเวอร์ และบอกว่าส่วนไหนมาจากอุปกรณ์ (ซ่อนเมื่อเป็น 0)

import { STAT_IDS } from "../data/growth.ts";
import { activeEquipment, equipmentOf, fitsSlot, EQUIPMENT_ITEM_IDS, type GearRole } from "../data/equipment.ts";
import { gearBonusOf, FIELD_ATTRIBUTES, FIXED_ATTRIBUTES } from "../data/training.ts";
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
  breakWindowPct?:number;
  bonus?: Partial<Record<keyof typeof CAPS,number>>;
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
  [...EQUIPMENT_ITEM_IDS.flatMap<readonly [string,GearStatLine]>((id) => {
    const b = gearBonusOf(id);
    const stats = FIXED_ATTRIBUTES[id];
    return b || stats ? [[id,{...b,...(stats && {stats})}] as const] : [];
  }), ...FASHION_ITEMS.filter(item => item.stats).map(item => [item.id, {stats:item.stats}] as const)],
);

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
      for (const stat of STAT_IDS) out.stats[stat] += FIELD_ATTRIBUTES[e.itemTypeId]?.[stat] ?? 0;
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

/** (G7.75 ทีม H) ของที่สวมจริงต่อช่อง (หน้าตัวละครใช้ this.equipped) */
export interface WornGear {
  quality?: Quality;
  slot: string;
  itemTypeId: string;
  /** (G8.35) ระดับตีบวกของชิ้นนี้ */
  forgeLevel?: number;
}

/**
 * (G7.75 ทีม H) รวมเฉพาะของที่ใช้ได้กับอาชีพนี้ (activeEquipment ตามกฎมือ) ช่องละชิ้น · ตรงกับเซิร์ฟเวอร์ที่นับจาก PlayerState.gear
 * (เช่น Mage ที่เซฟเก่ายังสวมโล่ Warrior อยู่: โล่ไม่นับ)
 */
export function activeGearTotals(worn: Iterable<WornGear>, role: GearRole, table: Readonly<Record<string, GearStatLine>> = GEAR_STATS): GearTotals {
  const bySlot = new Map<string, WornGear>();
  for (const w of worn) if (w.itemTypeId) bySlot.set(w.slot, w);
  const active = [...bySlot.values()].filter(w => {
    const def = equipmentOf(w.itemTypeId);
    return (!def || fitsSlot(def, w.slot)) && activeEquipment(w.slot, w.itemTypeId, role);
  });
  const out = gearStatTotals(active, table);
  // (G8.35) ค่าตีบวกจากฟังก์ชันเดียวกับเซิร์ฟเวอร์ (forge.ts wornBonusTotals)
  for (const w of active) {
    const b = forgeBonusOf(w.itemTypeId, w.forgeLevel);
    if (b) for (const k of ["atk", "matk", "def", "hp"] as const) out[k] += b[k] ?? 0;
  }
  // (G7.193) พลังเดิมของเครื่องประดับบอส พลังเฉพาะเกรดส้ม และโบนัสเซ็ต บวกกับออปชันครั้งเดียวในเพดาน CAPS เดิม
  const powers = active.map(w => accessoryPower(w.itemTypeId, w.quality?.grade));
  // (G7.205) two rings add up like every other power; the hit itself keeps its own cap (rooms/monsters.ts shieldForHit)
  const breakWindowPct = active.reduce((sum, w) => sum + (accessoryOf(w.itemTypeId)?.passive?.breakWindowPct ?? 0), 0);
  if (breakWindowPct) out.breakWindowPct = breakWindowPct;
  const extra: NonNullable<GearTotals["bonus"]> = { ...gearSets(active).bonus };
  for (const power of powers) for (const [k, v] of Object.entries(power) as [keyof typeof CAPS, number][]) extra[k] = (extra[k] ?? 0) + v;
  if (Object.keys(extra).length) {
    const rolled = out.bonus ?? {};
    const combined = combineSetOptions(rolled, extra);
    out.hp += (combined.hp ?? 0) - (rolled.hp ?? 0);
    out.mp = (out.mp ?? 0) + (combined.mp ?? 0) - (rolled.mp ?? 0);
    out.bonus = combined;
  }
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
