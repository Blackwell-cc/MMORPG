// (G8.18 · 21 ธ.ค. 2026 · will) วาร์ปจากหน้าแผนที่โลก · ใช้ร่วมกันทั้งห้องทุ่งและห้องเมือง
// ลำดับ: ตรวจคำขอ → ออกตั๋วก่อน (ผู้เล่นยืนรอ ทำให้คำขอที่ชนกันถูกปฏิเสธว่า busy) → หักเหรียญแบบอะตอม
//   หักไม่ได้ = ยกเลิกตั๋ว ไม่เสียอะไร · หักได้ = ส่ง S2C.transfer ให้เครื่องผู้เล่นย้ายห้อง
import { parseWarp, WARP_COST, type WarpResult } from "@upclass/shared/data/warp.ts";
import type { TransferEvent } from "@upclass/shared/protocol.ts";
import type { WarpFee } from "../persistence/types.ts";
import { getServices } from "../services.ts";
import { roomForMap } from "@upclass/shared/data/world.ts";
import { visitedMaps } from "./world-services.ts";
import type { LinkWatcher } from "./links.ts";

export interface WarpOutcome {
  result: WarpResult;
  transfer?: TransferEvent;
}

export async function performWarp(input: { raw: unknown; playerId: string; alive: boolean; exits: LinkWatcher; now: number;
  /** (G8.42) อีกกี่ ms จึงออกจากการต่อสู้ครบ · ไม่ส่ง = ห้องที่ไม่มีการต่อสู้ (เมือง) */ calmLeftMs?: () => number;
  /** (G9.115) คืนค่าวาร์ปแล้ว: ห้องส่งกระเป๋าใหม่ให้ผู้เล่น */ onRefund?: () => void }): Promise<WarpOutcome> {
  const msg = parseWarp(input.raw);
  const requestId = typeof (input.raw as { requestId?: unknown } | null)?.requestId === "string" ? (input.raw as { requestId: string }).requestId.slice(0, 128) : "";
  const fail = (reason: NonNullable<WarpResult["reason"]>): WarpOutcome => ({ result: { requestId, ok: false, reason, cost: 0 } });
  if (!msg) return fail("bad-request");
  if (!input.alive) return fail("dead");
  const charge = getServices().warp;
  if (!charge) return fail("unavailable");
  if (msg.toMapId === input.exits.mapId) return fail("same-map");
  // (G9.107 เจ้าของสั่ง 27 ธ.ค.) ต้องเคยเดินไปเองก่อน · ตรวจก่อนดูว่ารอตั๋วอยู่ไหม (มีการรออ่านไฟล์ตรงนี้)
  if (roomForMap(msg.toMapId)) try {
    if (!(await visitedMaps(input.playerId)).has(msg.toMapId)) return fail("not-visited");
  } catch {
    return fail("unavailable");
  }
  if (input.exits.isFrozen(input.playerId, input.now)) return fail("busy");
  // (G8.42) ถามตรงนี้ หลังรออ่านแมพที่เคยไป: โดนตีระหว่างรอก็นับ · ยังไม่ออกตั๋วและยังไม่หักเหรียญ
  const leftMs = input.calmLeftMs?.() ?? 0;
  if (leftMs > 0) return { result: { requestId, ok: false, reason: "in-combat", cost: 0, leftMs } };
  const transfer = input.exits.warp(input.playerId, msg.toMapId, input.now);
  if (!transfer) return fail("bad-map");
  let paid = false;
  try {
    paid = await charge.chargeCoins(input.playerId, WARP_COST);
  } catch {
    input.exits.cancel(input.playerId);
    return fail("unavailable");
  }
  if (!paid) {
    input.exits.cancel(input.playerId);
    return fail("coins");
  }
  // (G9.115) จ่ายแล้วแต่ไม่ได้ย้าย (หลุดจนตั๋วหมดอายุ): คืนครั้งเดียวต่อตั๋ว · เซิร์ฟเวอร์ปิดก่อนครบเวลา = ไม่คืน
  const fee = charge as WarpFee;
  if (fee.refundCoins) input.exits.whenUnused(transfer, () => {
    fee.refundCoins!(input.playerId, "warp-refund:" + transfer.ticket, WARP_COST)
      .then((back) => { if (back) input.onRefund?.(); })
      .catch((err) => console.error("[world] คืนค่าวาร์ปไม่สำเร็จ", err));
  });
  return { result: { requestId: msg.requestId, ok: true, cost: WARP_COST }, transfer };
}
