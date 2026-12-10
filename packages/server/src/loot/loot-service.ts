// ของบนพื้นและการเก็บของ เจ้าของไฟล์: ลูกทีม ข
// ของบนพื้นอยู่ในหน่วยความจำเท่านั้น (ปิดเซิร์ฟเวอร์แล้วหาย ตามสัญญาใน services.ts)
// ส่วนของในกระเป๋าและผลของทุกคำขอเก็บถาวรผ่าน PickupLedger
//
// กันเก็บซ้ำ 3 ชั้น:
// 1. คำขอเดิม (ผู้เล่นเดิม + requestId เดิม) ที่ยังทำอยู่ ได้ผลเดียวกันจากงานเดียวกัน
// 2. ตรวจของและจองของ (ลบออกจากพื้น) ในบล็อก synchronous เดียว ไม่มี await คั่น สองคำขอจึงชนะพร้อมกันไม่ได้
// 3. ฐานข้อมูลจดรหัสของที่ถูกเก็บแล้วแบบห้ามซ้ำ แม้ชั้นบนพลาด ของ 1 ชิ้นก็เข้ากระเป๋าได้ครั้งเดียว
import { randomUUID } from "node:crypto";
import {
  DROP_LIFETIME_MS,
  LOOT_PRIORITY_MS,
  PICKUP_RANGE,
  type DropRecord,
  type LootService,
  type PickupFailReason,
  type PickupResult,
} from "@upclass/shared";
import type { PickupLedger } from "../persistence/types.ts";
import { BAG_MAX_STACKS, DROP_SPACING, MAX_REQUEST_ID_LENGTH, STACK_MAX_QTY } from "./rules.ts";

export interface LootOptions {
  maxBagStacks?: number;
  maxStackQty?: number;
  /** ของชนิดไหนรวมกองได้ ค่าเริ่มต้นรวมได้ทุกชนิด (วง 1 มีแต่วัตถุดิบ) ส่ง () => false เพื่อให้ 1 ครั้งที่เก็บ = 1 กองแบบตัวจำลอง */
  isStackable?: (itemTypeId: string) => boolean;
}

export function createLootService(ledger: PickupLedger, options: LootOptions = {}): LootService {
  const maxBagStacks = options.maxBagStacks ?? BAG_MAX_STACKS;
  const maxStackQty = options.maxStackQty ?? STACK_MAX_QTY;
  const isStackable = options.isStackable ?? (() => true);

  const drops = new Map<string, DropRecord>();
  const inFlight = new Map<string, Promise<PickupResult>>();

  function restore(drop: DropRecord): void {
    if (!drops.has(drop.dropId)) drops.set(drop.dropId, drop);
  }

  function check(drop: DropRecord | undefined, playerId: string, x: number, y: number, now: number): PickupFailReason | null {
    // ของที่หมดเวลาแต่ expire() ยังไม่กวาด ถือว่าไม่มีแล้ว แต่ปล่อยให้ expire() ลบ ห้องจะได้รู้ว่าต้องเอาออกจากจอ
    if (!drop || now >= drop.expiresAt) return "not-found";
    if (drop.priorityOwnerId && drop.priorityOwnerId !== playerId && now < drop.priorityUntil) return "not-yet-yours";
    if (!(Math.hypot(drop.x - x, drop.y - y) <= PICKUP_RANGE)) return "too-far";
    return null;
  }

  async function run(input: Parameters<LootService["pickup"]>[0]): Promise<PickupResult> {
    const { requestId, playerId, playerX, playerY, dropId, now } = input;
    const stored = await ledger.findPickupResult(playerId, requestId);
    if (stored) return stored;

    // ---- ตรวจและจองในบล็อกเดียว ห้ามใส่ await ระหว่างอ่าน drops กับลบออกจาก drops ----
    const drop = drops.get(dropId);
    const reason = check(drop, playerId, playerX, playerY, now);
    if (reason || !drop) {
      return ledger.recordPickupResult(playerId, { requestId, dropId, ok: false, reason: reason ?? "not-found" });
    }
    drops.delete(dropId);
    // ---- จบบล็อกจอง ----

    let result: PickupResult;
    try {
      result = await ledger.commitPickup(
        { requestId, playerId, dropId, itemTypeId: drop.itemTypeId, qty: drop.qty },
        { maxBagStacks, maxStackQty, stackable: isStackable(drop.itemTypeId) },
      );
    } catch (err) {
      restore(drop); // บันทึกไม่สำเร็จ ของต้องกลับไปอยู่บนพื้น ไม่หาย
      throw err;
    }
    // ไม่สำเร็จเพราะเหตุอื่นที่ไม่ใช่ "มีคนเก็บไปแล้ว" (เช่นกระเป๋าเต็ม) วางของคืนพื้น
    if (!result.ok && result.reason !== "not-found") restore(drop);
    return result;
  }

  return {
    spawnDrops({ x, y, topDamagePlayerId, drops: specs, now }) {
      assertFinite(x, "x");
      assertFinite(y, "y");
      assertFinite(now, "now");
      for (const spec of specs) {
        if (typeof spec.itemTypeId !== "string" || spec.itemTypeId.length === 0) {
          throw new TypeError("itemTypeId ต้องเป็นข้อความที่ไม่ว่าง");
        }
        if (!Number.isSafeInteger(spec.qty) || spec.qty < 1 || spec.qty > maxStackQty) {
          throw new TypeError(`qty ต้องเป็นจำนวนเต็ม 1 ถึง ${maxStackQty}`);
        }
      }
      return specs.map((spec, i) => {
        const record: DropRecord = {
          dropId: randomUUID(),
          itemTypeId: spec.itemTypeId,
          qty: spec.qty,
          x: x + i * DROP_SPACING,
          y,
          priorityOwnerId: topDamagePlayerId,
          priorityUntil: topDamagePlayerId ? now + LOOT_PRIORITY_MS : now,
          expiresAt: now + DROP_LIFETIME_MS,
        };
        drops.set(record.dropId, record);
        return { ...record };
      });
    },

    pickup(input) {
      const { requestId, playerId } = input;
      if (typeof requestId !== "string" || requestId.length === 0 || requestId.length > MAX_REQUEST_ID_LENGTH) {
        return Promise.reject(new TypeError(`requestId ต้องเป็นข้อความยาว 1 ถึง ${MAX_REQUEST_ID_LENGTH} ตัวอักษร`));
      }
      if (typeof playerId !== "string" || playerId.length === 0) {
        return Promise.reject(new TypeError("playerId ต้องเป็นรหัสถาวรของผู้เล่น"));
      }
      const key = `${playerId}\u0000${requestId}`;
      const running = inFlight.get(key);
      if (running) return running;
      const job = run(input).finally(() => inFlight.delete(key));
      inFlight.set(key, job);
      return job;
    },

    expire(now) {
      const gone: string[] = [];
      for (const [id, drop] of drops) {
        if (drop.expiresAt <= now) {
          drops.delete(id);
          gone.push(id);
        }
      }
      return gone;
    },

    listDrops() {
      return [...drops.values()].map((drop) => ({ ...drop }));
    },
  };
}

function assertFinite(value: unknown, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError(`${label} ต้องเป็นตัวเลข`);
}
