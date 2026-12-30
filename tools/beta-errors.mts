// (G9.124 แชมป์ 31 ธ.ค. 2026) สรุปข้อผิดพลาดในหน้าเกมของผู้เล่นต่อรุ่น จากบันทึกของเซิร์ฟเวอร์ (เหตุการณ์ client-error)
//   npm run beta:errors                        2 วันล่าสุดของเซิร์ฟเวอร์เบต้า (อ่าน .env แบบเดียวกับ npm run beta)
//   npm run beta:errors -- --days 7            ย้อนหลังกี่วัน (บันทึกเก็บ 14 วัน)
//   npm run beta:errors -- --page 8249f02a1    เฉพาะรุ่นที่ขึ้นต้นแบบนี้
//   npm run beta:errors -- --dir <โฟลเดอร์>     บันทึกในโฟลเดอร์อื่น
// อ่านอย่างเดียว ทีละบรรทัด · ไม่แสดงชื่อผู้เล่น (ในเหตุการณ์นี้ไม่มีชื่อ และหยิบเฉพาะช่องที่รู้จัก)
import { createReadStream, existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { cleanErrorAt, cleanErrorId, cleanErrorText } from "../packages/shared/src/client-error.ts";
import { betaLogFileName } from "../packages/server/src/beta/log-file.ts";
import { readBetaConfig } from "../packages/server/src/beta/config.ts";
import { loadBetaEnv } from "./beta-env.mjs";

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.lastIndexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const days = Math.min(60, Math.max(1, Math.floor(Number(opt("days") ?? 2)) || 2));
const only = opt("page");
let dir = opt("dir");
if (!dir) {
  loadBetaEnv(fileURLToPath(new URL("..", import.meta.url)));
  try {
    dir = readBetaConfig({ ...process.env, UPCLASS_ENV: "production" }).logDir;
  } catch {
    // ค่าตั้งไม่ครบ (เช่นไม่มีรหัสเชิญในเครื่องนี้) ไม่เกี่ยวกับการอ่านบันทึก
    dir = process.env.UPCLASS_LOG_DIR?.trim() || (process.env.UPCLASS_SAVE_FILE?.trim() ? dirname(process.env.UPCLASS_SAVE_FILE.trim()) : undefined);
  }
}
if (!dir || !existsSync(dir)) {
  console.error("ไม่พบโฟลเดอร์บันทึก · ระบุด้วย --dir <โฟลเดอร์>");
  process.exit(1);
}
dir = resolve(dir);

const now = new Date();
const oldest = betaLogFileName(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)));
const files = readdirSync(dir).filter((f) => /^server-\d{4}-\d{2}-\d{2}\.log$/.test(f) && f >= oldest).sort();

type Count = Map<string, number>;
interface Row { n: number; kind: string; text: string; at: string; jobs: Count; maps: Count; devices: Count; last: string }
const pages = new Map<string, Map<string, Row>>();
let dropped = 0;
const add = (to: Count, key: string, n: number) => to.set(key, (to.get(key) ?? 0) + n);

for (const file of files) {
  for await (const line of createInterface({ input: createReadStream(join(dir, file), "utf8"), crlfDelay: Infinity })) {
    if (!line.includes('"ev":"client-error"')) continue;
    let e: Record<string, unknown>;
    try {
      e = JSON.parse(line) as Record<string, unknown>;
    } catch {
      continue; // บรรทัดขาดตอนเครื่องดับ
    }
    if (e.ev !== "client-error") continue;
    dropped += Number(e.dropped) || 0;
    // กรองซ้ำก่อนพิมพ์: ข้อความมาจากเครื่องผู้เล่น
    const text = cleanErrorText(e.text);
    const n = Math.max(0, Math.floor(Number(e.n) || 0));
    if (!text || !n) continue;
    const page = cleanErrorId(e.page) ?? "ไม่รู้รุ่น";
    if (only && !page.startsWith(only)) continue;
    const at = cleanErrorAt(e.at) ?? "";
    const kind = cleanErrorId(e.kind) ?? "?";
    const rows = pages.get(page) ?? pages.set(page, new Map()).get(page)!;
    const key = `${kind}|${text.replace(/\d+/g, "#")}|${at}`;
    const row = rows.get(key) ?? rows.set(key, { n: 0, kind, text, at, jobs: new Map(), maps: new Map(), devices: new Map(), last: "" }).get(key)!;
    row.n += n;
    add(row.jobs, cleanErrorId(e.job) ?? "?", n);
    add(row.maps, cleanErrorId(e.map) ?? "?", n);
    add(row.devices, e.device === "mobile" ? "มือถือ" : "คอม", n);
    if (typeof e.t === "string" && e.t > row.last) row.last = e.t;
  }
}

const KIND_TH: Record<string, string> = { error: "หน้าเว็บ", rejection: "งานเบื้องหลัง", frame: "ฉาก", step: "วาดภาพ", loading: "จอโหลดค้าง", boot: "เริ่มเกม" };
const list = (c: Count) => [...c].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ");
const when = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return Number.isNaN(d.getTime()) ? "?" : `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const total = (rows: Map<string, Row>) => [...rows.values()].reduce((s, r) => s + r.n, 0);
const newest = (rows: Map<string, Row>) => [...rows.values()].reduce((s, r) => (r.last > s ? r.last : s), "");

console.log(`ข้อผิดพลาดในหน้าเกม ${days} วันล่าสุด (${files.length} ไฟล์)${dropped ? ` · เกินโควตา ไม่ได้บันทึก ${dropped} ครั้ง` : ""}`);
if (pages.size === 0) console.log("ไม่มี");
for (const [page, rows] of [...pages].sort((a, b) => newest(b[1]).localeCompare(newest(a[1])))) {
  console.log(`\nรุ่น ${page} · ${total(rows)} ครั้ง ${rows.size} แบบ`);
  for (const r of [...rows.values()].sort((a, b) => b.n - a.n)) {
    console.log(`  ${r.n} ครั้ง [${KIND_TH[r.kind] ?? r.kind}] ${r.text}${r.at ? ` · ${r.at}` : ""}`);
    console.log(`      อาชีพ: ${list(r.jobs)} · แมพ: ${list(r.maps)} · เครื่อง: ${list(r.devices)} · ล่าสุด ${when(r.last)}`);
  }
}
