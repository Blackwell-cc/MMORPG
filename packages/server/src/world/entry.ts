// ใครเข้าห้องแมพไหนได้ (เซิร์ฟเวอร์ตัดสิน ไม่ให้เครื่องผู้เล่นเลือกเอง) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
// ห้องแมพเรียก admitToMap ใน onAuth หลังโหลดตัวละคร ตามลำดับ:
//   1. ตัวละครอยู่อีกห้อง: มีตั๋วย้ายจากแมพนั้นมาแมพนี้ที่ถูกต้อง → ให้ห้องเก่าปล่อยตัวก่อน · ไม่มี → ปฏิเสธ in-other-room
//   2. ตัวละครอยู่ห้องนี้อยู่แล้ว (หลุดแล้วเปิดหน้าใหม่ / เล่นซ้อน) → ผ่าน ให้ห้องตัดสินรับช่วงหรือ already-playing
//   3. มีตั๋วที่ถูกต้องมาแมพนี้ → ผ่าน (ใช้ตั๋วจริงตอนวางตัวละครใน onJoin)
//   4. ไม่มีตั๋ว: เข้าได้เฉพาะแมพที่ต้องอยู่ (entryMapFor แมพล่าสุด) ไม่งั้นปฏิเสธ wrong-map พร้อมบอกห้องที่ถูก
// ต่อใหม่ด้วยรหัสต่อใหม่ (reconnect) ไม่ผ่าน onAuth จึงไม่โดนกติกานี้

import { FIRST_MAP } from "@upclass/shared";
import { TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { getPresence, joinRedirect, type PresenceBoard } from "./presence.ts";
import { getTransferDesk, type TransferDesk } from "./transfer-desk.ts";
import { worldStore } from "./world-services.ts";

/**
 * แมพที่ตัวละครต้องเข้าเมื่อเปิดเกม (ไม่มีตั๋ว): กลับแมพล่าสุด
 * ตัวละครใหม่ (ยังไม่เคยเข้าแมพไหน) = ทุ่ง จนกว่าเจ้าของเลือก · แมพที่ไม่มีห้องแล้ว = เมือง (ที่ปลอดภัย)
 */
export function entryMapFor(lastMapId: string | null): string {
  if (lastMapId === null) return FIRST_MAP.id;
  return roomForMap(lastMapId) ? lastMapId : TOWN_MAP_ID;
}

export interface AdmitInput {
  playerId: string;
  /** แมพของห้องที่กำลังเข้า */
  mapId: string;
  /** ห้องที่กำลังเข้า (this.roomId) */
  roomId: string;
  /** ตั๋วจากตัวเลือกตอนเข้า (readTransferTicket) */
  ticketId: string | null;
  now: number;
  desk?: TransferDesk;
  presence?: PresenceBoard;
}

/**
 * ตรวจว่าเข้าห้องนี้ได้ไหม · ไม่ได้ = โยน ServerError รหัส JOIN_REDIRECT_CODE (บอกห้องที่ต้องไป)
 * คืน true เมื่อห้องเก่าเพิ่งปล่อยตัวละคร: ห้องที่เรียกต้องโหลดตัวละครใหม่ (ห้องเก่าบันทึกครบแล้ว)
 */
export async function admitToMap(input: AdmitInput): Promise<boolean> {
  const { playerId, mapId, roomId, ticketId, now } = input;
  const desk = input.desk ?? getTransferDesk();
  const presence = input.presence ?? getPresence();
  const ticket = ticketId === null ? null : desk.check({ ticketId, playerId, mapId, now });
  const valid = ticket?.ok ? ticket.ticket : null;

  const seat = presence.where(playerId);
  if (seat && seat.roomId !== roomId) {
    if (valid && valid.fromMapId === seat.mapId) {
      await presence.release(playerId);
      return true;
    }
    throw joinRedirect({ reason: "in-other-room", mapId: seat.mapId, roomName: seat.roomName });
  }
  if (seat || valid) return false;

  let lastMapId: string | null;
  try {
    lastMapId = await worldStore().getLastMap(playerId);
  } catch (err) {
    // อ่านแมพล่าสุดไม่ได้: ไม่ขวางการเล่น (ปล่อยเข้าห้องที่ขอ)
    console.error(`[world] อ่านแมพล่าสุดของ ${playerId} ไม่สำเร็จ`, err);
    return false;
  }
  const expected = entryMapFor(lastMapId);
  if (expected !== mapId) {
    throw joinRedirect({ reason: "wrong-map", mapId: expected, roomName: roomForMap(expected)! });
  }
  return false;
}
