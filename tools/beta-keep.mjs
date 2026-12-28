// (G17.44 แชมป์ 28 ธ.ค. 2026) เฝ้าเซิร์ฟเวอร์โหมดจริง: ล้มเองแล้วเปิดใหม่ให้ · ใช้โดย beta-start (ตัวเฝ้า) beta-update และ beta-restore (สั่งเลิกเฝ้า)
// - เปิดใหม่เฉพาะรหัสจบที่แปลว่าล้มเอง (CRASH_CODES) · ถูกสั่งหยุดไม่เปิดใหม่: Ctrl+C ปิดหน้าต่าง beta-update หรือ Task Manager (รหัส 1)
//   ค่าตั้งผิด เซฟมีคนใช้อยู่ (รหัส 1) ก็ไม่เปิดใหม่
// - พักนานขึ้นทุกครั้ง และเปิดไม่เกิน 5 ครั้งใน 10 นาที
// - ระหว่างพักจนตัวใหม่พร้อม มีไฟล์ <เซฟ>.restart (pid ของตัวเฝ้า) · beta-update ลบไฟล์นี้และปิดตัวเฝ้าก่อนเปิดรุ่นอื่นหรือกู้เซฟ
// - ไฟล์ล็อกของเซฟ (save-lock.ts) ยังกันเซิร์ฟเวอร์ตัวที่สองเหมือนเดิม
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { processInfo } from "./beta-win.mjs";

/** 75 = ผิดพลาดที่ไม่มีใครรับ บันทึกเซฟแล้วจบ (packages/server/src/beta/crash-guard.ts) · 134 = หน่วยความจำหมด · ที่เหลือ = Windows ปิดเพราะโปรแกรมพัง */
const CRASH_CODES = new Set([75, 134, 0x80000003, 0xc0000005, 0xc000001d, 0xc00000fd, 0xc0000374, 0xc0000409]);
const CRASH_SIGNALS = new Set(["SIGABRT", "SIGSEGV", "SIGBUS", "SIGILL", "SIGTRAP"]);
export const MAX_STARTS = 5;
export const START_WINDOW_MS = 10 * 60_000;
/** พักก่อนเปิดใหม่ ตามจำนวนครั้งที่เปิดไปแล้วใน 10 นาทีนี้ */
export const PAUSES_MS = [2_000, 2_000, 5_000, 15_000, 30_000];

export const shouldRestart = (code, signal) => (signal ? CRASH_SIGNALS.has(signal) : CRASH_CODES.has(code));

/** พักกี่มิลลิวินาทีก่อนเปิดใหม่ · undefined = เปิดครบแล้ว เลิก */
export function pauseBefore(starts, now, pauses = PAUSES_MS) {
  const recent = starts.filter((t) => now - t < START_WINDOW_MS).length;
  return recent >= MAX_STARTS ? undefined : pauses[Math.min(recent, pauses.length - 1)];
}

export const restartMarker = (saveFile) => `${saveFile}.restart`;

function markerPid(saveFile) {
  try {
    const pid = Number.parseInt(readFileSync(restartMarker(saveFile), "utf8").trim(), 10);
    return Number.isInteger(pid) && pid > 0 ? pid : undefined;
  } catch {
    return undefined;
  }
}

function commandOf(pid) {
  if (process.platform === "win32") return processInfo(pid)?.cmd ?? "";
  return spawnSync("ps", ["-o", "args=", "-p", String(pid)], { encoding: "utf8" }).stdout ?? "";
}

/** pid ของตัวเฝ้าที่กำลังจะเปิดเซิร์ฟเวอร์ใหม่บนเซฟนี้ · ไม่มี หรือไฟล์ค้างจากตัวที่ตายแล้ว = undefined */
export function pendingRestart(saveFile) {
  const pid = markerPid(saveFile);
  return pid !== undefined && /beta-start\.mjs/.test(commandOf(pid)) ? pid : undefined;
}

