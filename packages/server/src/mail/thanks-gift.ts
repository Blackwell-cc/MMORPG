// (G7.204 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) จดหมายขอบคุณถึงทุกตัวละคร พร้อมหีบของขวัญและการ์ดรีแต้ม
// ส่งครั้งเดียวตอนเปิดเซิร์ฟเวอร์รุ่นนี้ครั้งแรก ให้ทุกตัวละครที่มีอยู่ตอนนั้น · เปิดเซิร์ฟเวอร์ใหม่ไม่ส่งซ้ำ (ดูจากรหัสส่งในกล่องจดหมาย)
// ของทุกชิ้นติดตัวละคร: ขาย แลก หรือฝากคลังไม่ได้ · ส่งทั้งหมดในรายการบันทึกเดียว ไฟดับกลางทาง = ยังไม่มีใครได้ แล้วส่งใหม่ครบรอบหน้า
import type { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { liveSql } from "../persistence/deleted-character.ts";
import { insertMail } from "../persistence/mailbox-ledger.ts";

export const THANKS_DELIVERY = "thanks-skill-points-2027-01-02";
export const THANKS_ITEMS = [
  { itemTypeId: ITEM.giftChest, qty: 1 },
  { itemTypeId: ITEM.statResetCardBound, qty: 1 },
  { itemTypeId: ITEM.skillResetTicketBound, qty: 1 },
] as const;
const TITLE = "ขอบคุณที่ช่วยกันพัฒนา UPCLASS Online";
const BODY = "ขอบคุณมากนะที่เล่น ช่วยทดสอบ และส่งคำแนะนำมาให้เราเสมอ เกมดีขึ้นทุกวันเพราะทุกคน\n\nวันนี้แต้มสกิลเข้าใจง่ายขึ้นและเท่ากันทุกอาชีพ: ขึ้น Job 1 เลเวล ได้ 1 แต้ม ถึง Job 50 มีครบ 50 แต้มพอดี เราคืนแต้มสกิลทั้งหมดให้แล้ว จัดสกิลชุดใหม่ที่ถูกใจได้เลยฟรี\n\nของขวัญแทนคำขอบคุณ: หีบของขวัญ 1 หีบ ข้างในมีการ์ดคูณ 4 ใบ (Base EXP, Job EXP, อัตราดรอป และน้ำหนักกระเป๋า) พร้อมการ์ดรีสเตตัสและการ์ดรีแต้มสกิลอย่างละ 1 ใบ ของทุกชิ้นติดตัวละครนี้\n\nมีอะไรอยากแนะนำบอกเราได้ตลอดเลยนะ เราอยากพาเกมนี้ไปให้ไกลกว่านี้ และอยากไปด้วยกันกับทุกคน\n\nทีม UPCLASS Online";

/** จำนวนตัวละครที่เพิ่งส่งให้ · ส่งรอบนี้ไปแล้ว = 0 */
export function deliverThanksGift(db: DatabaseSync, now = Date.now()): number {
  db.exec("BEGIN IMMEDIATE");
  try {
    let sent = 0;
    if (!db.prepare("SELECT 1 FROM mail_messages WHERE kind='admin' AND delivery_id=? LIMIT 1").get(THANKS_DELIVERY)) {
      const rows = db.prepare(`SELECT p.player_id FROM players p WHERE ${liveSql("p")}
        AND (p.player_key LIKE 'account.%' OR p.player_key IN (SELECT stored_key FROM login_characters)) ORDER BY p.created_at, p.player_id`).all() as { player_id: string }[];
      for (const { player_id: playerId } of rows) {
        if (insertMail(db, { playerId, deliveryId: THANKS_DELIVERY, kind: "admin", title: TITLE, body: BODY, items: [...THANKS_ITEMS], coins: 0 }, now)) sent++;
      }
    }
    db.exec("COMMIT");
    return sent;
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}

/** เรียกครั้งเดียวตอนเปิดเซิร์ฟเวอร์จริง ก่อนรับผู้เล่น · ส่งไม่ได้ = เซิร์ฟเวอร์เปิดต่อ แล้วลองใหม่ครั้งหน้าที่เปิด */
export function startThanksGift(db: DatabaseSync): void {
  try {
    const sent = deliverThanksGift(db);
    if (sent) console.log(`[thanks-gift] ส่งจดหมายขอบคุณให้ ${sent} ตัวละคร`);
  } catch (error) {
    console.error("[thanks-gift] ส่งจดหมายไม่สำเร็จ", error);
  }
}
