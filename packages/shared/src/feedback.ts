// (G17.32 แชมป์ ทีม G 22 ธ.ค. 2026) ปุ่มส่งความเห็นในเกม: รูปข้อความและกติกาข้อความ ใช้ทั้งเซิร์ฟเวอร์ (ตัดสิน) และเครื่องผู้เล่น (นับตัวอักษร)
// เครื่องผู้เล่นส่งแค่ชนิดกับข้อความ · เซิร์ฟเวอร์เติมเวลา ชื่อตัวละคร อาชีพ เลเวล แมพ ตำแหน่ง และรุ่นเกมเอง
// ไม่มีชื่อบัญชี อีเมล รหัสผ่าน รหัสเชิญ หรือ IP ในข้อความหรือที่เก็บ · ข้อความเป็นข้อความดิบ ห้ามแสดงเป็น HTML

export type FeedbackKind = "bug" | "idea" | "like";

/** ลำดับปุ่มในหน้าต่าง: เจอปัญหา · อยากให้ปรับ · ชอบ */
export const FEEDBACK_KINDS: readonly FeedbackKind[] = ["bug", "idea", "like"];

/** ความยาวสูงสุดนับตามตัวอักษรที่เห็น (code point) เหมือนแชต */
export const FEEDBACK_TEXT_MAX = 500;

/** ข้อความดิบยาวเกินนี้ถือว่ารูปผิดทันที (กันข้อความใหญ่ผิดปกติ) */
export const FEEDBACK_RAW_LIMIT = 4000;

/** อัตราส่งต่อผู้เล่น: ห่างกันอย่างน้อย 15 วินาที และไม่เกิน 5 ครั้งใน 10 นาที */
export const FEEDBACK_GAP_MS = 15_000;
export const FEEDBACK_BURST = 5;
export const FEEDBACK_WINDOW_MS = 10 * 60_000;

/** C2S.feedbackSend · requestId เดิมส่งซ้ำ (กดรัว ต่อใหม่) = นับครั้งเดียว ได้คำตอบเดิม */
export interface FeedbackSendMessage {
  requestId: string;
  kind: FeedbackKind;
  text: string;
}

export type FeedbackFailReason = "bad-request" | "not-seated" | "empty" | "too-long" | "rate-limited" | "unavailable";

/** S2C.feedbackResult · ok = เก็บลงที่เก็บแล้ว · duplicate = รหัสคำขอนี้เคยรับแล้ว (ไม่เก็บซ้ำ) */
export interface FeedbackResult {
  requestId: string;
  ok: boolean;
  duplicate?: boolean;
  reason?: FeedbackFailReason;
  /** rate-limited: ส่งใหม่ได้ในอีกกี่มิลลิวินาที */
  retryAfterMs?: number;
}

export function isFeedbackKind(v: unknown): v is FeedbackKind {
  return typeof v === "string" && (FEEDBACK_KINDS as readonly string[]).includes(v);
}

// ตัวควบคุมที่มองไม่เห็นและตัวกลับทิศ (ใช้ปลอมข้อความได้) · เก็บขึ้นบรรทัดใหม่ไว้ (\n) แท็บเป็นช่องว่าง
const INVISIBLE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

/** ทำข้อความให้อยู่ในรูปเดียวกัน: NFC ลบตัวมองไม่เห็น ช่องว่างในบรรทัดเหลือช่องเดียว บรรทัดว่างติดกันเหลือบรรทัดเดียว ตัดหัวท้าย */
export function normalizeFeedbackText(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(INVISIBLE, "")
    .split("\n")
    .map((line) => line.replace(/[ \u00a0\u3000]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function feedbackTextLength(text: string): number {
  return Array.from(text).length;
}

export type FeedbackTextCheck = { ok: true; text: string } | { ok: false; reason: "empty" | "too-long" };

export function checkFeedbackText(raw: string): FeedbackTextCheck {
  const text = normalizeFeedbackText(raw);
  if (!text) return { ok: false, reason: "empty" };
  if (feedbackTextLength(text) > FEEDBACK_TEXT_MAX) return { ok: false, reason: "too-long" };
  return { ok: true, text };
}