/** สั่งตัวเฝ้าที่กำลังจะเปิดใหม่ให้เลิก (พร้อมเซิร์ฟเวอร์ที่เพิ่งเริ่มเปิด) · คืน pid ที่ปิด หรือ undefined = ไม่มีอะไรค้าง */
export function standDown(saveFile) {
  const pid = pendingRestart(saveFile);
  try {
    unlinkSync(restartMarker(saveFile)); // ไม่มีไฟล์นี้แล้ว ตัวเฝ้าที่พักอยู่จะไม่เปิดใหม่ แม้ปิดมันไม่สำเร็จ
  } catch {
    // ไม่มีไฟล์
  }
  if (pid === undefined) return undefined;
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
  else process.kill(pid, "SIGTERM");
  return pid;
}

/** มีโปรแกรมฟังพอร์ตนี้อยู่ไหม */
function portBusy(port, host) {
  return new Promise((resolve) => {
    const s = connect({ port, host: !host || host === "0.0.0.0" || host === "::" ? "127.0.0.1" : host });
    const done = (busy) => {
      s.destroy();
      resolve(busy);
    };
    s.once("connect", () => done(true));
    s.once("error", () => done(false));
    s.setTimeout(1500, () => done(false));
  });
}

/** เปิดเซิร์ฟเวอร์เป็นโปรเซสลูกและเฝ้าจนจบ · คืนรหัสจบ */
export async function keepServer({ script, args = [], saveFile, port, host, pauses = PAUSES_MS, log = (line) => console.log(`[beta] ${line}`) }) {
  const marker = restartMarker(saveFile);
  const mine = () => markerPid(saveFile) === process.pid;
  const dropMarker = () => {
    try {
      if (mine()) unlinkSync(marker);
    } catch {
      // ถูกลบไปแล้ว
    }
  };
  process.on("exit", dropMarker);
  let stopping = false;
  let child;
  let wake = () => {};
  const stop = () => {
    stopping = true;
    wake();
    // ตัดสายกับโปรเซสลูก = ลูกบันทึกเซฟแล้วปิดเอง (Ctrl+C ลูกได้รับเองอยู่แล้ว สั่งซ้ำไม่มีผล)
    if (child?.connected) child.disconnect();
  };
  for (const s of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(s, stop);

  const starts = [];
  for (;;) {
    starts.push(Date.now());
    const end = await new Promise((resolve) => {
      child = spawn(process.execPath, [...process.execArgv, script, ...args], { stdio: ["inherit", "inherit", "inherit", "ipc"] });
      child.on("message", (m) => m?.ready && dropMarker());
      child.once("error", (error) => resolve({ code: 1, error }));
      child.once("exit", (code, signal) => resolve({ code, signal }));
    });
    if (end.error) log(`เปิดเซิร์ฟเวอร์ไม่ได้: ${end.error.message}`);
    if (stopping || !shouldRestart(end.code, end.signal)) return end.code ?? 1;
    const why = `เซิร์ฟเวอร์ล้มเอง (${end.signal ?? `รหัส ${end.code}`})`;
    const pause = pauseBefore(starts, Date.now(), pauses);
    if (pause === undefined) {
      log(`${why} เปิดไปแล้ว ${MAX_STARTS} ครั้งใน 10 นาที ไม่เปิดซ้ำอีก ดูสาเหตุในไฟล์บันทึก server-<วันที่>.log`);
      return end.code ?? 1;
    }
    try {
      writeFileSync(marker, `${process.pid}\n`);
    } catch (err) {
      log(`${why} เขียน ${marker} ไม่ได้ (${err.code ?? err.message}) จึงไม่เปิดซ้ำเอง`);
      return end.code ?? 1;
    }
    log(`${why} จะเปิดใหม่ใน ${pause / 1000} วินาที · ไม่ต้องการให้เปิด กด Ctrl+C`);
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, pause);
      wake = () => {
        clearTimeout(timer);
        resolve();
      };
    });
    if (stopping) return 0;
    if (!mine()) {
      log("มีคำสั่งให้เลิกเปิดใหม่ (กำลังอัปเดตหรือถอยกลับรุ่น) จบ");
      return 0;
    }
    if (await portBusy(port, host)) {
      log(`พอร์ต ${port} มีเซิร์ฟเวอร์อื่นเปิดแล้ว ไม่เปิดซ้ำ`);
      return 1;
    }
  }
}
