// (G17.32 แชมป์ ทีม G 22 ธ.ค. 2026) ส่งความเห็นถึงทีม: ตัวต่อของเกม (ผูกครั้งเดียวใน game-start.ts) + ข้อความบนหน้าต่าง
// ส่งแค่ชนิดกับข้อความ เซิร์ฟเวอร์เติมแมพ ตำแหน่ง เลเวล และรุ่นเกมเอง · requestId เดิมส่งซ้ำ (กดส่งใหม่หลังหมดเวลา) = เซิร์ฟเวอร์นับครั้งเดียว
import { FEEDBACK_TEXT_MAX, type FeedbackKind, type FeedbackResult, type FeedbackSendMessage } from "@upclass/shared";
import type { GameLink } from "../net/link.ts";

/** ผลที่หน้าต่างเห็น: ของเซิร์ฟเวอร์ หรือยังไม่ได้ต่อ (offline) หรือเซิร์ฟเวอร์ไม่ตอบในเวลา (timeout) */
export type FeedbackOutcome = FeedbackResult | { requestId: string; ok: false; reason: "offline" | "timeout"; retryAfterMs?: undefined; duplicate?: undefined };

type FeedbackLink = Pick<GameLink, "sendFeedback" | "on">;

/** ปุ่มในหน้าตั้งค่ายิงเหตุการณ์นี้ที่ window (detail = กล่อง HUD) · ui/feedback-window.ts เปิดหน้าต่าง */
export const FEEDBACK_OPEN_EVENT = "upclass:feedback-open";

let bound: FeedbackLink | undefined;

/** game-start.ts เรียกครั้งเดียวตอนสร้างเกม */
export function bindFeedbackLink(link: FeedbackLink | undefined): void {
  bound = link;
}

export function newFeedbackRequestId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  return c?.randomUUID ? c.randomUUID() : `fb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** ส่ง 1 ครั้ง รอคำตอบที่ requestId ตรงกัน · ไม่ได้ต่อ = offline ทันที · ไม่ตอบใน timeoutMs = timeout */
export function sendFeedback(msg: FeedbackSendMessage, link: FeedbackLink | undefined = bound, timeoutMs = 8000): Promise<FeedbackOutcome> {
  return new Promise((resolve) => {
    if (!link?.sendFeedback) return resolve({ requestId: msg.requestId, ok: false, reason: "offline" });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = link.on("feedbackResult", (r) => {
      if (r.requestId !== msg.requestId) return;
      finish(r);
    });
    const finish = (r: FeedbackOutcome) => {
      if (timer !== undefined) clearTimeout(timer);
      off();
      resolve(r);
    };
    if (!link.sendFeedback(msg)) return finish({ requestId: msg.requestId, ok: false, reason: "offline" });
    timer = setTimeout(() => finish({ requestId: msg.requestId, ok: false, reason: "timeout" }), timeoutMs);
  });
}

/** ข้อความบนหน้าต่าง (ไทยเป็นหลัก ป้ายอังกฤษตัวเล็กแบบเดียวกับ HUD ที่ใช้ Base EXP / Job Lv.) */
export const FEEDBACK_TEXT = {
  title: "ส่งความเห็น",
  titleEn: "Feedback",
  open: "ส่งความเห็น",
  openHint: "แจ้งปัญหา ขอปรับ หรือบอกสิ่งที่ชอบถึงทีม",
  intro: "เล่าให้ทีมฟังได้เลย ทีมจะเห็นแมพ ตำแหน่ง และเลเวลตอนที่กดส่งด้วย",
  kindLabel: "เรื่องที่อยากบอก",
  kinds: {
    bug: { th: "เจอปัญหา", en: "Problem" },
    idea: { th: "อยากให้ปรับ", en: "Suggestion" },
    like: { th: "ชอบ", en: "I like it" },
  } satisfies Record<FeedbackKind, { th: string; en: string }>,
  textLabel: "รายละเอียด",
  placeholder: {
    bug: "เกิดอะไรขึ้น ทำอะไรอยู่ตอนนั้น",
    idea: "อยากให้ปรับอะไร ตรงไหน",
    like: "ชอบอะไรในเกม",
  } satisfies Record<FeedbackKind, string>,
  count: (n: number) => `${n}/${FEEDBACK_TEXT_MAX}`,
  send: "ส่ง",
  sendEn: "Send",
  sending: "กำลังส่ง…",
  thanks: "ส่งแล้ว ขอบคุณครับ",
  thanksEn: "Sent. Thank you!",
  another: "ส่งอีกเรื่อง",
  close: "ปิด",
  privacy: "ไม่ต้องใส่อีเมล รหัสผ่าน หรือรหัสเชิญ",
} as const;

/** เหตุที่ส่งไม่สำเร็จเป็นคำไทยสั้น ๆ */
export function feedbackFailText(r: FeedbackOutcome): string {
  switch (r.reason) {
    case "empty":
      return "พิมพ์ข้อความก่อนส่ง";
    case "too-long":
      return `ข้อความยาวเกิน ${FEEDBACK_TEXT_MAX} ตัวอักษร`;
    case "rate-limited": {
      const s = Math.max(1, Math.ceil((r.retryAfterMs ?? 15_000) / 1000));
      return s >= 90 ? `ส่งถี่เกินไป ลองใหม่ในอีก ${Math.ceil(s / 60)} นาที` : `ส่งถี่เกินไป ลองใหม่ในอีก ${s} วินาที`;
    }
    case "offline":
      return "ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์ ลองกดส่งอีกครั้ง";
    case "timeout":
      return "เซิร์ฟเวอร์ยังไม่ตอบ ลองกดส่งอีกครั้ง (ไม่ส่งซ้ำ)";
    case "not-seated":
      return "ยังไม่ได้อยู่ในเกม ลองใหม่อีกครั้ง";
    case "unavailable":
      return "ตอนนี้ระบบรับความเห็นไม่ได้ ลองใหม่ภายหลัง";
    default:
      return "ส่งไม่สำเร็จ ลองใหม่อีกครั้ง";
  }
}
