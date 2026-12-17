// บล็อกแชตที่บันทึกถาวร (G11.37 · ฐานข้อมูลรุ่น 11 ตาราง chat_blocks · แชมป์ ทีม E 17 ธ.ค. 2026)
// หัวหน้าตัดสิน 17 ธ.ค.: เพื่อน คำขอ และบล็อกอยู่ในรุ่นเดียวกัน ทีม E ดูแลตาราง · ChatService ของทีม ค (G11.5) เก็บรายการในหน่วยความจำ (ต่อแล้ว G11.39)
//   และอ่านเขียนผ่าน store นี้: load ตอนผู้เล่นเข้า (ก่อนตอบ isBlocked) · set ทุกครั้งที่บล็อก/ปลด
//   เต็มแล้วตัดคนเก่าสุด: ส่ง keep (เช่น BLOCK_LIMIT 200) ใน set ครั้งเดียว ตัวบันทึกบล็อกใหม่และตัดคนเก่าในรายการเดียวกัน (ไม่ต้อง set false แยก)
// บริการเพื่อน (social-service.ts) ถาม ChatService.isBlocked ผ่าน setBlockLookup · ฐานข้อมูลกันขอเป็นเพื่อนกับคนที่บล็อกกันเองอีกชั้น
import { getServices } from "../services.ts";
import type { BlockEntry, FriendLedger } from "./friend-ledger.ts";

export type { BlockEntry } from "./friend-ledger.ts";

export interface ChatBlockStore {
  /** คนที่ผู้เล่นนี้บล็อก (เก่าสุดก่อน ชื่อปัจจุบัน) */
  load(playerId: string): Promise<BlockEntry[]>;
  /**
   * บล็อก (on) หรือปลด · false = ไม่ได้เขียน (บล็อกตัวเอง หรือไม่มีผู้เล่นนี้ในฐานข้อมูล) · เขียนพลาดจริง = reject
   * keep = เก็บสูงสุดกี่คน (บล็อกเกินแล้วตัดคนเก่าสุดในรายการเดียวกัน คนที่เพิ่งบล็อกไม่ถูกตัด)
   */
  set(blockerId: string, blockedId: string, on: boolean, keep?: number): Promise<boolean>;
}

/** (G11.39) ที่บันทึกของบริการตอนนี้ (getChatService อ่านทุกครั้ง) · ยังไม่ตั้งค่าบริการหรือไม่มีที่บันทึกเพื่อน = undefined (บล็อกในหน่วยความจำ) */
export function liveChatBlockStore(): ChatBlockStore | undefined {
  let ledger: FriendLedger | undefined;
  try {
    ledger = getServices().friends;
  } catch {
    return undefined;
  }
  return chatBlockStore({ ledger });
}

/**
 * store บนที่บันทึกของเซิร์ฟเวอร์ (ไม่ส่ง ledger = getServices().friends) · ไม่มีที่บันทึก = undefined (บล็อกอยู่ในหน่วยความจำอย่างเดียว)
 * ใช้: `new ChatService({ ..., blocks: chatBlockStore() })` หรือเรียกหลัง createServer
 */
export function chatBlockStore(options: { ledger?: FriendLedger | undefined; now?: () => number } = {}): ChatBlockStore | undefined {
  const ledger = "ledger" in options ? options.ledger : getServices().friends;
  const now = options.now ?? Date.now;
  if (!ledger) return undefined;
  return {
    load: (playerId) => ledger.blockList(playerId),
    set: (blockerId, blockedId, on, keep) => ledger.setBlock(blockerId, blockedId, on, now(), keep),
  };
}
