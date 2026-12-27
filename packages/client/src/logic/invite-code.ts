// (G17.2 G17.6 แชมป์ ทีม F 16 ธ.ค. 2026) รหัสเชิญฝั่งหน้าเกม: จำในเบราว์เซอร์ ถามเซิร์ฟเวอร์ และข้อความป้ายเบต้า
// เซิร์ฟเวอร์ตัดสินเสมอ (ตรวจซ้ำตอนเข้าห้อง) หน้านี้แค่ช่วยให้ผู้เล่นใส่รหัสก่อนเข้าเกม
import { readClosing, readNews } from "./update-notice.ts";
import { BETA_INFO_PATH, BETA_INVITE_PATH, normalizeInviteCode, type BetaInfo, type InviteCheckResult } from "@upclass/shared/beta.ts";

export const INVITE_STORAGE = "upclass.invite";

/** ข้อความหน้าใส่รหัสและป้ายมุมจอ (ไม่อยู่ใน text-th.ts เพื่อไม่แตะไฟล์ร้อน) */
export const BETA_TEXT = {
  tag: "BETA · กำลังพัฒนา",
  reset: "เกมยังพัฒนาอยู่ ข้อมูลตัวละครอาจถูกรีเซ็ตระหว่างทดสอบ",
  title: "UPCLASS Online",
  heading: "ทดสอบรอบเบต้า (เฉพาะคนที่ได้รับเชิญ)",
  label: "รหัสเชิญ",
  placeholder: "เช่น UPC-7K3M-Q9TX",
  submit: "เข้าเกม",
  checking: "กำลังตรวจรหัส…",
  offline: "ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง",
} as const;

/**
 * ป้ายเบต้าและการถามเซิร์ฟเวอร์เรื่องรหัสเชิญ (GET /beta): ไฟล์ build จริงเสมอ · ตอนพัฒนาเฉพาะเมื่อเปิดหน้าด้วย ?beta=1
 * เซิร์ฟเวอร์ตอนพัฒนา (npm run dev / playtest) ไม่มีเส้นทาง /beta: ถามทุกครั้งจะขึ้น 404 ในคอนโซลให้เจ้าของเห็นทุกรอบ
 * ลองประตูรหัสเชิญตอนพัฒนา (UPCLASS_INVITE_CODES): เปิดหน้าด้วย ?beta=1
 */
export function betaUiEnabled(isProd: boolean, search: string): boolean {
  return isProd || new URLSearchParams(search).get("beta") === "1";
}

export const INVITE_REFRESH_HINT = "รีเฟรชหน้าเว็บเพื่อใส่รหัสเชิญใหม่";

/** ที่เก็บของเบราว์เซอร์ · ไม่มี (Node ในเทสต์ หรือเบราว์เซอร์ปิดไว้) = undefined */
function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

export function loadInviteCode(storage: Pick<Storage, "getItem"> | undefined = browserStorage()): string {
  try {
    return normalizeInviteCode(storage?.getItem(INVITE_STORAGE) ?? "");
  } catch {
    return "";
  }
}

export function saveInviteCode(code: string, storage: Pick<Storage, "setItem"> | undefined = browserStorage()): void {
  try {
    storage?.setItem(INVITE_STORAGE, normalizeInviteCode(code));
  } catch {
    // เบราว์เซอร์ไม่ให้เก็บ (โหมดส่วนตัวบางแบบ): ใช้ได้เฉพาะรอบนี้
  }
}

export function forgetInviteCode(storage: Pick<Storage, "removeItem"> | undefined = browserStorage()): void {
  try {
    storage?.removeItem(INVITE_STORAGE);
  } catch {
    // ไม่มีที่เก็บ
  }
}

type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** ถามเซิร์ฟเวอร์ว่าต้องใช้รหัสไหม · ติดต่อไม่ได้หรือเซิร์ฟเวอร์รุ่นเก่า = undefined (เข้าเกมตามเดิม เซิร์ฟเวอร์ตัดสินตอนเข้าห้อง) */
export async function fetchBetaInfo(base: string, fetcher: FetchLike = fetch, timeoutMs = 4000): Promise<BetaInfo | undefined> {
  try {
    const res = await fetcher(`${base}${BETA_INFO_PATH}`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return undefined;
    const body = (await res.json()) as Partial<BetaInfo>;
    if (typeof body?.inviteRequired !== "boolean") return undefined;
    // (G18.29) trialClasses มีเฉพาะเมื่อเซิร์ฟเวอร์เปิดคลาสทดลอง (ไม่มี = Warrior อย่างเดียว เหมือนเซิร์ฟเวอร์รุ่นก่อน)
    // (G17.42) รุ่นของหน้าเกม รายการอัปเดต และประกาศก่อนปิด (มีเมื่อเซิร์ฟเวอร์บอก)
    const news = readNews(body.news);
    const closing = readClosing(body.closing);
    return {
      beta: body.beta === true, inviteRequired: body.inviteRequired, version: typeof body.version === "string" ? body.version : "", ...(body.trialClasses === true ? { trialClasses: true } : {}),
      ...(typeof body.build === "string" && body.build ? { build: body.build } : {}), ...(news ? { news } : {}), ...(closing ? { closing } : {}),
    };
  } catch {
    return undefined;
  }
}

/** ตรวจรหัสกับเซิร์ฟเวอร์ · ติดต่อไม่ได้ = undefined */
export async function checkInviteCode(base: string, code: string, fetcher: FetchLike = fetch, timeoutMs = 6000): Promise<InviteCheckResult | undefined> {
  try {
    const res = await fetcher(`${base}${BETA_INVITE_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: normalizeInviteCode(code) }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = (await res.json()) as Partial<{ ok: boolean; reason: string; message: string }>;
    if (body?.ok === true) return { ok: true };
    if (body?.ok === false && typeof body.message === "string") return { ok: false, reason: (body.reason as never) ?? "invite-wrong", message: body.message };
    return undefined;
  } catch {
    return undefined;
  }
}
