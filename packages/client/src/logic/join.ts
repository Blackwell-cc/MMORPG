// ตัดสินว่าจะทำอะไรเมื่อเข้าห้องไม่สำเร็จ (ฟังก์ชันล้วน ทดสอบได้) · เจ้าของไฟล์: ลูกทีม ค (12 ธ.ค. รอบ 2)
// เซิร์ฟเวอร์ของทีม ข ปฏิเสธการเข้าห้องผิดด้วย JOIN_REDIRECT_CODE (4310) พร้อมห้องที่ตัวละครต้องอยู่
import { CLOSE_CODE_MOVED, readJoinRedirect, type JoinRedirect } from "@upclass/shared";

/** ตามการพาไปห้องอื่นติดกันได้สูงสุดเท่านี้ เกินแล้วรอแล้วลองใหม่ (กันวนไม่จบถ้าเซิร์ฟเวอร์ตอบสลับไปมา) */
export const MAX_JOIN_REDIRECTS = 2;

export type JoinFailure =
  /** ไปห้อง redirect.roomName ทันที ไม่ใส่ตั๋ว */
  | { kind: "redirect"; redirect: JoinRedirect }
  /** ถูกพาไปมาครบจำนวนแล้ว: รอสักครู่แล้วเริ่มนับใหม่ */
  | { kind: "redirect-limit"; redirect: JoinRedirect }
  /** ข้อผิดพลาดอื่น (เซิร์ฟเวอร์ปิด เล่นซ้อน ฯลฯ) ใช้การลองใหม่แบบเดิม */
  | { kind: "other" };

/** followed = จำนวนครั้งที่ตามไปแล้วติดกันตั้งแต่เข้าห้องสำเร็จครั้งล่าสุด */
export function classifyJoinError(err: unknown, followed: number, max = MAX_JOIN_REDIRECTS): JoinFailure {
  const redirect = readJoinRedirect(err);
  if (!redirect) return { kind: "other" };
  return followed < max ? { kind: "redirect", redirect } : { kind: "redirect-limit", redirect };
}

/** (G1.48) รหัสของด่านบัญชี ใช้หลายเหตุ (ไม่ได้เข้าสู่ระบบ ยังไม่มีตัวละคร) จึงแยกด้วยข้อความที่ตกลงกับเซิร์ฟเวอร์ "ต้องตั้งชื่อใหม่ก่อนเข้าเกม" */
export const ACCOUNT_REJECT_CODE = 4214;

/** เซิร์ฟเวอร์ไม่ให้เข้าเพราะชื่อไม่เหมาะสม ต้องตั้งชื่อใหม่ที่หน้าเลือกตัวละคร (ลองซ้ำไม่ช่วย) */
export function isRenameRequired(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const { code, message } = err as { code?: unknown; message?: unknown };
  return code === ACCOUNT_REJECT_CODE && typeof message === "string" && message.includes("ต้องตั้งชื่อใหม่");
}

/** ทำอะไรต่อเมื่อห้องปิด (onLeave) */
export type LeaveAction =
  /** กำลังย้ายแมพ: ทางย้ายแมพเข้าห้องใหม่เอง */
  | "transfer"
  /** CLOSE_CODE_MOVED: ตัวละครไปเล่นที่หน้าอื่นแล้ว ห้ามต่อใหม่อัตโนมัติ */
  | "moved"
  /** เซิร์ฟเวอร์ตั้งใจให้ออก (CONSENTED) ไม่ต่อใหม่เอง */
  | "ended"
  /** ปิดแบบอื่น: เข้าห้องเดิมใหม่ */
  | "rejoin";

export function leaveAction(code: number, opts: { transferring: boolean; consentedCode: number }): LeaveAction {
  if (opts.transferring) return "transfer";
  if (code === CLOSE_CODE_MOVED) return "moved";
  if (code === opts.consentedCode) return "ended";
  return "rejoin";
}
