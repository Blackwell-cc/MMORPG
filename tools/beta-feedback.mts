// (G17.32 แชมป์ ทีม G 22 ธ.ค. 2026) อ่านความเห็นที่ผู้เล่นส่งจากปุ่มในเกม (ใหม่สุดก่อน)
//   npm run beta:feedback                      20 รายการล่าสุดของเซิร์ฟเวอร์เบต้า (อ่าน .env แบบเดียวกับ npm run beta)
//   npm run beta:feedback -- --limit 50        จำนวนรายการ
//   npm run beta:feedback -- --kind bug        เฉพาะชนิด: bug (เจอปัญหา) · idea (อยากให้ปรับ) · like (ชอบ)
//   npm run beta:feedback -- --dev             ไฟล์ของ npm run dev (ข้างเซฟ upclass.sqlite)
//   npm run beta:feedback -- --file <ไฟล์>      ไฟล์ที่ระบุ (เช่นของเซิร์ฟเวอร์ทดสอบ)
//   npm run beta:feedback -- --json            บรรทัด JSON ตามไฟล์ (ใหม่สุดก่อน)
// ข้อความเป็นของผู้เล่น: ลบตัวควบคุมของหน้าต่างคำสั่งก่อนพิมพ์ (กันข้อความแอบสั่งสีหรือลบบรรทัด)
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { feedbackFilePath, type FeedbackEntry } from "../packages/server/src/feedback/feedback-service.ts";
import { loadBetaEnv } from "./beta-env.mjs";

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.lastIndexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const has = (name: string) => args.includes(`--${name}`);

const KIND_TH: Record<string, string> = { bug: "เจอปัญหา", idea: "อยากให้ปรับ", like: "ชอบ" };
const limit = Math.min(1000, Math.max(1, Number(opt("limit") ?? 20) || 20));
const kind = opt("kind");
if (kind && !(kind in KIND_TH)) {
  console.error(`ชนิดต้องเป็น ${Object.keys(KIND_TH).join(" / ")}`);
  process.exit(2);
}

let file = opt("file");
if (!file) {
  if (has("dev")) {
    delete process.env.UPCLASS_ENV;
  } else {
    loadBetaEnv(fileURLToPath(new URL("..", import.meta.url)));
    process.env.UPCLASS_ENV = "production";
  }
  file = feedbackFilePath(process.env);
}

if (!existsSync(file)) {
  console.log(`ยังไม่มีความเห็น (ยังไม่มีไฟล์ ${file})`);
  process.exit(0);
}

const entries: FeedbackEntry[] = [];
let broken = 0;
for (const line of readFileSync(file, "utf8").split("\n")) {
  if (!line.trim()) continue;
  try {
    const e = JSON.parse(line) as FeedbackEntry;
    if (e && typeof e.text === "string" && typeof e.kind === "string") entries.push(e);
    else broken++;
  } catch {
    broken++;
  }
}
const chosen = entries.filter((e) => !kind || e.kind === kind);
const shown = chosen.slice(-limit).reverse();

if (has("json")) {
  for (const e of shown) console.log(JSON.stringify(e));
  process.exit(0);
}

// ตัวควบคุม C0/C1 (รวม ESC) ออก เหลือขึ้นบรรทัดใหม่
const clean = (s: unknown) => String(s ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "");
const when = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return clean(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const filter = kind ? ` ชนิด ${KIND_TH[kind]}` : "";
console.log(`ความเห็นล่าสุด ${shown.length} จาก ${chosen.length} รายการ${filter} · ${file}${broken ? ` · อ่านไม่ได้ ${broken} บรรทัด` : ""}`);
shown.forEach((e, i) => {
  const where = `${clean(e.map)} (${Math.round(Number(e.x))}, ${Math.round(Number(e.y))})`;
  console.log("");
  console.log(`${i + 1}. ${when(e.t)}  [${KIND_TH[e.kind] ?? clean(e.kind)}]  ${clean(e.name)} · ${clean(e.class)} Lv ${Number(e.level)} · ${where} · รุ่น ${clean(e.version)}`);
  for (const line of clean(e.text).split("\n")) console.log(`   ${line}`);
});
