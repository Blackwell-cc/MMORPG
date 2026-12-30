// ตั้งชื่อตอนเข้าเกมครั้งแรก ฝั่งห้อง (G1.2 · แชมป์ 16 ธันวาคม 2026) · ใช้ทั้งห้องเมืองและห้องทุ่ง
// เข้าห้อง/ต่อใหม่: ตัวละครที่ยังไม่ตั้งชื่อได้ S2C.nameRequired (ทุกครั้งจนกว่าจะตั้งสำเร็จ)
// C2S.chooseName: รูปผิด = rejected bad-request · ไม่มีบริการ = rejected name-unavailable · บันทึกพัง = rejected save-error (ส่งรหัสเดิมซ้ำได้)
// ตัดสินที่ save.chooseName (rules/player-name.ts + ชื่อซ้ำ) · สำเร็จแล้วห้องเปลี่ยนชื่อบนหัวทันที (PlayerState.name) ทุกคนเห็น
import { isAppearance, appearanceFields } from "@upclass/shared/rules/appearance.ts";
import type { Client } from "colyseus";
import { S2C, type ChooseNameMessage, type NameRequiredEvent, type NameResult } from "@upclass/shared";
import { PLAYER_NAME_MAX } from "@upclass/shared/rules/player-name.ts";
import { getServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { sendRemakeWaiting } from "./remake-messages.ts";

/** ข้อความในช่องชื่อยาวได้ไม่เกินนี้ก่อนถือว่ารูปผิด (กันข้อความใหญ่ผิดปกติ ชื่อยาวเกินกติกาตอบ too-long ตามปกติ) */
export const RAW_NAME_LIMIT = 256;

/** ส่งหน้าตั้งชื่อถ้าตัวละครยังไม่ได้ตั้ง · แจ้งผลแยกให้หน้ารอเข้าเกมโดยไม่ใช้เวลาหน่วงเดา */
export async function sendNameRequired(client: Client, playerId: string, tag: string): Promise<void> {
  const save = getServices().save;
  if (!save.nameChoice) { client.send(S2C.nameChecked, { ok: true }); return; }
  try {
    const now = await save.nameChoice(playerId);
    if (!now.chosen) client.send(S2C.nameRequired, { current: now.name, maxLength: PLAYER_NAME_MAX } satisfies NameRequiredEvent);
    else {
      client.send(S2C.nameChecked, { ok: true });
      await sendRemakeWaiting(client, playerId, tag); // (G1.41)
    }
  } catch (err) {
    client.send(S2C.nameChecked, { ok: false });
    console.error(`[${tag}] อ่านสถานะชื่อไม่สำเร็จ`, err);
  }
}

export function parseChooseName(raw: unknown): ChooseNameMessage | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { requestId, name, appearance } = raw as Record<string, unknown>;
  if (!isRequestId(requestId) || typeof name !== "string" || name.length > RAW_NAME_LIMIT) return undefined;
  if (appearance !== undefined && !isAppearance(appearance)) return undefined;
  return { requestId, name, ...appearanceFields(appearance) };
}

export interface ChooseNameHooks {
  reject(requestId: string | undefined, reason: string): void;
  /** ชื่อที่บันทึกแล้ว (สำเร็จ) ให้ห้องตั้งบนหัว · เรียกก่อนส่ง nameResult */
  applyName(name: string, appearance?: string): void;
}

export async function handleChooseName(client: Client, raw: unknown, playerId: string, hooks: ChooseNameHooks, tag: string): Promise<void> {
  const msg = parseChooseName(raw);
  const rid = typeof raw === "object" && raw !== null && isRequestId((raw as Record<string, unknown>).requestId) ? ((raw as Record<string, unknown>).requestId as string) : undefined;
  if (!msg) return hooks.reject(rid, "bad-request");
  const save = getServices().save;
  if (!save.chooseName) return hooks.reject(msg.requestId, "name-unavailable");
  let decision: Omit<NameResult, "requestId">;
  try {
    decision = await save.chooseName({ ...msg, playerId });
  } catch (err) {
    console.error(`[${tag}] บันทึกชื่อไม่สำเร็จ`, err);
    return hooks.reject(msg.requestId, "save-error");
  }
  if (decision.ok) hooks.applyName(decision.name, decision.appearance);
  client.send(S2C.nameResult, { requestId: msg.requestId, ...decision } satisfies NameResult);
}
