// (G18.117 แชมป์ 31 ธ.ค. 2026) รายละเอียดของการเชื่อมต่อที่ลงบันทึกได้ ใช้หาว่าทำไมผู้เล่นหลุด
// - ชนิดเครื่องแบบหยาบเท่านั้น (phone|pc / ระบบ / ตระกูลเบราว์เซอร์) อ่านจาก user agent แล้วทิ้ง ไม่เก็บตัวเต็ม รุ่นเครื่อง หรือเลขรุ่น
// - สายขาดแบบไหน: silent = เงียบจนเซิร์ฟเวอร์ตัดเอง (เน็ตหาย เครื่องหลับ) · closed = ปลายทางปิดสายทันที (ปิดแอป หน้าล้ม)
// - การเล่นครั้งก่อนจบอย่างไร ตามที่หน้าเกมบอก (shared/last-visit.ts)
import { C2S, readLastVisit, type LastVisitMessage } from "@upclass/shared";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";

const INAPP = /FBA[NV]|FB_IAB|Messenger|Instagram|\bLine\/|MicroMessenger|TikTok|musical_ly|Bytedance|Twitter|Snapchat|Pinterest|Telegram|; wv\)/i;

/** "phone/ios/safari" · แท็บเล็ตนับเป็น phone · iPad ที่ขอเว็บแบบคอมบอกตัวเองเป็น Mac จึงแยกไม่ได้ · ไม่มี user agent = undefined */
export function deviceOf(userAgent: string | null | undefined): string | undefined {
  if (!userAgent) return undefined;
  const ua = userAgent.slice(0, 1000);
  const os = /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : /Windows/.test(ua) ? "windows" : /Macintosh/.test(ua) ? "mac" : "other";
  // หน้าเว็บในแอปบน iPhone ไม่มีคำว่า Safari ต่อท้าย
  const browser = INAPP.test(ua) || (os === "ios" && !/Safari\//.test(ua)) ? "inapp"
    : /Edg(?:e|A|iOS)?\//.test(ua) ? "edge"
    : /Firefox\/|FxiOS\//.test(ua) ? "other"
    : /Chrome\/|CriOS\//.test(ua) ? "chrome"
    : /Safari\//.test(ua) ? "safari" : "other";
  return `${os === "ios" || os === "android" ? "phone" : "pc"}/${os}/${browser}`;
}

/** จำนวนปิงที่ไม่ตอบก่อนเซิร์ฟเวอร์ตัด (ค่าเริ่มของ WebSocketTransport: ปิงทุก 3 วินาที = เงียบ 6–9 วินาที) */
const PINGS_BEFORE_CUT = 2;

/** เฉพาะสายที่ขาดโดยไม่มีคำลา (1006) */
export function cutOf(client: unknown, code: number | undefined): "silent" | "closed" | undefined {
  if (code !== 1006) return undefined;
  const pings = (client as { ref?: { pingCount?: unknown } } | null)?.ref?.pingCount;
  return typeof pings === "number" ? (pings >= PINGS_BEFORE_CUT ? "silent" : "closed") : undefined;
}

export const VISIT_EVERY_MS = 5_000;

/** รับ C2S.lastVisit: ค่าที่ไม่รู้จักทิ้ง · ที่นั่งเดียวลงบันทึกไม่ถี่กว่า VISIT_EVERY_MS · ไม่ตอบ ไม่เตะ */
export function attachLastVisit<C extends { sessionId: string }>(
  room: { onMessage(type: string, cb: (client: C, message: unknown) => unknown): unknown },
  log: (client: C, visit: LastVisitMessage) => void,
  now: () => number = Date.now,
): void {
  const last = new Map<string, number>();
  room.onMessage(C2S.lastVisit, (client, message) => {
    const at = now();
    if (at - (last.get(client.sessionId) ?? Number.NEGATIVE_INFINITY) < VISIT_EVERY_MS) return;
    const visit = readLastVisit(message);
    if (!visit) return;
    for (const [id, t] of last) if (at - t >= VISIT_EVERY_MS) last.delete(id);
    last.set(client.sessionId, at);
    const { map, ...rest } = visit;
    log(client, { ...rest, ...(map && Object.hasOwn(MAP_ROOMS, map) ? { map } : {}) });
  });
}
