// บันทึกข้อความในกล่องแชท V34 (เฉพาะข้อความระบบในเครื่อง ยังไม่มีแชทผู้เล่น) · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.)
// ทุกบรรทัดมาจากเหตุการณ์ที่เซิร์ฟเวอร์ยืนยันแล้ว (เข้าแมพ ได้ EXP เก็บของ ภารกิจ ขายของ) ไม่ส่งอะไรออกไป
import type { ChatKind, ChatLine } from "../view/renderer.ts";

/** แท็กหน้าบรรทัดและสีตามแบบ V34 (hud32.mjs: [ระบบ] ทอง [ได้รับ] เขียวมิ้นต์ [ต่อสู้] ทอง) · [ขาย] ใช้สีมิ้นต์แบบของที่ได้ */
export const CHAT_TAGS: Readonly<Record<ChatKind, { tag: string; color: string }>> = {
  system: { tag: "ระบบ", color: "#ffe1a0" },
  loot: { tag: "ได้รับ", color: "#a0efc6" },
  combat: { tag: "ต่อสู้", color: "#ffe1a0" },
  trade: { tag: "ขาย", color: "#a0efc6" },
};

/** แท็บแชทตามแบบ V34 · ใช้ได้จริง: ทั้งหมด และ ระบบ (ข้อความทุกบรรทัดตอนนี้เป็นข้อความระบบ) */
export const CHAT_TABS = [
  { id: "all", label: "ทั้งหมด", open: true },
  { id: "world", label: "โลก", open: false },
  { id: "party", label: "ปาร์ตี้", open: false },
  { id: "guild", label: "กิลด์", open: false },
  { id: "system", label: "ระบบ", open: true },
] as const;

export type ChatTabId = (typeof CHAT_TABS)[number]["id"];

export class ChatLog {
  private readonly lines: ChatLine[] = [];

  constructor(private readonly max = 50) {}

  /** เพิ่มบรรทัด (ฉากเรียกครั้งเดียวต่อเหตุการณ์ที่ยืนยันแล้ว ของได้ 2 ครั้งติดกันจึงขึ้น 2 บรรทัดตามจริง) */
  add(line: ChatLine): boolean {
    const text = line.text.trim();
    if (!text) return false;
    this.lines.push({ kind: line.kind, text });
    while (this.lines.length > this.max) this.lines.shift();
    return true;
  }

  /** บรรทัดล่าสุด n บรรทัดของแท็บนี้ (เก่าไปใหม่) */
  visible(tab: ChatTabId, n: number): ChatLine[] {
    const pick = tab === "all" || tab === "system" ? this.lines : [];
    return pick.slice(-n);
  }

  get size(): number {
    return this.lines.length;
  }
}
