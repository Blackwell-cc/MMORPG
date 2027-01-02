// (G17.23 แชมป์ ทีม F 19 ธ.ค. 2026) หน้าเกมกับเซิร์ฟเวอร์ต้องเปิดแผนที่ชุดเดียวกัน
// สวิตช์แผนที่ (UPCLASS_HOLLOWWOOD UPCLASS_BELL_PINES …) ถูกฝังในหน้าเกมตอน build (vite.config.ts define)
// และเซิร์ฟเวอร์อ่านตอนเปิด · build ไม่ได้รับค่า = หน้าเกมปิดแผนที่ทั้งที่เซิร์ฟเวอร์เปิด (เจอจริงรุ่น b0e06865)
// beta-update จึง build ด้วยค่าจากไฟล์ค่าตั้ง + --set แบบเดียวกับที่เซิร์ฟเวอร์จะใช้ แล้วจดค่าลง build-info.json
// ให้ check/rehearse/go เทียบกับเซิร์ฟเวอร์ก่อนเปิดจริง
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** ชื่อ UPCLASS_* ที่หน้าเกมฝังตอน build (อ่านจาก define ใน vite.config.ts) */
export function clientSwitchNames(viteConfigText) {
  return [...new Set([...viteConfigText.matchAll(/process\.env\.(UPCLASS_[A-Z0-9_]+)/g)].map((m) => m[1]))].sort();
}

/** ค่าที่เซิร์ฟเวอร์จะเห็น: UPCLASS_* จากไฟล์ค่าตั้ง แล้ว --set ทับ (เหมือนลำดับตอนเปิด: ค่าที่ตั้งก่อนชนะไฟล์) */
export function serverVars(fileEnv = {}, sets = {}) {
  const out = {};
  for (const [k, v] of Object.entries(fileEnv)) if (k.startsWith("UPCLASS_")) out[k] = v;
  return { ...out, ...sets };
}

/** ค่าสวิตช์ที่หน้าเกมจะฝัง: เหมือน define ใน vite.config.ts ("1" เท่านั้นที่เปิด อย่างอื่น = "0") */
export function clientSwitches(names, vars) {
  return Object.fromEntries(names.map((n) => [n, vars[n] === "1" ? "1" : "0"]));
}

/** สวิตช์ที่หน้าเกม build มาไม่ตรงกับที่ควรเป็น · built ไม่มี = ไม่รู้ (คืน null) */
export function switchDiff(built, expected) {
  if (!built || typeof built !== "object") return null;
  return Object.keys(expected)
    .filter((n) => built[n] !== expected[n])
    .map((n) => `${n} หน้าเกม ${built[n] ?? "ไม่มี"} ควรเป็น ${expected[n]}`);
}

/** แผนที่สองชุดเหมือนกันไหม (ไม่สนลำดับ) · ชุดใดไม่มี = ไม่รู้ (null) */
export function sameMaps(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return null;
  const x = [...new Set(a)].sort();
  const y = [...new Set(b)].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

/** บรรยายความต่างของแผนที่ (สำหรับข้อความ) */
export function mapDiff(label, have, want) {
  const missing = want.filter((m) => !have.includes(m));
  const extra = have.filter((m) => !want.includes(m));
  return `${label} ขาด ${missing.join(" ") || "-"} · เกิน ${extra.join(" ") || "-"}`;
}

/**
 * (G17.42) ประทับรุ่นลงทุกหน้า .html ที่ build แล้ว ให้หน้าเกมรู้รุ่นของตัวเอง (เทียบกับเซิร์ฟเวอร์ ไม่ตรง = ขึ้นแผงให้รีเฟรช)
 * ชื่อ <meta> เดียวกับ PAGE_BUILD_META ใน packages/shared/src/update-news.ts · ประทับซ้ำได้ (แทนของเดิม) · คืนชื่อไฟล์ที่ประทับ
 * อยู่ในหน้า ไม่อยู่ในไฟล์ .js: ชื่อไฟล์ .js (รหัสเนื้อหา) จึงไม่เปลี่ยนเมื่อเนื้อหาไม่เปลี่ยน
 */
export function stampPages(dist, commit) {
  if (!/^[0-9A-Za-z._-]{1,64}$/.test(commit)) return [];
  const meta = `<meta name="upclass-build" content="${commit}">`;
  const done = [];
  // (G15.79) หน้าอังกฤษอยู่ใน en/
  const pages = [dist, join(dist, "en")].flatMap((dir, i) => existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith(".html")).sort().map((n) => i ? `en/${n}` : n) : []);
  for (const name of pages) {
    const file = join(dist, name);
    const html = readFileSync(file, "utf8").replace(/<meta name="upclass-build"[^>]*>/g, "");
    const next = html.replace(/<head(\s[^>]*)?>/i, (head) => head + meta);
    if (next === html) continue;
    writeFileSync(file, next);
    done.push(name);
  }
  return done;
}
