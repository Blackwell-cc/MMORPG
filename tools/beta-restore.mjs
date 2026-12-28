// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) กู้คืนไฟล์เซฟของเซิร์ฟเวอร์เบต้าจากชุดสำรอง
//   npm run beta:restore -- latest              ดูว่าจะกู้ชุดล่าสุด (ยังไม่ทำจริง)
//   npm run beta:restore -- latest --yes        กู้จริง
//   npm run beta:restore -- <ไฟล์สำรอง> --yes   กู้ชุดที่เลือก
//   ตัวเลือก: --file <เซฟ> --dir <โฟลเดอร์สำรอง> --port <พอร์ตเซิร์ฟเวอร์> (ไม่ใส่ = ค่าเดียวกับ npm run beta)
// ต้องปิดเซิร์ฟเวอร์ก่อน (สคริปต์ถาม /health ที่พอร์ตของเซิร์ฟเวอร์ ถ้ายังตอบ = ไม่ทำ)
// ไฟล์เซฟปัจจุบันไม่ถูกลบ: คัดลอกไปเก็บชื่อ <เซฟ>.before-restore-<เวลา> ข้างกัน แล้วเปลี่ยนชื่อชุดที่กู้ทับในขั้นเดียว · ถูกปิดกลางทาง เซฟเดิมอยู่ที่เดิม (G17.12 แชมป์ 17 ธ.ค.)
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadBetaEnv } from "./beta-env.mjs";
import { pendingRestart } from "./beta-keep.mjs";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url));
const usage = "ใช้: npm run beta:restore -- latest|<ไฟล์สำรอง> [--yes] [--file <เซฟ>] [--dir <โฟลเดอร์สำรอง>] [--port <พอร์ต>]";
let values;
let positionals;
try {
  ({ values, positionals } = parseArgs({
    options: { file: { type: "string" }, dir: { type: "string" }, port: { type: "string" }, yes: { type: "boolean" } },
    allowPositionals: true,
  }));
} catch (err) {
  console.error(`${err instanceof Error ? err.message : err}\n${usage}`);
  process.exit(2);
}
if (positionals.length !== 1) {
  console.error(`บอกชุดที่จะกู้ 1 ชุด\n${usage}`);
  process.exit(2);
}
const which = positionals[0];
// .env ที่รากคลัง หรือไฟล์ที่ UPCLASS_ENV_FILE ชี้ (G18.27)
loadBetaEnv(root);
process.env.UPCLASS_ENV = "production";
process.env.UPCLASS_OPEN_BETA ??= "1";

const { register } = await import("tsx/esm/api");
register();
const { readBetaConfig } = await import(pathToFileURL(join(root, "packages/server/src/beta/config.ts")).href);
const { inspectSave, listBackups, restoreSave } = await import(pathToFileURL(join(root, "packages/server/src/beta/backup.ts")).href);
const { lockHolder } = await import(pathToFileURL(join(root, "packages/server/src/persistence/save-lock.ts")).href);

const cfg = readBetaConfig(process.env);
const saveFile = resolve(values.file ?? cfg.saveFile);
const dir = resolve(values.dir ?? (process.env.UPCLASS_BACKUP_DIR?.trim() ? cfg.backup.dir : join(dirname(saveFile), "backups")));
const backup = which === "latest" ? listBackups(saveFile, dir)[0] : resolve(which);
if (!backup || !existsSync(backup)) {
  console.error(`ไม่พบไฟล์สำรอง${which === "latest" ? `ใน ${dir}` : ` ${which}`}`);
  process.exit(1);
}

// เซิร์ฟเวอร์ยังเปิดอยู่ไหม (เปิดอยู่จะเขียนทับข้อมูลที่กู้)
const port = Number(values.port ?? cfg.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`พอร์ตไม่ถูกต้อง: ${values.port}`);
  process.exit(2);
}
// (G17.13) ไฟล์ล็อก <เซฟ>.lock ที่เซิร์ฟเวอร์เขียนตอนเปิด: เห็นพอร์ตหรือ host อื่นก็จับได้ ไม่พึ่ง /health อย่างเดียว
// (G17.46) ล็อกค้างจากเครื่องที่ดับไป (เลข pid ตกเป็นของโปรแกรมอื่นแล้ว) ไม่กันการกู้ · กติกาเดียวกับตอนเปิดเซิร์ฟเวอร์
const lockedBy = lockHolder(saveFile);
if (lockedBy !== undefined) {
  console.error(`ไฟล์เซฟ ${saveFile} ถูกเซิร์ฟเวอร์ใช้อยู่ (pid ${lockedBy}): ปิดเซิร์ฟเวอร์ก่อนกู้`);
  process.exit(1);
}
// (G17.44) เซิร์ฟเวอร์เพิ่งล้มและตัวเฝ้ากำลังจะเปิดใหม่บนเซฟนี้
if (pendingRestart(saveFile) !== undefined) {
  console.error(`เซิร์ฟเวอร์กำลังจะเปิดใหม่เองบนเซฟ ${saveFile}: กด Ctrl+C ในหน้าต่างเซิร์ฟเวอร์ก่อนกู้`);
  process.exit(1);
}
const alive = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(1500) }).then(
  (r) => r.ok,
  () => false,
);
if (alive) {
  console.error(`เซิร์ฟเวอร์ยังเปิดอยู่ที่พอร์ต ${port}: ปิดก่อน (Ctrl+C ในหน้าต่างของ npm run beta) แล้วสั่งใหม่`);
  process.exit(1);
}

const safeInspect = (f) => {
  try {
    return inspectSave(f);
  } catch (err) {
    return { ok: false, problem: err instanceof Error ? err.message : String(err), schemaVersion: 0, players: 0 };
  }
};
const from = safeInspect(backup);
const now = existsSync(saveFile) ? safeInspect(saveFile) : undefined;
console.log(`ชุดสำรอง: ${backup}\n  ตรวจไฟล์ ${from.ok ? "ผ่าน" : `ไม่ผ่าน (${from.problem})`} · รุ่นข้อมูล ${from.schemaVersion} · ผู้เล่น ${from.players}`);
console.log(`เซฟปัจจุบัน: ${saveFile}${now ? `\n  รุ่นข้อมูล ${now.schemaVersion} · ผู้เล่น ${now.players}` : " (ยังไม่มี)"}`);
if (!from.ok) process.exit(1);
if (!values.yes) {
  console.log("ยังไม่ได้กู้: ตรวจข้างบนแล้วสั่งซ้ำพร้อม --yes");
  process.exit(0);
}
try {
  const r = restoreSave(backup, saveFile);
  console.log(`กู้คืนแล้ว · ผู้เล่น ${r.players} · ไฟล์เดิมเก็บไว้ที่ ${r.keptAs ?? "(ไม่มีไฟล์เดิม)"}`);
  console.log("เปิดเซิร์ฟเวอร์ใหม่ได้เลย: npm run beta -- --no-build");
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
