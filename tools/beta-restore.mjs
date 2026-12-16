// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) กู้คืนไฟล์เซฟของเซิร์ฟเวอร์เบต้าจากชุดสำรอง
//   npm run beta:restore -- latest              ดูว่าจะกู้ชุดล่าสุด (ยังไม่ทำจริง)
//   npm run beta:restore -- latest --yes        กู้จริง
//   npm run beta:restore -- <ไฟล์สำรอง> --yes   กู้ชุดที่เลือก
// ต้องปิดเซิร์ฟเวอร์ก่อน (สคริปต์ถาม /health ที่พอร์ตของเซิร์ฟเวอร์ ถ้ายังตอบ = ไม่ทำ)
// ไฟล์เซฟปัจจุบันไม่ถูกลบ: ย้ายไปชื่อ <เซฟ>.before-restore-<เวลา> ข้างกัน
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
process.env.UPCLASS_OPEN_BETA ??= "1";

const { register } = await import("tsx/esm/api");
register();
const { readBetaConfig } = await import(pathToFileURL(join(root, "packages/server/src/beta/config.ts")).href);
const { inspectSave, listBackups, restoreSave } = await import(pathToFileURL(join(root, "packages/server/src/beta/backup.ts")).href);

const cfg = readBetaConfig(process.env);
const saveFile = resolve(opt("file") ?? cfg.saveFile);
const which = args.find((a) => !a.startsWith("--") && a !== opt("file"));
if (!which) {
  console.error("บอกชุดที่จะกู้: npm run beta:restore -- latest  หรือ  npm run beta:restore -- <ไฟล์สำรอง>");
  process.exit(2);
}
const backup = which === "latest" ? listBackups(saveFile, cfg.backup.dir)[0] : resolve(which);
if (!backup || !existsSync(backup)) {
  console.error(`ไม่พบไฟล์สำรอง${which === "latest" ? `ใน ${cfg.backup.dir}` : ` ${which}`}`);
  process.exit(1);
}

// เซิร์ฟเวอร์ยังเปิดอยู่ไหม (เปิดอยู่จะเขียนทับข้อมูลที่กู้)
const port = Number(opt("port") ?? cfg.port);
const alive = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(1500) }).then(
  (r) => r.ok,
  () => false,
);
if (alive) {
  console.error(`เซิร์ฟเวอร์ยังเปิดอยู่ที่พอร์ต ${port}: ปิดก่อน (Ctrl+C ในหน้าต่างของ npm run beta) แล้วสั่งใหม่`);
  process.exit(1);
}

const from = inspectSave(backup);
const now = existsSync(saveFile) ? inspectSave(saveFile) : undefined;
console.log(`ชุดสำรอง: ${backup}\n  ตรวจไฟล์ ${from.ok ? "ผ่าน" : `ไม่ผ่าน (${from.problem})`} · รุ่นข้อมูล ${from.schemaVersion} · ผู้เล่น ${from.players}`);
console.log(`เซฟปัจจุบัน: ${saveFile}${now ? `\n  รุ่นข้อมูล ${now.schemaVersion} · ผู้เล่น ${now.players}` : " (ยังไม่มี)"}`);
if (!from.ok) process.exit(1);
if (!args.includes("--yes")) {
  console.log("ยังไม่ได้กู้: ตรวจข้างบนแล้วสั่งซ้ำพร้อม --yes");
  process.exit(0);
}
const r = restoreSave(backup, saveFile);
console.log(`กู้คืนแล้ว · ผู้เล่น ${r.players} · ไฟล์เดิมเก็บไว้ที่ ${r.keptAs ?? "(ไม่มีไฟล์เดิม)"}`);
console.log("เปิดเซิร์ฟเวอร์ใหม่ได้เลย: npm run beta -- --no-build");
