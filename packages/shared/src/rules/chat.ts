// กติกาข้อความแชต (G11.4 · แชมป์ 16 ธ.ค. 2026) · ใช้ทั้งเซิร์ฟเวอร์ (ตัดสิน) และเครื่องผู้เล่น (นับตัวอักษร เตือนก่อนส่ง)

/** ความยาวสูงสุดนับตามตัวอักษรที่เห็น (code point) ภาษาไทยสระและวรรณยุกต์นับแยก */
export const CHAT_TEXT_MAX = 120;

/** ข้อความดิบยาวเกินนี้ถือว่ารูปผิดทันที (กันข้อความใหญ่ผิดปกติ) */
export const CHAT_RAW_LIMIT = 1024;

/** อัตราส่ง: ได้ CHAT_BURST ข้อความภายใน CHAT_WINDOW_MS และห่างกันอย่างน้อย CHAT_GAP_MS */
export const CHAT_BURST = 5;
export const CHAT_WINDOW_MS = 10_000;
export const CHAT_GAP_MS = 400;

// ตัวควบคุมที่มองไม่เห็นและตัวกลับทิศ (ใช้ปลอมข้อความได้) ลบออก · ZWJ/ZWNJ ลบด้วย แชตไม่ต้องใช้
const INVISIBLE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f­​-‏‪-‮⁠-⁩﻿]/g;
const SPACES = /[\s 　]+/g;

/** ทำข้อความให้อยู่ในรูปเดียวกัน: NFC ลบตัวมองไม่เห็น บรรทัดใหม่และช่องว่างหลายตัวเป็นช่องเดียว ตัดหัวท้าย */
export function normalizeChatText(raw: string): string {
  return raw.normalize("NFC").replace(INVISIBLE, "").replace(SPACES, " ").trim();
}

export function chatTextLength(text: string): number {
  return Array.from(text).length;
}

export type ChatTextCheck = { ok: true; text: string } | { ok: false; reason: "empty" | "too-long" };

export function checkChatText(raw: string): ChatTextCheck {
  const text = normalizeChatText(raw);
  if (!text) return { ok: false, reason: "empty" };
  if (chatTextLength(text) > CHAT_TEXT_MAX) return { ok: false, reason: "too-long" };
  return { ok: true, text };
}

/** หาชื่อแบบไม่สนตัวพิมพ์และช่องว่าง (ตรงกับที่ตรวจชื่อซ้ำของ G1.2) */
export function chatNameKey(name: string): string {
  return name.normalize("NFC").replace(SPACES, " ").trim().toLocaleLowerCase("en");
}

/** ตัวนับอัตราส่งของผู้เล่น 1 คน · ไม่มี IO เวลาส่งเข้ามาเอง */
export class ChatRate {
  private readonly sent: number[] = [];

  constructor(
    private readonly burst = CHAT_BURST,
    private readonly windowMs = CHAT_WINDOW_MS,
    private readonly gapMs = CHAT_GAP_MS,
  ) {}

  /** ส่งได้ไหม · ได้ = นับครั้งนี้แล้ว · ไม่ได้ = ต้องรออีกกี่ ms (ไม่นับ) */
  take(now: number): { ok: true } | { ok: false; retryAfterMs: number } {
    while (this.sent.length && now - this.sent[0]! >= this.windowMs) this.sent.shift();
    const last = this.sent[this.sent.length - 1];
    let wait = 0;
    if (last !== undefined && now - last < this.gapMs) wait = this.gapMs - (now - last);
    if (this.sent.length >= this.burst) wait = Math.max(wait, this.windowMs - (now - this.sent[0]!));
    if (wait > 0) return { ok: false, retryAfterMs: Math.ceil(wait) };
    this.sent.push(now);
    return { ok: true };
  }
}
