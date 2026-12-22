// (G18.30) ผู้เล่นปิดหน้าเกม (C2S.closingPage ตอน pagehide): คนอื่นเห็นตัวหายทันที
// แต่ตัวละครเป็นแบบ "หลุด" ทุกอย่าง (รอต่อใหม่ 30 วินาที HP ตำแหน่ง ล้มอยู่ คูลดาวน์ ปาร์ตี้ เหมือนเดิม)
// รีโหลดหน้าจึงกลับมาที่เดิมด้วย HP เดิม ไม่ใช่ทางเติมเลือดหรือหนีตอนล้ม
//
// กันตัวล่องหน: ห้องตัดซ็อกเก็ตนี้เองทันทีด้วย kickClient ซึ่งเลิกฟังข้อความจากซ็อกเก็ตนี้ก่อน
// แล้วเรียก onDrop ของห้อง (ไม่ใช่ onLeave) จึงส่ง "ปิดหน้า" แล้วเดิน ตี หรือเก็บของต่อไม่ได้
import { CloseCode } from "colyseus";

export interface PageCloseSeat {
  disconnected: boolean;
  pageClosed: boolean;
}

export interface PageCloseRoom {
  kickClient(sessionId: string, closeCode?: number, reason?: string): void;
}

/** ซ่อนตัวแล้วตัดการเชื่อมต่อแบบหลุด (รอต่อใหม่ตามปกติ) · ไม่มีตัวละครหรือหลุดอยู่แล้ว = ไม่ทำอะไร */
export function closePage(room: PageCloseRoom, sessionId: string, seat: PageCloseSeat | undefined): void {
  if (!seat || seat.disconnected) return;
  seat.pageClosed = true;
  room.kickClient(sessionId, CloseCode.MAY_TRY_RECONNECT, "closing-page");
}
