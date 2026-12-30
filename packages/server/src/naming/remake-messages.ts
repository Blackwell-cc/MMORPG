// (G1.41 เจ้าของสั่ง 30 ธ.ค. 2026) ใช้การ์ดเปลี่ยนชื่อและสีผม ฝั่งห้อง · ใช้ทั้งห้องเมืองและห้องทุ่ง
// ห้องบอกเหตุที่ใช้ตอนนี้ไม่ได้ (สู้ ล้ม แลกของ ประลอง ย้ายแมพ) · กติกาชื่อ การหักการ์ด และการบันทึกอยู่ที่ save.remakeCharacter
// สำเร็จแล้วห้องเปลี่ยนชื่อและหน้าตาในสถานะทันที: ชื่อบนหัว แชต ปาร์ตี้ เพื่อน และกระซิบอ่านจากสถานะนี้
import type { Client } from "colyseus";
import { S2C, type RemakeCharacterMessage, type RemakeFailReason, type RemakeResult } from "@upclass/shared";
import { REMAKE_CARD_HAIRSTYLE } from "@upclass/shared/data/remake-card.ts";
import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import { getServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { RAW_NAME_LIMIT } from "./name-messages.ts";

export function parseRemake(raw: unknown, hairstyle: boolean = REMAKE_CARD_HAIRSTYLE): RemakeCharacterMessage | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { requestId, name, dye, style } = raw as Record<string, unknown>;
  if ("skin" in raw || "sex" in raw || "appearance" in raw) return undefined; // เพศและสีผิวเปลี่ยนไม่ได้
  if (!isRequestId(requestId) || typeof name !== "string" || name.length > RAW_NAME_LIMIT) return undefined;
  if ((dye !== undefined && typeof dye !== "number") || !isAppearance(`${style ?? "M01"}:${dye ?? 0}:0`)) return undefined;
  if (style !== undefined && (!hairstyle || typeof style !== "string")) return undefined;
  return { requestId, name, ...(dye !== undefined && { dye }), ...(style !== undefined && { style: style as string }) };
}

export interface RemakeHooks {
  /** เหตุที่ตัวละครใช้การ์ดตอนนี้ไม่ได้ · undefined = ใช้ได้ */
  blocked(): RemakeFailReason | undefined;
  reject(requestId: string | undefined, reason: string): void;
  /** สถานะของตัวละครนี้ในห้องตอนนี้ (ออกไปแล้ว = undefined) */
  state(): { name: string; appearance: string } | undefined;
  refreshBag(): Promise<void>;
}

export async function handleRemakeCharacter(client: Pick<Client, "send">, raw: unknown, playerId: string, hooks: RemakeHooks, tag: string): Promise<void> {
  const msg = parseRemake(raw);
  if (!msg) {
    const rid = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>).requestId : undefined;
    return hooks.reject(isRequestId(rid) ? rid : undefined, "bad-request");
  }
  const { requestId } = msg;
  const save = getServices().save;
  if (!save.remakeCharacter) return hooks.reject(requestId, "name-unavailable");
  let out: Omit<RemakeResult, "requestId">;
  try {
    out = await save.remakeCharacter({ ...msg, playerId, blocked: hooks.blocked() });
  } catch (err) {
    console.error(`[${tag}] ใช้การ์ดเปลี่ยนชื่อไม่สำเร็จ`, err);
    return client.send(S2C.remakeResult, { requestId, ok: false, reason: "save-error", name: hooks.state()?.name ?? "" } satisfies RemakeResult);
  }
  // คำขอเก่าที่ส่งซ้ำไม่ย้อนชื่อ: หลังใช้การ์ดใบใหม่แล้ว ผลเดิมไม่ใช่ชื่อปัจจุบัน
  if (out.ok && !out.repeated) {
    const now = hooks.state();
    if (now) {
      now.name = out.name;
      // ห้องที่ยังใช้ช่องหน้าตาบอกอาชีพ ("cleric.sun" ก่อนรวม G1.40) ไม่ใช่หน้าที่เลือก: คงไว้
      if ((!now.appearance || isAppearance(now.appearance)) && out.appearance) now.appearance = out.appearance;
    }
  }
  if (out.ok) await hooks.refreshBag();
  client.send(S2C.remakeResult, { requestId, ...out } satisfies RemakeResult);
}

/** ตอนเข้าแมพ: การ์ดที่แจกยังไม่ลงกระเป๋าเพราะกระเป๋าเต็ม → บอกผู้เล่น */
export async function sendRemakeWaiting(client: Pick<Client, "send">, playerId: string, tag: string): Promise<void> {
  try {
    if (await getServices().save.remakeCardWaiting?.(playerId)) client.send(S2C.remakeCardWaiting, {});
  } catch (err) {
    console.error(`[${tag}] อ่านการ์ดที่รอแจกไม่สำเร็จ`, err);
  }
}
