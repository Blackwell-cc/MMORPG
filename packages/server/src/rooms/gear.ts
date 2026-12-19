import { forgeStat } from "@upclass/shared/data/forge.ts";
import { trainingOf } from "@upclass/shared/data/training.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";
// (G7.16 · แชมป์ 15 ธ.ค. 2026) ของที่สวมให้ผู้เล่นอื่นเห็น: PlayerState.gear (คีย์ = ช่อง EquipSlot ค่า = itemTypeId)
// เซิร์ฟเวอร์เป็นคนเขียนคนเดียว เอามาจากของที่สวมที่บันทึกไว้ (equipped_items) ไม่มีข้อความให้ผู้เล่นตั้งค่าเอง
// ใช้ทั้งห้องทุ่ง (FieldRoom) และเมือง (TownRoom): ตอนเข้าห้อง (onAuth อ่านมาก่อน) และทุกครั้งที่อ่านกระเป๋า (InventorySnapshot มี equipped)
import type { MapSchema } from "@colyseus/schema";
import { isEquipSlot, type EquippedItem, type InventorySnapshot } from "@upclass/shared";
import { activeEquipment, equipmentClassOf, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { ServerServices } from "../services.ts";
import type { PlayerState } from "./state.ts";

/** ทำให้ gear ตรงกับของที่สวม: ช่องที่ไม่ได้สวมลบคีย์ทิ้ง · ตั้งเฉพาะช่องที่เปลี่ยน (ไม่มีอะไรเปลี่ยน = ไม่ส่งอะไรเพิ่ม) */
export function syncGear(gear: MapSchema<string>, equipped: readonly EquippedItem[], role: EquipmentClass, levels?: MapSchema<number>): void {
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
  syncGear(to.gear, [...from.gear.entries()].map(([slot, itemTypeId]) => ({ slot, itemTypeId, stackId: "", forgeLevel: from.forgeLevels.get(slot) }) as EquippedItem), equipmentClassOf(to), to.forgeLevels);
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

/** ตอนเข้าห้อง (onAuth): ของที่สวมที่บันทึกไว้ · ไม่มีบริการสวมใส่ (ตัวจำลอง) = ว่าง */
export async function loadEquipped(services: ServerServices, playerId: string): Promise<EquippedItem[]> {
  return (await services.equipment?.getEquipped(playerId)) ?? [];
}

// G8.33 Read only the server's active loadout. Equipping HP gear must never heal on swap.
export function syncTraining(p: PlayerState, seat: GrowthSeat): void {
  const next = { atk: 0, matk: 0, def: 0, hp: 0 };
  for (const [slot, id] of p.gear) {
    const forge = forgeStat(id);
    if (forge) next[forge.stat] += p.forgeLevels.get(slot) ?? 0;
    const item = trainingOf(id);
    if (!item) continue;
    next.atk += item.atk ?? 0;
    next.matk += item.matk ?? 0;
    next.hp += item.hp ?? 0;
    next.def += item.def ?? 0;
  }
  const prev = seat.training;
  if (next.hp === prev.hp && next.atk === prev.atk && next.matk === prev.matk && next.def === prev.def) return;
  p.maxHp = Math.max(1, p.maxHp + next.hp - prev.hp);
  p.hp = Math.min(p.hp, p.maxHp);
  seat.training = next;
  seat.dirty = true;
}
