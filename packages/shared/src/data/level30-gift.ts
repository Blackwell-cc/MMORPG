// (G10.84 แชมป์ 31 ธ.ค. 2026 · เจ้าของสั่ง) เควส Lv 30: ไปหาพริมในเมือง รับการ์ดรีสเตตัสและการ์ดรีแต้มสกิลฟรีอย่างละ 1 ใบ
// ทุกอาชีพ ครั้งเดียวต่อตัวละคร · เซิร์ฟเวอร์เป็นผู้ให้และผู้นับ เก็บในตาราง quest_progress เดิม (ไม่เพิ่มตาราง ไม่ใช้เลขเซฟใหม่)
// (G7.158 เจ้าของสั่ง 31 ธ.ค.) การ์ดที่แจกเป็นแบบติดตัวละคร: ขาย แลก และฝากไม่ได้ จึงไม่กลายเป็นเงิน
import { ITEM, ITEM_TYPES } from "./items.ts";
import { NPC_BY_ID, TALK_RANGE } from "./npcs.ts";

export const LEVEL30_GIFT = {
  /** แถวใน quest_progress (ไม่อยู่ใน QUESTS: ไม่ขึ้นในรายการภารกิจเดิม) */
  questId: "gift.level-30",
  eventId: "claim",
  level: 30,
  /** พริม แม่ค้าน้ำยา */
  npcId: "potion-seller",
  items: [
    { itemTypeId: ITEM.statResetCardBound, qty: 1 },
    { itemTypeId: ITEM.skillResetTicketBound, qty: 1 },
  ],
} as const;

/** ชื่อข้อความ S2C ที่บอกว่ารับไปแล้วหรือยัง (ส่งตอนเข้าห้องพร้อมภารกิจ) */
export const LEVEL30_GIFT_MESSAGE = "level30Gift";
export interface Level30GiftView {
  claimed: boolean;
}

/** ชื่อสั้นในประโยค (ชื่อเดียวกับการ์ดที่ร้านขาย) · ข้อความแจ้งเตือนใช้ชื่อเต็มของใบที่ได้จริง */
const names = [ITEM.statResetCard, ITEM.skillResetTicket].map((id) => ITEM_TYPES[id]!.name);
const full = LEVEL30_GIFT.items.map((i) => ITEM_TYPES[i.itemTypeId]!.name);
export const LEVEL30_GIFT_TEXT = {
  title: "ของขวัญ Lv.30 จากพริม",
  about: `ไปหาพริมที่ร้านน้ำยาในเมือง รับ${names.join("และ")}ฟรี`,
  /** พริมพูดหลังให้การ์ดแล้ว */
  given: `เลเวล 30 แล้วเหรอ เก่งจังเลยจ้ะ รับ${names.join("กับ")}ไปอย่างละ 1 ใบนะ การ์ดติดตัว ขายหรือแลกไม่ได้จ้ะ`,
  /** กระเป๋าไม่มีช่องพอ ยังไม่ให้สักใบ */
  full: "ช่องกระเป๋าเต็มแล้วจ้ะ เคลียร์ให้ว่าง 2 ช่องแล้วมารับการ์ดนะ ฉันเก็บไว้ให้",
  /** ข้อความแจ้งเตือนหลังได้การ์ด */
  got: `ได้รับ${full.map((n) => `${n} 1 ใบ`).join(" และ")}`,
} as const;

/** เควสเปิดอยู่ไหม: ถึงเลเวลแล้วและยังไม่ได้รับ (ทุกอาชีพ) */
export function level30GiftOpen(level: number, claimed: boolean): boolean {
  return level >= LEVEL30_GIFT.level && !claimed;
}

/** อยู่ในเมืองและในระยะคุยกับพริม */
export function atGiftNpc(mapId: string, at: { x: number; y: number }): boolean {
  const n = NPC_BY_ID.get(LEVEL30_GIFT.npcId)!;
  return n.mapId === mapId && Math.hypot(n.x - at.x, n.y - at.y) <= TALK_RANGE;
}
