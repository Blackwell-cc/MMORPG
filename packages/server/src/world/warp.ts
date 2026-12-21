// (G8.18 · 21 ธ.ค. 2026 · will) วาร์ปจากหน้าแผนที่โลก · ใช้ร่วมกันทั้งห้องทุ่งและห้องเมือง
// ลำดับ: ตรวจคำขอ → ออกตั๋วก่อน (ผู้เล่นยืนรอ ทำให้คำขอที่ชนกันถูกปฏิเสธว่า busy) → หักเหรียญแบบอะตอม
//   หักไม่ได้ = ยกเลิกตั๋ว ไม่เสียอะไร · หักได้ = ส่ง S2C.transfer ให้เครื่องผู้เล่นย้ายห้อง
import { parseWarp, WARP_COST, type WarpResult } from "@upclass/shared/data/warp.ts";
import type { TransferEvent } from "@upclass/shared/protocol.ts";
import { getServices } from "../services.ts";
import type { LinkWatcher } from "./links.ts";

export interface WarpOutcome {
  result: WarpResult;
  transfer?: TransferEvent;
}

export async function performWarp(input: { raw: unknown; playerId: string; alive: boolean; exits: LinkWatcher; now: number }): Promise<WarpOutcome> {
  const msg = parseWarp(input.raw);
  const requestId = typeof (input.raw as { requestId?: unknown } | null)?.requestId === "string" ? (input.raw as { requestId: string }).requestId.slice(0, 128) : "";
  const fail = (reason: NonNullable<WarpResult["reason"]>): WarpOutcome => ({ result: { requestId, ok: false, reason, cost: 0 } });
  if (!msg) return fail("bad-request");
  if (!input.alive) return fail("dead");
  const charge = getServices().warp;
  if (!charge) return fail("unavailable");
  if (msg.toMapId === input.exits.mapId) return fail("same-map");
  if (input.exits.isFrozen(input.playerId, input.now)) return fail("busy");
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
  return { result: { requestId: msg.requestId, ok: true, cost: WARP_COST }, transfer };
}
