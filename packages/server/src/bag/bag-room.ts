// (G7.159–G7.161 แชมป์ 31 ธ.ค. 2026) ข้อความกระเป๋าของห้องเมืองและทุ่ง: จัดช่อง และทิ้งของ
// เซิร์ฟเวอร์ตัดสินทุกอย่าง · ตำแหน่งช่องมีไว้แสดงเท่านั้น
import { C2S, S2C, type InventorySnapshot } from "@upclass/shared";
import { cleanBagArrange, type BagCells, type BagCellsEvent, type DiscardFail, type DiscardResult } from "@upclass/shared/bag-layout.ts";
import { getServices, type ServerServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";

interface BagClient { sessionId: string; send(type: string, payload: unknown): void }
export interface BagHostRoom {
  state: { players: { get(sessionId: string): { id: string; hp: number; disconnected: boolean } | undefined } };
  onMessage(type: string, cb: (client: BagClient, message: unknown) => unknown): unknown;
}
export interface BagRoomHooks {
  /** บันทึกของห้อง (ไม่มีชื่อผู้เล่น) */
  room: string;
  busy(sessionId: string): string | undefined;
  frozen(playerId: string): boolean;
  /** จอโหลดยังไม่ปิด · เมืองไม่มีช่วงนี้ */
  loading?(sessionId: string): boolean;
  inventory(playerId: string): Promise<InventorySnapshot>;
}

export function attachBagRoom(room: BagHostRoom, hooks: BagRoomHooks): void {
  const seated = (client: BagClient) => {
    const p = room.state.players.get(client.sessionId);
    return p?.id && !p.disconnected ? p : undefined;
  };

  room.onMessage(C2S.bagArrange, (client, raw) => {
    const p = seated(client);
    const msg = cleanBagArrange(raw);
    const bag = getServices().bag;
    if (!p || !msg || !bag) return;
    try {
      client.send(S2C.bagCells, { seq: msg.seq, cells: Object.fromEntries(bag.arrange(p.id, msg)) } satisfies BagCellsEvent);
    } catch (err) {
      console.error("[bag] จัดช่องไม่สำเร็จ", err);
    }
  });

  room.onMessage(C2S.discardItem, async (client, raw) => {
    const p = seated(client);
    const { requestId, stackId, qty, sure } = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    if (!p || !isRequestId(requestId)) return;
    const playerId = p.id;
    const answer = (r: Omit<DiscardResult, "requestId">) => client.send(S2C.discardResult, { requestId, ...r } satisfies DiscardResult);
    const fail = (reason: DiscardFail) => answer({ ok: false, reason });
    try {
      const bag = getServices().bag;
      if (!bag) return fail("unavailable");
      // สำเร็จไปแล้ว (ส่งซ้ำหลังเน็ตหลุด) = ผลเดิม แม้ตอนนี้ล้มหรือแลกของอยู่
      let done = bag.discarded(playerId, requestId);
      if (!done) {
        const busy = hooks.busy(client.sessionId);
        if (hooks.frozen(playerId)) return fail("transferring");
        if (hooks.loading?.(client.sessionId)) return fail("loading");
        if (p.hp <= 0) return fail("dead");
        if (busy) return fail(busy === "duel" ? "duel" : "trading");
        if (typeof stackId !== "string" || stackId.length > 128) return fail("not-found");
        if (typeof qty !== "number") return fail("bad-qty");
        const result = bag.discard({ playerId, requestId, stackId, qty, sure: sure === true });
        if (typeof result === "string") return fail(result);
        done = result;
        console.info(`[bag] discard room=${hooks.room} player=${playerId} item=${done.itemTypeId} qty=${done.qty}`);
      }
      answer({ ok: true, itemTypeId: done.itemTypeId, qty: done.qty, inventory: await hooks.inventory(playerId) });
    } catch (err) {
      console.error("[bag] ทิ้งของไม่สำเร็จ", err);
      fail("unavailable");
    }
  });
}

/** ตำแหน่งที่แนบไปกับกระเป๋าทั้งใบ · อ่านหรือจำไม่ได้ = ไม่แนบ หน้าเกมจัดช่องเอง ของในกระเป๋ายังส่งตามปกติ */
export function bagCells(services: ServerServices, playerId: string): BagCells | undefined {
  try {
    return services.bag?.cells(playerId);
  } catch (err) {
    console.error("[bag] อ่านตำแหน่งช่องไม่สำเร็จ", err);
    return undefined;
  }
}
