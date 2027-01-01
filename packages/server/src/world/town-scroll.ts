// (G7.175 แชมป์ 1 ม.ค. 2027 เจ้าของเสนอ) ใช้ใบวาปกลับเมือง (C2S.useItem ชนิด service.town-scroll)
// ทางเดียวกับวาร์ปจากแผนที่ (./warp.ts) แต่จ่ายด้วยใบวาปแทนเหรียญ และไปได้ที่เดียวคือจุดมาถึงปกติของเมือง
// ลำดับ: ตรวจว่าใช้ได้ → ออกตั๋วก่อน (ผู้เล่นยืนรอ) → หัก 1 ใบพร้อมจด requestId ในรายการเดียว
//   หักไม่ได้ หรือ requestId นี้เคยหักแล้ว = ยกเลิกตั๋ว ไม่ได้เดินทาง · ตั๋วไม่ถูกใช้จนหมดอายุ = คืนใบ 1 ครั้ง
//   เซิร์ฟเวอร์ปิดหลังหักก่อนย้ายห้อง = เสีย 1 ใบ (เหมือนค่าวาร์ป) ไม่มีทางได้เดินทางฟรี
import type { TransferEvent, UseItemFailReason } from "@upclass/shared/protocol.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import type { TownScrollLedger } from "../persistence/types.ts";
import type { LinkWatcher } from "./links.ts";

export interface ScrollBlock {
  reason: UseItemFailReason;
  /** เฉพาะ in-combat */
  leftMs?: number;
}

export type ScrollOutcome = { ok: true; transfer: TransferEvent } | ({ ok: false } & ScrollBlock);

/** ระบบบันทึกพัง = ยกเลิกตั๋วแล้วโยนต่อ (ห้องตอบ save-error) */
export async function performTownScroll(input: {
  requestId: string;
  playerId: string;
  exits: LinkWatcher;
  now: number;
  ledger: TownScrollLedger;
  /** ทำไมใช้ตอนนี้ไม่ได้ · ห้องเป็นคนรู้ (ล้ม สู้ ดวล แลกของ ช่วยชุบ) */
  blocked: () => ScrollBlock | undefined;
  /** คืนใบแล้ว: ห้องส่งกระเป๋าใหม่ */
  onReturn?: () => void;
}): Promise<ScrollOutcome> {
  const { exits, playerId, ledger } = input;
  if (exits.mapId === TOWN_MAP_ID) return { ok: false, reason: "in-town" };
  const why = input.blocked();
  if (why) return { ok: false, ...why };
  const transfer = exits.warp(playerId, TOWN_MAP_ID, input.now);
  if (!transfer) return { ok: false, reason: "not-usable" };
  let paid: Awaited<ReturnType<TownScrollLedger["takeTownScroll"]>>;
  try {
    paid = await ledger.takeTownScroll(playerId, input.requestId);
  } catch (err) {
    exits.cancel(playerId);
    throw err;
  }
  if (paid !== "taken") {
    exits.cancel(playerId);
    return { ok: false, reason: paid };
  }
  exits.whenUnused(transfer, () => {
    ledger.returnTownScroll(playerId, transfer.ticket)
      .then((back) => { if (back) input.onReturn?.(); })
      .catch((err) => console.error("[world] คืนใบวาปกลับเมืองไม่สำเร็จ", err));
  });
  return { ok: true, transfer };
}
