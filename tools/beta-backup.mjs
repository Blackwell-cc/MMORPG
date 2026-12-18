// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) สำรองไฟล์เซฟของเซิร์ฟเวอร์เบต้า 1 ครั้ง (เปิดเซิร์ฟเวอร์ค้างไว้ได้)
//   npm run beta:backup                         ใช้ค่าตั้งเดียวกับ npm run beta (.env / UPCLASS_SAVE_FILE / UPCLASS_BACKUP_DIR / UPCLASS_BACKUP_KEEP)
//   npm run beta:backup -- --file <เซฟ> --dir <โฟลเดอร์> --keep 7
//   npm run beta:backup -- --list               ดูรายการชุดสำรอง
// --keep = เก็บกี่วัน: ชุดล่าสุดของแต่ละวัน นับเฉพาะวันที่มีชุดสำรอง (+ 3 ชุดล่าสุดเสมอ) · ไม่ใส่ --dir = UPCLASS_BACKUP_DIR หรือ backups ข้างไฟล์เซฟ
// ชุดใหม่ตรวจไม่ผ่าน = ไม่ลบชุดเก่า จบด้วยรหัส 1 (G17.11 แชมป์ 17 ธ.ค.)
// ใช้กับตัวตั้งเวลาของเครื่องได้ (Task Scheduler / cron) ถ้าไม่ใช้ตัวตั้งเวลาในเซิร์ฟเวอร์ (UPCLASS_BACKUP_EVERY_HOURS)
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadBetaEnv } from "./beta-env.mjs";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url));
let values;
try {
  ({ values } = parseArgs({
    options: { file: { type: "string" }, dir: { type: "string" }, keep: { type: "string" }, list: { type: "boolean" } },
    allowPositionals: false,
  }));
} catch (err) {
  console.error(`${err instanceof Error ? err.message : err}\nใช้: npm run beta:backup -- [--file <เซฟ>] [--dir <โฟลเดอร์>] [--keep <วัน>] [--list]`);
  process.exit(2);
}
// .env ที่รากคลัง หรือไฟล์ที่ UPCLASS_ENV_FILE ชี้ (G18.27)
loadBetaEnv(root);
process.env.UPCLASS_ENV = "production";
// สำรองไม่ต้องใช้รหัสเชิญ: ไม่ให้กติกาของการเปิดเซิร์ฟเวอร์มาขวาง
process.env.UPCLASS_OPEN_BETA ??= "1";

const { register } = await import("tsx/esm/api");
register();
const { readBetaConfig } = await import(pathToFileURL(join(root, "packages/server/src/beta/config.ts")).href);
const { backupSave, inspectSave, listBackups } = await import(pathToFileURL(join(root, "packages/server/src/beta/backup.ts")).href);

const cfg = readBetaConfig(process.env);
const file = resolve(values.file ?? cfg.saveFile);
const dir = resolve(values.dir ?? (process.env.UPCLASS_BACKUP_DIR?.trim() ? cfg.backup.dir : join(dirname(file), "backups")));
const keepArg = Number(values.keep ?? cfg.backup.keep);
const keep = Number.isInteger(keepArg) && keepArg > 0 ? keepArg : 7;

if (values.list) {
  const list = listBackups(file, dir);
  if (list.length === 0) console.log(`ยังไม่มีชุดสำรองของ ${file} ใน ${dir}`);
  for (const f of list) {
    let info;
    try {
      info = inspectSave(f);
    } catch (err) {
      info = { ok: false, problem: err instanceof Error ? err.message : String(err), schemaVersion: 0, players: 0 };
    }
    console.log(`${f}  ${info.ok ? "ใช้ได้" : `เสีย (${info.problem})`}  รุ่น ${info.schemaVersion}  ผู้เล่น ${info.players}`);
  }
  process.exit(0);
}

try {
  const r = backupSave(file, dir, keep);
  console.log(`สำรองแล้ว: ${r.file} (${Math.round(r.bytes / 1024)} KB, ${r.ms} ms) · ผู้เล่น ${r.players} · รุ่นข้อมูล ${r.schemaVersion} · ตรวจไฟล์ผ่าน`);
  if (r.removed.length > 0) console.log(`ลบชุดเก่า ${r.removed.length} ชุด (เก็บชุดล่าสุดของ ${keep} วันล่าสุดที่มีชุดสำรอง + 3 ชุดล่าสุด)`);
} catch (err) {
  console.error(`สำรองไม่สำเร็จ: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
}
