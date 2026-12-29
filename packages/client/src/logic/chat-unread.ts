// (G15.55 แชมป์ ทีม C 29 ธ.ค. 2026 · เจ้าของสั่ง) ตัวเลขข้อความที่ยังไม่อ่านบนไอคอนแชตของมือถือ
import type { ChatLine } from "../view/renderer.ts";

/** นับเฉพาะข้อความของผู้เล่นคนอื่นที่ไม่ได้บล็อก · บรรทัดระบบ ของดรอป และข้อความของเราไม่นับ */
export function countsUnread(line: ChatLine, selfId: string | undefined, blocked: (playerId: string) => boolean): boolean {
  const from = line.kind === "chat" ? line.chat?.fromId : undefined;
  return !!from && from !== selfId && !blocked(from);
}

/** ตัวเลขบนไอคอน · 0 = ไม่แสดง · เกิน 99 = 99+ */
export function unreadText(count: number): string {
  return count <= 0 ? "" : count > 99 ? "99+" : String(count);
}
