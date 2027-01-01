// คลัง N10: ฝากและถอนของ · เพิ่มโดย will 14 ธันวาคม 2026 (ฐานข้อมูลรุ่น 9)
// ห้องตรวจสิ่งที่ห้องรู้ (NPC และระยะ) ที่นี่ตรวจรูปข้อความ แล้วให้ฐานข้อมูลย้ายของในรายการเดียว
// จำนวนช่อง (STORAGE_SLOTS) เป็นค่าทดลอง รอเจ้าของ · ไม่มีค่าฝาก · คลังผูกกับ playerId เท่านั้น (ไม่ดูเลเวล อาชีพ แมพ)
//
// กันซ้ำ: คำขอเดิม (ผู้เล่น + requestId) ที่ยังทำอยู่ได้งานเดียวกัน · สำเร็จแล้วส่งซ้ำ = ผลเดิม แม้ปิดเปิดเซิร์ฟเวอร์ (ฐานข้อมูล)
import type { StorageFailReason, StorageResult, StorageSnapshot } from "@upclass/shared";
import { STORAGE_SLOTS, type StorageScope } from "@upclass/shared/data/storage.ts";
import { itemStackCap, type LootOptions } from "../loot/loot-service.ts";
import type { StorageLedger, StorageRecord } from "../persistence/types.ts";
import { bagRulesOf, isRequestId } from "../shop/shop-service.ts";
import { once } from "./item-service.ts";

/** ผลที่ตัดสินแล้ว (ห้องเติมกระเป๋าและคลังปัจจุบันตอนตอบ) */
export type StorageDecision = Omit<StorageResult, "inventory" | "storage">;

/** ห้องส่งผลตรวจ NPC/ระยะมาด้วย · stackId / slot / qty ยังไม่ตรวจรูป */
export interface StorageRequest {
  requestId: string;
  playerId: string;
  kind: "deposit" | "withdraw" | "access";
  scope?: StorageScope;
  expectedRevision?: unknown;
  action?: unknown;
  stackId?: unknown;
  slot?: unknown;
  qty: unknown;
  /** ห้องตรวจเจ้าหน้าที่คลังและระยะแล้ว: null = ผ่าน */
  place: "too-far" | "not-storage" | null;
}

export interface StorageService {
  /** คลังทั้งใบของผู้เล่น (จำนวนช่องทั้งหมด + ช่องที่มีของ) */
  snapshot(playerId: string): Promise<StorageSnapshot>;
  introduce(playerId: string): Promise<boolean>;
  /** สำเร็จแล้ว = ผลเดิมก่อนตรวจอย่างอื่น → NPC/ระยะ → รูปข้อความ → ฐานข้อมูล (ของ จำนวน ช่อง กระเป๋า) */
  answer(input: StorageRequest): Promise<StorageDecision>;
}

export interface StorageOptions {
  /** กติกากระเป๋าตอนถอน (ชุดเดียวกับเก็บของ: createDurableServices ส่ง options.loot มาให้) */
  bag?: LootOptions;
  /** จำนวนช่องคลัง (ทดสอบ) · ไม่ใส่ = STORAGE_SLOTS */
  maxSlots?: number;
  /** กองละสูงสุดในคลัง (ทดสอบ) · ไม่ใส่ = maxStack ในตารางของ (เท่ากระเป๋า) */
  stackCap?: (itemTypeId: string) => number;
}

export function createStorageService(ledger: StorageLedger, options: StorageOptions = {}): StorageService {
  const bagRules = bagRulesOf(options.bag);
  const maxSlots = options.maxSlots ?? STORAGE_SLOTS;
  const stackCap = options.stackCap ?? itemStackCap;
  const running = new Map<string, Promise<StorageDecision>>();

  const done = (r: StorageRecord): StorageDecision => ({ requestId: r.requestId, ok: true, kind: r.kind, itemTypeId: r.itemTypeId, qty: r.qty });

  async function run(input: StorageRequest): Promise<StorageDecision> {
    const { requestId, playerId, kind, qty } = input;
    const fail = (reason: StorageFailReason, itemTypeId = ""): StorageDecision => ({ requestId, ok: false, reason, kind, itemTypeId, qty: 0 });
    const stored = await ledger.findStorage(playerId, requestId);
    if (stored) return done(stored);
    if (input.place) return fail(input.place);
    if (kind === "access") {
      if (input.action !== "start" && input.action !== "unlock") return fail("bad-qty");
      if (!ledger.accountStorageAccess) return fail("account-required");
      const result=await ledger.accountStorageAccess(playerId,input.action);
      return result ? fail(result.reason) : {requestId,kind,ok:true,itemTypeId:"",qty:0};
    }
    if(input.scope==="account"&&!ledger.accountStorage)return fail("account-required");
    if(input.scope==="account" && (typeof input.expectedRevision!=="number" || !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision<0))return fail("account-stale");
    if (typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1) return fail("bad-qty");

    if (kind === "withdraw") {
      const { slot } = input;
      if (typeof slot !== "number" || !Number.isSafeInteger(slot) || slot < 0) return fail("not-found");
      const outcome = await ledger.commitWithdraw({ requestId, playerId, slot, qty, bagRules, scope:input.scope,expectedRevision:typeof input.expectedRevision==="number"?input.expectedRevision:undefined });
      return "reason" in outcome ? fail(outcome.reason) : done(outcome);
    }
    if (!isRequestId(input.stackId)) return fail("not-found");
    const outcome = await ledger.commitDeposit({ requestId, playerId, stackId: input.stackId, qty, maxSlots, stackCap, scope:input.scope,expectedRevision:typeof input.expectedRevision==="number"?input.expectedRevision:undefined });
    return "reason" in outcome ? fail(outcome.reason) : done(outcome);
  }

  return {
    introduce: (playerId) => ledger.introduceStorage?.(playerId) ?? Promise.resolve(false),
    snapshot: async (playerId) => {
      const stacks=await ledger.getStorage(playerId);
      const account=await ledger.accountStorage?.(playerId);
      const capacity=ledger.capacity?.(playerId);
      return {maxSlots:maxSlots+(capacity?.storageSlots ?? STORAGE_SLOTS)-STORAGE_SLOTS,stacks,...(account?{account,personalUnlocked:capacity?.storageIntro ?? true}: {})};
    },
    answer: (input) => once(running, input, run),
  };
}
