// (G17.2 แชมป์ ทีม F 16 ธ.ค. 2026) สร้างรหัสเชิญแบบสุ่ม (ไม่เก็บใน Git)
//   npm run beta:invites -- 10                       พิมพ์รหัสใหม่ 10 รหัส
//   npm run beta:invites -- 10 --out invites.txt     ต่อท้ายไฟล์ (ใช้คู่ UPCLASS_INVITE_FILE) พร้อมวันที่
// รหัสรูปแบบ UPC-XXXX-XXXX ไม่มีตัวที่สับสนง่าย (0 O 1 I L) · ผู้เล่นพิมพ์ตัวเล็กหรือไม่ใส่ขีดก็ได้
import { randomInt } from "node:crypto";
import { appendFileSync } from "node:fs";

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const args = process.argv.slice(2);
const count = Math.min(500, Math.max(1, Number(args.find((a) => /^\d+$/.test(a)) ?? 5)));
const outAt = args.indexOf("--out");
const out = outAt >= 0 ? args[outAt + 1] : undefined;

const part = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const codes = Array.from({ length: count }, () => `UPC-${part()}-${part()}`);
for (const c of codes) console.log(c);
if (out) {
  appendFileSync(out, `# สร้าง ${new Date().toISOString().slice(0, 10)}\n${codes.join("\n")}\n`);
  console.log(`ต่อท้าย ${codes.length} รหัสใน ${out} แล้ว (อย่า commit ไฟล์นี้)`);
}
