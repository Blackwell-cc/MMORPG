// แชตในเกม (G11.4 ส่งข้อความ · G11.5 กระซิบ บล็อก รายงาน) · เจ้าของไฟล์: แชมป์ (16 ธ.ค. 2026)
// รูปข้อความระหว่างเครื่องผู้เล่นกับเซิร์ฟเวอร์ · กติกาข้อความและอัตราส่งอยู่ใน rules/chat.ts
// เซิร์ฟเวอร์ตัดสินทุกอย่าง: ผู้ส่งมาจากที่นั่งในห้อง (ไม่เชื่อชื่อจากเครื่องผู้เล่น) ผู้รับตามช่อง บล็อก และอัตราส่ง
// ไม่บันทึกประวัติแชตลงดิสก์ (เก็บข้อความล่าสุดในหน่วยความจำไว้ให้รายงานอ้างถึงเท่านั้น) · บล็อกอยู่ในหน่วยความจำจนเซิร์ฟเวอร์เริ่มใหม่

/** ช่องที่ส่งได้ · guild เฉพาะสมาชิกกิลด์ (guildId ตรงกับกิลด์ของผู้ส่ง) นอกนั้นเซิร์ฟเวอร์ตอบ guild-closed */
export type ChatChannel = "world" | "party" | "guild" | "whisper";

export const CHAT_CHANNELS: readonly ChatChannel[] = ["world", "party", "guild", "whisper"];

/** C2S.chatSend · whisper ต้องมี to (ชื่อผู้รับตามที่เห็น เซิร์ฟเวอร์หาเองแบบไม่สนตัวพิมพ์และช่องว่างหัวท้าย) */
export interface ChatSendMessage {
  requestId: string;
  channel: ChatChannel;
  text: string;
  to?: string;
  guildId?: string;
}

/** ข้อความที่เซิร์ฟเวอร์ส่งต่อแล้ว (S2C.chat) · id ใช้อ้างตอนรายงาน · ชื่อเป็นชื่อจริงตอนส่ง ไม่แก้ */
export interface ChatEvent {
  id: string;
  channel: ChatChannel;
  guildId?: string;
  fromId: string;
  fromName: string;
  text: string;
  /** เวลาเซิร์ฟเวอร์ (ms) */
  at: number;
  /** กระซิบ: ผู้รับ (ทั้งผู้ส่งและผู้รับได้ข้อความเดียวกัน) */
  toId?: string;
  toName?: string;
  /** (G15.81) ข้อความของระบบในภาษาอังกฤษ (ประกาศอัปเดต) · ข้อความของผู้เล่นไม่มีช่องนี้ */
  en?: string;
}

export type ChatRejectReason =
  | "bad-request"
  | "empty"
  | "too-long"
  /** ส่งถี่เกิน ดู retryAfterMs */
  | "rate-limited"
  /** ช่องปาร์ตี้แต่ไม่มีปาร์ตี้ (ไม่ส่งไปช่องอื่นแทน) */
  | "no-party"
  | "guild-closed"
  /** กระซิบหาตัวเอง */
  | "self"
  /** กระซิบ: ไม่พบผู้รับที่ออนไลน์ หรือผู้รับไม่รับข้อความจากเรา (ตอบเหมือนกันเพื่อไม่บอกว่าโดนบล็อก) */
  | "target-unavailable"
  /** กระซิบหาคนที่เราบล็อกไว้ ต้องปลดก่อน */
  | "you-blocked"
  /** ผู้ส่งไม่ได้อยู่ในห้อง หรือกำลังหลุด */
  | "not-seated";

/** S2C.chatResult คำตอบของ C2S.chatSend (ส่งรหัสเดิมซ้ำ = ได้คำตอบเดิม ไม่ส่งข้อความซ้ำ) */
export interface ChatResult {
  requestId: string;
  ok: boolean;
  reason?: ChatRejectReason;
  /** rate-limited: รออีกกี่ ms */
  retryAfterMs?: number;
  /** สำเร็จ: ข้อความที่ส่งออกไป (ผู้ส่งได้ทาง S2C.chat ด้วย) */
  messageId?: string;
}

/** C2S.chatBlock บล็อก/ปลดบล็อกด้วยรหัสผู้เล่น (จากบรรทัดแชตที่กด) · คำตอบ S2C.chatBlocks พร้อม requestId */
export interface ChatBlockMessage {
  requestId: string;
  playerId: string;
  block: boolean;
}

export interface ChatBlockedPlayer {
  playerId: string;
  name: string;
}

/** S2C.chatBlocks รายชื่อที่เราบล็อกทั้งหมด · ตอบ C2S.chatBlock (มี requestId และ ok) และ C2S.chatSync (ไม่มี requestId) */
export interface ChatBlocksEvent {
  requestId?: string;
  ok?: boolean;
  /** server-error (G11.39) = เขียนที่บันทึกบล็อกไม่สำเร็จ รายชื่อไม่เปลี่ยน ลองใหม่ได้ */
  reason?: "bad-request" | "self" | "unknown-player" | "rate-limited" | "server-error";
  blocked: ChatBlockedPlayer[];
}

export type ChatReportReason = "spam" | "abuse" | "scam" | "other";

export const CHAT_REPORT_REASONS: readonly ChatReportReason[] = ["spam", "abuse", "scam", "other"];

/** C2S.chatReport รายงานข้อความที่เราได้รับ · เซิร์ฟเวอร์อ้างข้อความต้นทางจากของที่เก็บไว้เอง ไม่เชื่อข้อความจากเครื่องผู้เล่น */
export interface ChatReportMessage {
  requestId: string;
  messageId: string;
  reason: ChatReportReason;
}

/** S2C.chatReportResult · ok = ระบบรับแล้ว (บันทึกแล้ว) · รายงานซ้ำข้อความเดิม = ok พร้อม duplicate */
export interface ChatReportResult {
  requestId: string;
  ok: boolean;
  duplicate?: boolean;
  reason?: "bad-request" | "unknown-message" | "own-message" | "rate-limited";
}
