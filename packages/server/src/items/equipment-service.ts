import { meadowLevel } from "@upclass/shared/data/meadow-quality.ts";
// สวมและถอดอุปกรณ์ · เพิ่มโดย Session B 14 ธันวาคม 2026 (ต่อจากฐานข้อมูลรุ่น 7 ของหัวหน้า)
// ห้องตรวจสิ่งที่ห้องรู้ (ล้มอยู่ · เลเวลปัจจุบัน) ที่นี่ตรวจรูปข้อความ ชนิดสวมได้ไหม เลเวล แล้วให้ฐานข้อมูลทำรายการเดียว
// ช่อง เลเวลต่ำสุด (data/equipment.ts) เป็นค่าทดลอง ยังไม่อนุมัติ · ยังไม่มีผลกับการต่อสู้
//
// กันซ้ำ: คำขอเดิม (ผู้เล่น + requestId) ที่ยังทำอยู่ได้งานเดียวกัน · สำเร็จแล้วส่งซ้ำ = ผลเดิม แม้ปิดเปิดเซิร์ฟเวอร์ (ฐานข้อมูล)
import { isEquipSlot, type EquipFailReason, type EquippedItem, type EquipResult } from "@upclass/shared";
import { allowsEquipment, equipmentOf, isAccessorySlot, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import { accessorySlotFor, type GearPower } from "@upclass/shared/rules/gear-power.ts";
import type { WornGear } from "@upclass/shared/rules/gear-stats.ts";
import type { LootOptions } from "../loot/loot-service.ts";
import type { EquipJudge, EquipLedger, EquipRecord } from "../persistence/types.ts";
import { bagRulesOf, isRequestId } from "../shop/shop-service.ts";
import { once } from "./item-service.ts";
import { noviceModeOn } from "../growth/novice-mode.ts";

// Game entry points enable this before accepting clients, including non-account playtest servers.
// Standalone inventory tools can still dismantle fixtures without running a game.
let gameHandsRequired = false;
export function requireGameHands(): void { gameHandsRequired = true; }

/** ผลที่ตัดสินแล้ว (ห้องเติมกระเป๋าปัจจุบันตอนตอบ) */
export type EquipDecision = Omit<EquipResult, "inventory">;

/** ห้องส่งสถานะที่ห้องรู้มาด้วย · stackId / slot ยังไม่ตรวจรูป */
export interface EquipRequest {
  /** Resolved by the room. Never read this from the equip message. */
  role: EquipmentClass;
  requestId: string;
  playerId: string;
  kind: "equip" | "unequip";
  stackId?: unknown;
  slot?: unknown;
  /** เลเวลปัจจุบันของผู้เล่นในห้อง */
  level: number;
  /** ล้มอยู่ (ห้องทุ่งรู้ · เมืองส่ง false) */
  dead: boolean;
  /** (G7.205) พลังของตัวละครเมื่อสวมชุดนี้ (rooms/gear.ts seatGearPower) · เลือกว่าเครื่องประดับชิ้นไหนด้อยกว่า · ไม่ส่ง = เท่ากัน */
  power?: (worn: readonly WornGear[]) => GearPower;
}

export interface EquipmentService {
  getEquipped(playerId: string): Promise<EquippedItem[]>;
  /** สำเร็จแล้ว = ผลเดิมก่อนตรวจอย่างอื่น → ล้มอยู่ → รูปข้อความ → ฐานข้อมูล (ชนิดสวมได้ เลเวล กระเป๋า) */
  answer(input: EquipRequest): Promise<EquipDecision>;
}

export interface EquipmentOptions {
  /** กติกากระเป๋า (ชุดเดียวกับเก็บของ: createDurableServices ส่ง options.loot มาให้) */
  bag?: LootOptions;
}

export function createEquipmentService(ledger: EquipLedger, options: EquipmentOptions = {}): EquipmentService {
  const maxBagStacks = bagRulesOf(options.bag)("").maxBagStacks;
  const running = new Map<string, Promise<EquipDecision>>();

  const done = (r: EquipRecord): EquipDecision => ({ requestId: r.requestId, ok: true, slot: r.slot });

  async function run(input: EquipRequest): Promise<EquipDecision> {
    const { requestId, playerId, level } = input;
    const fail = (reason: EquipFailReason, slot?: EquipDecision["slot"]): EquipDecision =>
      slot ? { requestId, ok: false, reason, slot } : { requestId, ok: false, reason };
    const stored = await ledger.findEquip(playerId, requestId);
    if (stored) return done(stored);
    if (input.dead) return fail("dead");

    if (input.kind === "unequip") {
      if (!isEquipSlot(input.slot)) return fail("slot-empty");
      // G7.209 All player rooms share this gate. Replacement is a single commitEquip transaction.
      if ((gameHandsRequired || noviceModeOn()) && (input.slot === "right-hand" || input.slot === "left-hand")) return fail("weapon-required", input.slot);
      const outcome = await ledger.commitUnequip({ requestId, playerId, slot: input.slot, maxBagStacks });
      return "reason" in outcome ? fail(outcome.reason, input.slot) : done(outcome);
    }
    if (!isRequestId(input.stackId)) return fail("not-found");
    const slot = isAccessorySlot(input.slot) ? input.slot : undefined;
    const judge: EquipJudge = (itemTypeId, quality, worn) => {
      const def = equipmentOf(itemTypeId);
      if (!def || !allowsEquipment(def, input.role) || (quality && def.hand && input.role === "hunter-trainee")) return "not-equippable";
      if (level < (quality ? meadowLevel(itemTypeId) : def.minLevel)) return "level-too-low";
      return isAccessorySlot(def.slot) ? slot ?? accessorySlotFor(worn?.() ?? [], { itemTypeId, quality }, input.power ?? (() => [0, 0])) : def.slot;
    };
    const outcome = await ledger.commitEquip({ requestId, playerId, stackId: input.stackId, slot, judge, maxBagStacks });
    return "reason" in outcome ? fail(outcome.reason) : done(outcome);
  }

  return {
    getEquipped: (playerId) => ledger.getEquipped(playerId),
    answer: (input) => once(running, input, run),
  };
}
