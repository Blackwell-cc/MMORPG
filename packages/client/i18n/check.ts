// (G15.79 · แชมป์ 2 ม.ค. 2027) ข้อความไทยที่ยังไม่มีคำแปลอังกฤษ: node --import tsx packages/client/i18n/check.ts
// เทสต์ client/test/i18n.test.ts ใช้ตัวเดียวกัน · เพิ่มข้อความไทยในเกม = เพิ่มคำแปลใน i18n/en/*.json ในรอบเดียวกัน
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseSync } from "rolldown/utils";
import { scan, THAI } from "./messages.ts";
import { englishPage, englishStyle } from "./plugin.ts";
import { serverTexts } from "./server-words.ts";
import { readWords, type Words } from "./words.ts";

const PACKAGES = fileURLToPath(new URL("../../", import.meta.url)).replace(/\\/g, "/");
/** ไฟล์ที่ไม่อยู่ในหน้าเกมออนไลน์: ห้องจำลองและหน้าลองชุดของนักพัฒนา */
export const NOT_ON_PAGE: readonly RegExp[] = [
  /^client\/src\/fake\//, /^client\/src\/art\/hud\/harness\.ts$/, /^client\/playtest\/(assassin-(maple|pairs)|queen-fit|furnace-fit|novice-picker)/, /\.test\.ts$/,
];
/** ข้อความที่ผู้เล่นไม่เห็น: คำอธิบายคีย์ ข้อความตรวจข้อมูลตอนพัฒนา และแพตเทิร์นที่ต้องอ่านตัวไทย */
export const NOT_SHOWN: readonly { file: RegExp; text?: RegExp }[] = [
  { file: /^client\/src\/logic\/player-storage\.ts$/ },
  { file: /^shared\/src\/(data\/(farm-crowd|farm-packs|field-packs|meadow-crowd)|rules\/stat-formulas)\.ts$/ },
  { file: /^shared\/src\/update-news\.ts$/, text: /^(รายการที่|id |วันที่ต้อง|ต้อง|ข้อความต้อง|ห้ามมี|\/)/ },
  { file: /^shared\/src\/rules\/player-name\.ts$/, text: /^\// },
];

const walk = (dir: string): string[] => (readdirSync(join(PACKAGES, dir), { recursive: true }) as string[]).map((f) => `${dir}/${f.replace(/\\/g, "/")}`);

export function pageFiles(): string[] {
  return [...walk("client/src"), ...walk("client/playtest"), ...walk("shared/src"), "client/index.html", "client/account.html", "client/characters.html"]
    .filter((f) => /\.(ts|mjs|js|css|html)$/.test(f) && !/\.d\.ts$/.test(f) && !NOT_ON_PAGE.some((r) => r.test(f)));
}

/** ข้อความที่ขาดคำแปล → ไฟล์ */
export function untranslated(words: Words = readWords(), files = pageFiles()): Map<string, string[]> {
  const lack = new Map<string, string[]>();
  const add = (file: string) => (key: string) => {
    if (NOT_SHOWN.some((n) => n.file.test(file) && (!n.text || n.text.test(key)))) return;
    const at = lack.get(key); if (at) at.push(file); else lack.set(key, [file]);
  };
  for (const file of files) {
    const code = readFileSync(PACKAGES + file, "utf8");
    if (!THAI.test(code)) continue;
    const of = (key: string) => words.of(key, file), miss = add(file);
    if (file.endsWith(".css")) { englishStyle(code, of, miss); continue; }
    if (file.endsWith(".html")) { englishPage(code, of, miss); continue; }
    const parsed = parseSync(file, code, { lang: file.endsWith(".ts") ? "ts" : "js", sourceType: "module" });
    if (parsed.errors.length) continue;
    const found = scan(code, parsed.program);
    for (const s of found.sites) for (const g of s.segs) if (of(g.key) === undefined) miss(g.key);
    for (const r of found.risky) if (r.what === "name") miss(`ชื่อตัวแปรเป็นไทย แปลไม่ได้: ${r.text} (บรรทัด ${r.line})`);
  }
  for (const key of serverTexts()) if (words.of(key) === undefined) add("server")(key);
  return lack;
}

/** คำแปลที่ใช้ไม่ได้: ยังมีตัวไทย ช่องค่าไม่ครบ หรือคำเดียวกันแปลสองแบบ */
export function badLines(words: Words = readWords()): string[] {
  const bad = [...words.clashes];
  for (const [key, en] of words.all) {
    if (THAI.test(en) && en !== key) bad.push(`ยังมีภาษาไทย: ${en}`);
    const want = new Set(key.match(/\{\d+\}/g) ?? []);
    for (const m of en.matchAll(/\{(\d+)(?:#[^{}|]*\|[^{}|]*)?\}/g)) if (!want.has(`{${m[1]}}`)) bad.push(`ไม่มีช่อง {${m[1]}} ในไทย: ${en}`);
    if (!en.trim() && key.trim()) bad.push(`คำแปลว่าง: ${key}`);
  }
  return bad;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lack = untranslated(), bad = badLines();
  for (const [key, files] of lack) console.log(`${files[0]}${files.length > 1 ? ` +${files.length - 1}` : ""} · ${key.replace(/\n/g, "\\n").slice(0, 160)}`);
  for (const line of bad) console.log(line);
  console.log(`ขาดคำแปล ${lack.size} ข้อความ · คำแปลที่ต้องแก้ ${bad.length}`);
  process.exitCode = lack.size || bad.length ? 1 : 0;
}
