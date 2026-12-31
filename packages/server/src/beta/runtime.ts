// (G17.7 G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) งานรอบตัวของโหมดจริง: อ่านค่าตั้ง บันทึกตอนเปิด ตั้งเวลาสำรองเซฟ
import { BetaConfigError, readBetaConfig, type BetaConfig } from "./config.ts";
import { saveLeftoverProblem, scheduleBackups } from "./backup.ts";
import { flushClientErrors } from "./client-errors.ts";
import { betaLog, setBetaLogFile } from "./log.ts";
import { BetaLogFile, removeOldBetaLogs } from "./log-file.ts";
import { watchSaveDrive } from "./save-watch.ts";
import { watchProcessErrors } from "./setup.ts";
import { updateNotice } from "./update-notice.ts";

/** อ่านค่าตั้ง · ผิดกติกา = พิมพ์เหตุภาษาไทยแล้วจบโปรเซส (ไม่เปิดเซิร์ฟเวอร์ครึ่ง ๆ กลาง ๆ) */
export function loadBetaConfigOrExit(env: NodeJS.ProcessEnv = process.env): BetaConfig {
  try {
    return readBetaConfig(env);
  } catch (err) {
    if (err instanceof BetaConfigError) {
      console.error(`[beta] เปิดเซิร์ฟเวอร์ไม่ได้: ${err.message}`);
      console.error("[beta] ดูตัวอย่างค่าตั้งใน .env.example และคู่มือ docs/beta-deploy.md");
      process.exit(1);
    }
    throw err;
  }
}

/**
 * (G17.12 แชมป์ 17 ธ.ค.) ไม่มีไฟล์เซฟแต่มีไฟล์ค้างจากการกู้คืน = ไม่เปิด (เปิดต่อจะสร้างเซฟว่าง ตัวละครทุกตัวหาย)
 * พิมพ์ทางแก้ภาษาไทยแล้วจบโปรเซส
 */
export function guardSaveOrExit(saveFile: string): void {
  const problem = saveLeftoverProblem(saveFile);
  if (problem === undefined) return;
  console.error(problem.split("\n").map((line) => `[beta] ${line}`).join("\n"));
  process.exit(1);
}

/** เริ่มงานรอบตัวของโหมดจริง คืนฟังก์ชันหยุด (เรียกตอนปิดเซิร์ฟเวอร์ รอไฟล์บันทึกเขียนครบนานสุด 2 วินาที) */
export function startBetaRuntime(cfg: BetaConfig, saveFile: string): () => Promise<void> {
  // (G17.22) บันทึกลงไฟล์ด้วย (stdout เหมือนเดิม): เปิดใหม่ด้วยเครื่องมือไหนก็ไม่หาย
  const oldLogs = removeOldBetaLogs(cfg.logDir);
  const logFile = new BetaLogFile(cfg.logDir);
  setBetaLogFile(logFile);
  watchProcessErrors();
  betaLog("start", {
    version: cfg.version,
    port: cfg.port,
    host: cfg.host ?? "all",
    publicOrigin: cfg.publicOrigin ?? "same-origin",
    invites: cfg.inviteCodes.size,
    maxPlayers: cfg.maxPlayers,
    backupEveryHours: cfg.backup.everyHours,
    node: process.version,
    ...(oldLogs > 0 ? { oldLogsRemoved: oldLogs } : {}),
  });
  const stopDrive = watchSaveDrive(saveFile);
  if (cfg.inviteCodes.size === 0) console.warn("[beta] คำเตือน: ไม่มีรหัสเชิญ (UPCLASS_OPEN_BETA=1) ทุกคนที่มีลิงก์เข้าเกมได้");
  const stopBackups = scheduleBackups(saveFile, cfg.backup, (r) => {
    if (r.ok) betaLog("backup", { file: r.result.file, bytes: r.result.bytes, ms: r.result.ms, removed: r.result.removed.length });
    else betaLog("backup-error", { error: r.error as Error });
  });
  updateNotice()?.start(); // (G17.42) อ่านไฟล์ประกาศก่อนปิดอัปเดตข้างไฟล์เซฟ
  return async () => {
    await stopBackups(); // (G18.99) ชุดที่กำลังคัดลอกในเธรดแยกทำให้จบก่อนปิดไฟล์เซฟ
    stopDrive();
    updateNotice()?.stop();
    flushClientErrors(); // (G9.124)
    betaLog("stop", {});
    await logFile.close();
    setBetaLogFile(null);
  };
}
