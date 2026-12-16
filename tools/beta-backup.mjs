// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) สำรองไฟล์เซฟของเซิร์ฟเวอร์เบต้า 1 ครั้ง (เปิดเซิร์ฟเวอร์ค้างไว้ได้)
//   npm run beta:backup                         ใช้ค่าตั้งเดียวกับ npm run beta (.env / UPCLASS_SAVE_FILE / UPCLASS_BACKUP_DIR / UPCLASS_BACKUP_KEEP)
//   npm run beta:backup -- --file <เซฟ> --dir <โฟลเดอร์> --keep 7
//   npm run beta:backup -- --list               ดูรายการชุดสำรอง
// ใช้กับตัวตั้งเวลาของเครื่องได้ (Task Scheduler / cron) ถ้าไม่ใช้ตัวตั้งเวลาในเซิร์ฟเวอร์ (UPCLASS_BACKUP_EVERY_HOURS)
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : undefined;
};
if (existsSync(join(root, ".env"))) process.loadEnvFile(join(root, ".env"));
process.env.UPCLASS_ENV = "production";
// สำรองไม่ต้องใช้รหัสเชิญ: ไม่ให้กติกาของการเปิดเซิร์ฟเวอร์มาขวาง
process.env.UPCLASS_OPEN_BETA ??= "1";

const { register } = await import("tsx/esm/api");
register();
const { readBetaConfig } = await import(pathToFileURL(join(root, "packages/server/src/beta/config.ts")).href);
const { backupSave, inspectSave, listBackups } = await import(pathToFileURL(join(root, "packages/server/src/beta/backup.ts")).href);

const cfg = readBetaConfig(process.env);
const file = resolve(opt("file") ?? cfg.saveFile);
const dir = resolve(opt("dir") ?? cfg.backup.dir);
const keep = Number(opt("keep") ?? cfg.backup.keep);

if (args.includes("--list")) {
  const list = listBackups(file, dir);
  if (list.length === 0) console.log(`ยังไม่มีชุดสำรองของ ${file} ใน ${dir}`);
  for (const f of list) {
    const info = inspectSave(f);
    console.log(`${f}  ${info.ok ? "ใช้ได้" : `เสีย (${info.problem})`}  รุ่น ${info.schemaVersion}  ผู้เล่น ${info.players}`);
  }
  process.exit(0);
}

try {
  const r = backupSave(file, dir, Number.isInteger(keep) && keep > 0 ? keep : 7);
  const info = inspectSave(r.file);
  console.log(`สำรองแล้ว: ${r.file} (${Math.round(r.bytes / 1024)} KB, ${r.ms} ms) · ผู้เล่น ${info.players} · รุ่นข้อมูล ${info.schemaVersion} · ตรวจไฟล์ ${info.ok ? "ผ่าน" : "ไม่ผ่าน"}`);
  if (r.removed.length > 0) console.log(`ลบชุดเก่า ${r.removed.length} ชุด (เก็บไว้ ${keep} ชุด)`);
  if (!info.ok) process.exit(1);
} catch (err) {
  console.error(`สำรองไม่สำเร็จ: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
}
