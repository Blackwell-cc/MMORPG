// (G17.2 G17.6 แชมป์ ทีม F 16 ธ.ค. 2026) ค่าที่เซิร์ฟเวอร์และหน้าเกมใช้ร่วมกันตอนเปิดเบต้า
// รหัสเชิญ: เซิร์ฟเวอร์ตรวจตอนเข้าห้อง (onAuth) · ไม่ตั้งรหัส = เปิดตามเดิม (โหมดพัฒนา)
import type { JoinOptions } from "./protocol.ts";
import type { UpdateClosing, UpdateNews } from "./update-news.ts";

/**
 * เซิร์ฟเวอร์ปฏิเสธการเข้าห้องเพราะรหัสเชิญ (ขาด ผิด หรือลองผิดหลายครั้ง)
 * ข้อความ (message) ของข้อผิดพลาดเป็นเหตุผลภาษาไทยที่แสดงให้ผู้เล่นได้เลย · ถัดจาก JOIN_REDIRECT_CODE 4310 และ CLOSE_CODE_MOVED 4311
 */
export const INVITE_REJECT_CODE = 4320;

/**
 * เซิร์ฟเวอร์มีผู้เล่นครบจำนวนที่ตั้งไว้ (UPCLASS_MAX_PLAYERS) · message = เหตุผลภาษาไทย
 * คนที่อยู่ในเกมแล้วย้ายแมพ (มีตั๋ว) ไม่ถูกกันด้วยข้อนี้
 */
export const SERVER_FULL_CODE = 4321;
export const SERVER_FULL_TEXT = "เซิร์ฟเวอร์เต็มแล้ว รอสักครู่แล้วกดลองอีกครั้ง";

/**
 * ตัวเลือกเข้าห้องตอนเปิดเบต้า: เพิ่มรหัสเชิญ (ห้องอ่านเฉพาะช่องที่รู้จัก ช่องนี้จึงไม่กระทบห้อง)
 * (G17.42) pageBuild = รุ่นของหน้าเกม ("" = ไม่รู้) · มีช่องนี้ = หน้านี้รับ S2C.updateNotice ได้
 * (G17.77) resting = หน้านี้เพิ่งรีเฟรชเพราะอัปเดต ผู้เล่นยังไม่กดอ่าน: ห้องทุ่งให้ยืนพักโดยมอนตีไม่โดน จนกว่าจะกด
 */
export type BetaJoinOptions = JoinOptions & { inviteCode?: string; pageBuild?: string; resting?: boolean };

/** รหัสเชิญยาวสุดที่รับ (ยาวกว่านี้ตัดทิ้งก่อนเทียบ ไม่ต้องอ่านทั้งก้อน) */
export const INVITE_CODE_MAX = 64;

/**
 * ทำรหัสให้อยู่รูปเดียวกันก่อนเทียบ: ตัวใหญ่ ตัดช่องว่างและขีด · "upc-7k3m q9tx" = "UPC7K3MQ9TX"
 * เพื่อนพิมพ์ตามที่เห็นในแชตได้โดยไม่ต้องสนตัวเล็กตัวใหญ่หรือขีด
 */
export function normalizeInviteCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.slice(0, INVITE_CODE_MAX * 2).toUpperCase().replace(/[\s\-_]/g, "").slice(0, INVITE_CODE_MAX);
}

export type InviteRejectReason = "invite-required" | "invite-wrong" | "invite-limited";

/** เหตุผลภาษาไทยที่เซิร์ฟเวอร์ส่งกลับ และหน้าเกมแสดง */
export const INVITE_TEXT: Record<InviteRejectReason, string> = {
  "invite-required": "ต้องใส่รหัสเชิญก่อนเข้าเกม",
  "invite-wrong": "รหัสเชิญไม่ถูกต้อง ตรวจตัวอักษรอีกครั้ง หรือขอรหัสใหม่จากคนที่ชวน",
  "invite-limited": "ใส่รหัสผิดหลายครั้งเกินไป รอ 10 นาทีแล้วลองใหม่",
};

/** หน้าเกมถามเซิร์ฟเวอร์ก่อนเข้า: ต้องใช้รหัสไหม (GET) · ตรวจรหัส (POST {code}) */
export const BETA_INFO_PATH = "/beta";
export const BETA_INVITE_PATH = "/beta/invite";

export interface BetaInfo {
  /** เปิดแบบเบต้า (โหมดจริง) */
  beta: boolean;
  inviteRequired: boolean;
  /** รุ่นที่ build (commit) */
  version: string;
  /** (G18.29) เซิร์ฟเวอร์รับ Mage และ Archer ทดลอง (UPCLASS_TRIAL_CLASSES) · ไม่มีหรือ false = Warrior อย่างเดียว */
  trialClasses?: boolean;
  /** (G17.42) รุ่นของหน้าเกมที่จะได้เมื่อรีเฟรช รายการอัปเดต และประกาศก่อนปิด · ไม่มี = ไม่รู้หรือไม่มี */
  build?: string;
  news?: UpdateNews;
  closing?: UpdateClosing;
}

export type InviteCheckResult = { ok: true } | { ok: false; reason: InviteRejectReason; message: string };

/** อ่านข้อผิดพลาดตอนเข้าห้อง: ถูกปฏิเสธเพราะรหัสเชิญไหม คืนเหตุผลภาษาไทย (ไม่ใช่ = null) */
export function readInviteReject(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (code !== INVITE_REJECT_CODE) return null;
  return typeof message === "string" && message ? message : INVITE_TEXT["invite-wrong"];
}

/** เซิร์ฟเวอร์เต็มไหม คืนเหตุผลภาษาไทย (ไม่ใช่ = null) */
export function readServerFull(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (code !== SERVER_FULL_CODE) return null;
  return typeof message === "string" && message ? message : SERVER_FULL_TEXT;
}
