// (G11.103 G11.104 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) กรอกโค้ดและชวนเพื่อน: ตัวเลขและของรางวัลทั้งหมดอยู่ไฟล์นี้ไฟล์เดียว
// โค้ดของทีมงานไม่อยู่ที่นี่ (คลังนี้เปิดสาธารณะ): สร้างด้วย tools/server/redeem-code.mts เก็บในเซฟเท่านั้น
import { boostId } from "../boosts.ts";
import type { MailItem } from "../mailbox.ts";

/** ตัวอักษรของโค้ดที่ระบบสร้างเอง: ไม่มี 0 O 1 I L ที่อ่านสับสน */
export const CODE_LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export interface RedeemRules {
  /** ความยาวโค้ดเพื่อน และโค้ดทีมงานที่ระบบสุ่มให้ */
  friendLength: number;
  staffLength: number;
  /** ความยาวโค้ดทีมงานที่ตั้งเอง */
  staffMin: number;
  staffMax: number;
  /** กรอกผิดได้กี่ครั้งในช่วง windowMs ต่อบัญชี และต่อที่อยู่ (หลายคนในบ้านหรือเครือข่ายมือถือใช้ที่อยู่เดียวกัน จึงกว้างกว่า) */
  wrong: { perAccount: number; perPlace: number; windowMs: number };
  /** เพื่อนที่ให้รางวัลคนชวนได้มากสุดต่อบัญชี (กันปั๊ม) · เกินแล้วยังนับในรายการ แต่ไม่ได้ของ */
  paidFriends: number;
  /** คนชวนได้ เมื่อเพื่อนเปลี่ยนอาชีพ */
  inviterReward: readonly MailItem[];
  /** เพื่อนที่ถูกชวนได้ เมื่อเปลี่ยนอาชีพ · ว่าง = ไม่ให้ (เจ้าของเลือก 31 ธ.ค. 2026: ได้เฉพาะคนชวน) */
  friendReward: readonly MailItem[];
}

export const REDEEM: RedeemRules = {
  friendLength: 8,
  staffLength: 12,
  staffMin: 6,
  staffMax: 24,
  wrong: { perAccount: 10, perPlace: 30, windowMs: 10 * 60_000 },
  paidFriends: 10,
  // การ์ดแบบติดตัวเท่านั้น: ขายหรือแลกไม่ได้ จึงปั๊มบัญชีเพื่อขายการ์ดไม่ได้
  inviterReward: [
    { itemTypeId: boostId("base", true), qty: 1 },
    { itemTypeId: boostId("job", true), qty: 1 },
    { itemTypeId: boostId("drop", true), qty: 1 },
  ],
  friendReward: [],
};

/**
 * โค้ดที่พิมพ์ → รูปที่ใช้เทียบ: ไม่สนตัวพิมพ์เล็กใหญ่ เว้นวรรค และขีด · O = 0 และ I L = 1 (ทีมงานตั้งโค้ดเป็นคำได้ ผู้เล่นอ่านผิดก็ยังใช้ได้)
 * มีอักษรอื่นหรือว่าง = ""
 */
export function codeKey(typed: unknown): string {
  if (typeof typed !== "string" || typed.length > 60) return "";
  const text = typed.replace(/[\s\-\u2010-\u2015\u200b-\u200d]/g, "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1");
  return /^[0-9A-Z]+$/.test(text) ? text : "";
}

/** แบ่งทีละ 4 ตัวให้อ่านง่าย */
export const showCode = (code: string): string => code.match(/.{1,4}/g)?.join("-") ?? "";

/** สถานะที่หน้าจอใช้ */
export interface CodeState {
  /** โค้ดเพื่อนของบัญชีนี้ (แบ่งด้วยขีดแล้ว) */
  code: string;
  /** เพื่อนที่ใส่โค้ดนี้ · ที่เปลี่ยนอาชีพแล้ว · ที่คนชวนได้รางวัลแล้ว */
  invited: number;
  reached: number;
  paid: number;
  limit: number;
}
export interface RedeemDone {
  kind: "staff" | "friend";
  /** ชื่อโค้ดและของที่ส่งเข้าจดหมาย (โค้ดทีมงาน) */
  title?: string;
  items: readonly MailItem[];
  coins: number;
  state: CodeState;
}
