// (G15.79 · แชมป์ 2 ม.ค. 2027 · เจ้าของสั่งทำเกม 2 ภาษา) หน้าเดียวกันสองภาษา: dist/<หน้า>.html = ไทย · dist/en/<หน้า>.html = อังกฤษ
// ที่อยู่ของหน้าไม่เปลี่ยน เลือกจากคุกกี้ที่หน้าเกมตั้ง (client/src/logic/language.ts) · ไม่มีคุกกี้ = ไทย
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/** "en" "th" = ผู้เล่นกดเลือกเอง · "en.auto" = หน้าเกมเดาจากเบราว์เซอร์ */
export const LANGUAGE_COOKIE = "upclass_lang";

export function wantsEnglish(cookie: string | undefined): boolean {
  for (const part of (cookie ?? "").split(";")) {
    const at = part.indexOf("=");
    if (at > 0 && part.slice(0, at).trim() === LANGUAGE_COOKIE) return /^en(\.auto)?$/.test(part.slice(at + 1).trim());
  }
  return false;
}

/** ไฟล์หน้าที่จะส่งให้คนนี้ file = หน้าไทยใน root · ยังไม่ได้ build หน้าอังกฤษ = หน้าไทย */
export function pageFor(root: string, file: string, cookie: string | undefined): string {
  if (!file.endsWith(".html") || dirname(file) !== resolve(root) || !wantsEnglish(cookie)) return file;
  const english = join(root, "en", file.slice(resolve(root).length + 1));
  return existsSync(english) ? english : file;
}
