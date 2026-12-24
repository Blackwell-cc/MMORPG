// (G9.88 ต่อ 2 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ที่อยู่ไฟล์ภาพแมพแบบมีรุ่น: กลับมาแมพเดิมไม่ต้องถามเซิร์ฟเวอร์อีก
// ตอน build (vite.config.ts artVersions) คิดรหัสเนื้อหาของแต่ละโฟลเดอร์ใน public/art (ชื่อและเนื้อหาทุกไฟล์ในโฟลเดอร์)
// ใส่ในหน้าเกมเป็น __UPCLASS_ART_V__ และเขียน dist/art-versions.json ให้เซิร์ฟเวอร์ (packages/server/src/beta/http.ts)
// - ไฟล์ใน art/<โฟลเดอร์>/ ขอด้วย ?v=<รหัสของโฟลเดอร์> · เซิร์ฟเวอร์ตอบ immutable เฉพาะรหัสที่ตรงของตอนนี้
// - ภาพในโฟลเดอร์เปลี่ยนแม้ไฟล์เดียว = รหัสใหม่ = ที่อยู่ใหม่ (ไม่มีภาพเก่าค้างแคช)
// - ไม่มีรหัส (vite dev, เทสต์ node, โฟลเดอร์อื่น) = ที่อยู่เดิม เซิร์ฟเวอร์ตอบ no-cache เหมือนเดิม
declare const __UPCLASS_ART_V__: Readonly<Record<string, string>> | undefined;

/** รหัสเนื้อหาของโฟลเดอร์ภาพ (ชื่อโฟลเดอร์ใต้ art/ → รหัส) · ไม่ได้ build = ว่าง */
export const ART_VERSIONS: Readonly<Record<string, string>> = typeof __UPCLASS_ART_V__ !== "undefined" ? __UPCLASS_ART_V__ : {};

const BASE = import.meta.env?.BASE_URL ?? "/";

/**
 * ที่อยู่ไฟล์ภาพพร้อมรุ่นของโฟลเดอร์ (art/<โฟลเดอร์>/…?v=รหัส) · ทาง ../ ทำให้เรียบก่อน (ไฟล์เดียวกันจากหลายแมพ = ที่อยู่เดียว)
 * ไม่ใช่ไฟล์ใต้ art/<โฟลเดอร์>/ · ไม่รู้รหัสของโฟลเดอร์ · มี ? หรือ # อยู่แล้ว = คืนเหมือนเดิม
 */
export function versionedArt(url: string, versions: Readonly<Record<string, string>> = ART_VERSIONS): string {
  if (url.includes("?") || url.includes("#")) return url;
  const full = /^[a-z][a-z0-9+.-]*:/i.test(url);
  let u: URL;
  try {
    u = new URL(url, `http://art.invalid${BASE}`);
  } catch {
    return url;
  }
  const art = `${BASE}art/`;
  if (!u.pathname.startsWith(art)) return url;
  const parts = u.pathname.slice(art.length).split("/");
  const v = parts.length > 1 ? versions[decodeURIComponent(parts[0]!)] : undefined;
  if (!v) return url;
  u.search = `?v=${v}`;
  return full ? u.href : u.pathname + u.search;
}
