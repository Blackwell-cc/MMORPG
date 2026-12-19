// (G7.16 · แชมป์ 15 ธ.ค. 2026) ของที่สวมให้ผู้เล่นอื่นเห็น: PlayerState.gear (คีย์ = ช่อง EquipSlot ค่า = itemTypeId)
// เซิร์ฟเวอร์เป็นคนเขียนคนเดียว เอามาจากของที่สวมที่บันทึกไว้ (equipped_items) ไม่มีข้อความให้ผู้เล่นตั้งค่าเอง
// ใช้ทั้งห้องทุ่ง (FieldRoom) และเมือง (TownRoom): ตอนเข้าห้อง (onAuth อ่านมาก่อน) และทุกครั้งที่อ่านกระเป๋า (InventorySnapshot มี equipped)
import type { MapSchema } from "@colyseus/schema";
import { isEquipSlot, type EquippedItem, type InventorySnapshot } from "@upclass/shared";
import { activeEquipment, equipmentClassOf, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import type { GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { activeGearTotals, gearCombat } from "@upclass/shared/rules/gear-stats.ts";
import { seatCombatStats } from "../growth/combat-stats.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { ServerServices } from "../services.ts";
import type { PlayerState } from "./state.ts";

/** ทำให้ gear ตรงกับของที่สวม: ช่องที่ไม่ได้สวมลบคีย์ทิ้ง · ตั้งเฉพาะช่องที่เปลี่ยน (ไม่มีอะไรเปลี่ยน = ไม่ส่งอะไรเพิ่ม) */
const privateEquipment = new WeakMap<MapSchema<string>, readonly EquippedItem[]>();
export function syncGear(gear: MapSchema<string>, equipped: readonly EquippedItem[], role: EquipmentClass): void {
  privateEquipment.set(gear, equipped);
  const want = new Map<string, string>();
  for (const e of equipped) if (isEquipSlot(e.slot) && e.itemTypeId && activeEquipment(e.slot, e.itemTypeId, role)) want.set(e.slot, e.itemTypeId);
  for (const slot of [...gear.keys()]) if (!want.has(slot)) gear.delete(slot);
  for (const [slot, itemTypeId] of want) if (gear.get(slot) !== itemTypeId) gear.set(slot, itemTypeId);
}

/** เปิดหน้าใหม่รับช่วงตัวละคร (PlayerState ตัวใหม่): ลอกของที่สวมจากตัวเดิม */
export function copyGear(from: PlayerState, to: PlayerState): void {
  syncGear(to.gear, privateEquipment.get(from.gear) ?? [...from.gear.entries()].map(([slot, itemTypeId]) => ({ slot, itemTypeId, stackId: "" }) as EquippedItem), equipmentClassOf(to));
}

/**
 * อ่านกระเป๋าแล้วอัปเดต gear ตามลำดับที่เริ่มอ่าน (หนึ่งตัวต่อตัวละครต่อห้อง)
 * SQLite อ่านจบตอนเรียก (ดู inventory-snapshot.ts) ลำดับที่เริ่มอ่าน = ลำดับข้อมูล
 * ผลที่อ่านก่อนแต่ await จบทีหลัง จึงไม่ทับผลที่ใหม่กว่า (ช่องที่เพิ่งถอดไม่กลับมาโผล่)
 */
export class GearReads {
  private started = 0;
  private applied = 0;

  /** target อ่านหลัง await เพราะระหว่างรออาจเปลี่ยนตัว PlayerState (รับช่วงตัวละคร) หรือออกจากห้องแล้ว (undefined = ไม่ต้องตั้ง) */
  async snapshot(services: ServerServices, playerId: string, target: () => PlayerState | undefined): Promise<InventorySnapshot> {
    const ticket = ++this.started;
    const inventory = await inventorySnapshot(services, playerId);
    if (ticket > this.applied) {
      this.applied = ticket;
      const state = target();
      if (state) syncGear(state.gear, inventory.equipped ?? [], equipmentClassOf(state));
    }
    return inventory;
  }
}

/** ตอนเข้าห้อง (onAuth): ของที่สวมที่บันทึกไว้ · ไม่มีบริการสวมใส่ (ตัวจำลอง) = ว่าง */
export async function loadEquipped(services: ServerServices, playerId: string): Promise<EquippedItem[]> {
  return (await services.equipment?.getEquipped(playerId)) ?? [];
}

// ---------- (G7.75 · แชมป์ ทีม H 19 ธ.ค. 2026) ค่าพลังจากอุปกรณ์ ----------

/** ค่าจากของที่สวมตอนนี้ (PlayerState.gear มีแต่ของที่ใช้ได้แล้ว · กรอง activeEquipment ซ้ำอีกชั้น) */
export function gearStatsOf(state: PlayerState): GearStats {
  const worn = privateEquipment.get(state.gear) ?? [...state.gear.entries()].map(([slot, itemTypeId]) => ({ slot, itemTypeId }));
  return gearCombat(activeGearTotals(worn, equipmentClassOf(state)));
}

const GEAR_KEYS = ["atk", "def", "matk", "mdef", "hp", "mp"] as const;
const sameGear = (a: GearStats, b: GearStats) => GEAR_KEYS.every((k) => (a[k] ?? 0) === (b[k] ?? 0)) && JSON.stringify(a.bonus) === JSON.stringify(b.bonus);

/**
 * ของที่สวมเปลี่ยน (หรือเข้าห้อง): ตั้ง seat.gear ใหม่จาก PlayerState.gear · ส่ง S2C.growth รอบหน้า · HP สูงสุดตาม
 * HP ไม่ฟื้นจากการสวม: เต็มอยู่ = เต็มต่อ · ไม่เต็ม = เท่าเดิม (ไม่เกินสูงสุดใหม่) · ถอดสวมวนจึงไม่ได้ HP เพิ่ม
 * คิดจากของที่สวมล้วน ไม่สะสม: สวมซ้ำ ส่งซ้ำ หรือรับช่วงตัวละครได้ค่าเดิม · สวิตช์ปิดหรือ Mage/Archer ทดลอง HP สูงสุดไม่เปลี่ยน
 * คืน true เมื่อค่าพลังที่ใช้จริงเปลี่ยน (สวิตช์ปิดหรือ Mage/Archer ทดลอง: เก็บค่าไว้เฉย ๆ ไม่แตะ HP ไม่ส่งอะไร = เกมวันนี้)
 */
export function refreshSeatGear(seat: GrowthSeat, state: PlayerState): boolean {
  const gear = gearStatsOf(state);
  if (sameGear(seat.gear, gear)) return false;
  seat.setGear(gear);
  if (!seat.gearLive) return false;
  seat.markDirty();
  const max = seatCombatStats(seat, state.level).maxHp;
  if (state.hp > 0) state.hp = state.hp >= state.maxHp ? max : Math.min(max, state.hp);
  state.maxHp = max;
  return true;
}
