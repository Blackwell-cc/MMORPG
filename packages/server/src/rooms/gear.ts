import { activeGearTotals, gearCombat, type WornGear } from "@upclass/shared/rules/gear-stats.ts";
import { gearPower, type GearPower } from "@upclass/shared/rules/gear-power.ts";
import { noviceClassOf, noviceCombat } from "@upclass/shared/rules/novice.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";
import { seatCombatStats } from "../growth/combat-stats.ts";
// (G7.16 · แชมป์ 15 ธ.ค. 2026) ของที่สวมให้ผู้เล่นอื่นเห็น: PlayerState.gear (คีย์ = ช่อง EquipSlot ค่า = itemTypeId)
// เซิร์ฟเวอร์เป็นคนเขียนคนเดียว เอามาจากของที่สวมที่บันทึกไว้ (equipped_items) ไม่มีข้อความให้ผู้เล่นตั้งค่าเอง
// ใช้ทั้งห้องทุ่ง (FieldRoom) และเมือง (TownRoom): ตอนเข้าห้อง (onAuth อ่านมาก่อน) และทุกครั้งที่อ่านกระเป๋า (InventorySnapshot มี equipped)
import type { MapSchema } from "@colyseus/schema";
import { isEquipSlot, type EquippedItem, type InventorySnapshot } from "@upclass/shared";
import { activeEquipment, equipmentClassOf, holdsBow, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { ServerServices } from "../services.ts";
import type { PlayerState } from "./state.ts";

/** ทำให้ gear ตรงกับของที่สวม: ช่องที่ไม่ได้สวมลบคีย์ทิ้ง · ตั้งเฉพาะช่องที่เปลี่ยน (ไม่มีอะไรเปลี่ยน = ไม่ส่งอะไรเพิ่ม) */
const privateEquipment = new WeakMap<MapSchema<string>, readonly EquippedItem[]>();
export function syncGear(gear: MapSchema<string>, equipped: readonly EquippedItem[], role: EquipmentClass, levels?: MapSchema<number>): void {
  privateEquipment.set(gear, equipped);
  const want = new Map<string, string>();
  for (const e of equipped) if (isEquipSlot(e.slot) && e.itemTypeId && activeEquipment(e.slot, e.itemTypeId, role)) want.set(e.slot, e.itemTypeId);
  if (levels) {
    for (const slot of [...levels.keys()]) if (!want.has(slot)) levels.delete(slot);
    for (const e of equipped) {
      if (!want.has(e.slot)) continue;
      if (e.forgeLevel) levels.set(e.slot, e.forgeLevel);
      else if (levels.has(e.slot)) levels.delete(e.slot);
    }
  }
  for (const slot of [...gear.keys()]) if (!want.has(slot)) gear.delete(slot);
  for (const [slot, itemTypeId] of want) if (gear.get(slot) !== itemTypeId) gear.set(slot, itemTypeId);
}

/** เปิดหน้าใหม่รับช่วงตัวละคร (PlayerState ตัวใหม่): ลอกของที่สวมจากตัวเดิม */
export function copyGear(from: PlayerState, to: PlayerState): void {
  to.fashion = from.fashion;
  syncGear(to.gear, privateEquipment.get(from.gear) ?? [...from.gear.entries()].map(([slot, itemTypeId]) => ({ slot, itemTypeId, stackId: "", forgeLevel: from.forgeLevels.get(slot) }) as EquippedItem), equipmentClassOf(to), to.forgeLevels);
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
      if (state) syncGear(state.gear, inventory.equipped ?? [], equipmentClassOf(state), state.forgeLevels);
    }
    return inventory;
  }
}

/** (G7.205) พลังของตัวละครนี้ถ้าสวมชุด worn ด้วยแต้มและสกิลที่มีจริง · ตัวละครแบบเดิม (ไม่ใช่ทาง Novice) = เท่ากันทุกชุด */
export function seatGearPower(p: PlayerState, seat: GrowthSeat, worn: readonly WornGear[]): GearPower {
  if (!seat.noviceProfile) return [0, 0];
  const job = noviceClassOf(seat.jobId);
  const gear = activeGearTotals(worn, equipmentClassOf(p));
  return gearPower(noviceCombat(p.level, job, seat.noviceAdded(), { ...gearCombat(gear), stats: gear.stats }), gear, job === "mage" || job === "cleric" || job === "soul-binder", p.level);
}

/** ตอนเข้าห้อง (onAuth): ของที่สวมที่บันทึกไว้ · ไม่มีบริการสวมใส่ (ตัวจำลอง) = ว่าง */
export async function loadEquipped(services: ServerServices, playerId: string): Promise<EquippedItem[]> {
  return (await services.equipment?.getEquipped(playerId)) ?? [];
}

// G8.33 Read only the server's active loadout. Equipping HP gear must never heal on swap.
// (G7.75 แชมป์ ทีม H) ทางเดียวของค่าจากอุปกรณ์ทุกชิ้น (ของฝึกหัดและของเดิม G7.66) · PlayerState.gear มีแต่ของที่ใช้ได้ (syncGear)
// HP สูงสุดคิดใหม่ทั้งก้อนจาก seatCombatStats (สูตรเดียวกับตอนเข้าห้องและเลื่อนเลเวล) · HP ปัจจุบันไม่เพิ่ม ลดเมื่อเกินเท่านั้น
// คิดจากของที่สวมล้วน: อ่านซ้ำ ส่งคำขอซ้ำ หรือถอดสวมวนได้ค่าเดิม ไม่สะสม · คืน true เมื่อค่าเปลี่ยน
export function syncGearBonus(p: PlayerState, seat: GrowthSeat, initial = false): boolean {
  const worn = privateEquipment.get(p.gear) ?? [...p.gear.entries()].map(([slot,itemTypeId]) => ({slot,itemTypeId,forgeLevel:p.forgeLevels.get(slot)}));
  const role = equipmentClassOf(p);
  const next = activeGearTotals(worn, role);
  // (G5.78) เนตรเวหานับ DEX เมื่อถือธนู: ตั้งก่อนเทียบค่าอุปกรณ์ เพราะสลับธนูกับมือว่างอาจได้ค่าอุปกรณ์เท่าเดิม
  const bow = holdsBow(worn.find((w) => w.slot === "right-hand")?.itemTypeId, role);
  const bowChanged = bow !== seat.bowWorn;
  seat.bowWorn = bow;
  if (!bowChanged && JSON.stringify(next) === JSON.stringify(seat.worn)) return false;
  seat.setGear(next, initial);
  seat.markDirty();
  const max = seatCombatStats(seat, p.level).maxHp;
  p.hp = Math.min(p.hp, max);
  p.maxHp = max;
  return true;
}
