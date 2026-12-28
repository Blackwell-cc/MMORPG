// (G17.13) ล็อกไฟล์เซฟตอนเซิร์ฟเวอร์เปิด: เขียน <เซฟ>.lock ใส่เลข pid ของโปรเซส
// - เปิดเซิร์ฟเวอร์ตัวที่สองบนไฟล์เซฟเดียวกัน (พอร์ตหรือ host อื่นก็ตาม) ถูกปฏิเสธ
// - `beta:restore` อ่านไฟล์นี้เพื่อรู้ว่ามีเซิร์ฟเวอร์ถือเซฟอยู่ ไม่ต้องพึ่ง /health พอร์ตเดียว
// - ล็อกค้างจากโปรเซสที่ตายไปแล้ว (pid ไม่มีอยู่) ถูกยึดต่อได้เอง
// - (G17.46 แชมป์ 28 ธ.ค. 2026) เครื่องดับแล้ว Windows ให้ pid เดิมกับโปรแกรมอื่น: โปรแกรมนั้นเปิดทีหลังเวลาของไฟล์ล็อก = ล็อกค้าง ยึดต่อได้
//   (เนื้อไฟล์ยังเป็น pid บรรทัดเดียวเหมือนเดิม) · อ่านเวลาเปิดไม่ได้ = ถือว่ายังมีคนใช้
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, statSync, unlinkSync, utimesSync, writeSync } from "node:fs";
import { dirname, resolve } from "node:path";

export const lockPathFor = (saveFile: string): string => `${saveFile}.lock`;

/** pid นี้ยังมีโปรเซสอยู่ไหม (signal 0 ไม่ส่งอะไรจริง) · EPERM = มีอยู่แต่เราไม่มีสิทธิ์ = ยังอยู่ */
export function pidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** เผื่อเวลาของไฟล์กับของโปรเซสคลาดกัน */
const START_SLACK_MS = 5_000;

/** เวลาที่โปรเซสนี้เปิด (ms) · อ่านไม่ได้ = undefined */
export function processStartedAt(pid: number): number | undefined {
  const [cmd, args] =
    process.platform === "win32"
      ? ["powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `$p = Get-CimInstance Win32_Process -Filter "ProcessId=${pid}"; if ($p.CreationDate) { ([DateTimeOffset]$p.CreationDate).ToUnixTimeMilliseconds() }`]]
      : ["ps", ["-o", "lstart=", "-p", String(pid)]];
  const r = spawnSync(cmd as string, args as string[], { encoding: "utf8", windowsHide: true, timeout: 10_000, env: { ...process.env, LC_ALL: "C" } });
  const text = (r.stdout ?? "").trim();
  if (r.status !== 0 || text === "") return undefined;
  const at = process.platform === "win32" ? Number(text) : Date.parse(text);
  return Number.isFinite(at) ? at : undefined;
}

interface LockFile {
  text: string;
  /** เวลาที่เขียนล็อก */
  at: number;
  /** pid ในไฟล์ถ้ายังมีโปรเซสเลขนี้ */
  pid: number | undefined;
}

function readLock(saveFile: string): LockFile | undefined {
  try {
    const path = lockPathFor(saveFile);
    const text = readFileSync(path, "utf8");
    const pid = Number.parseInt(text.trim(), 10);
    return { text, at: statSync(path).mtimeMs, pid: pidAlive(pid) ? pid : undefined };
  } catch {
    return undefined;
  }
}

/** โปรเซสเลขนี้เปิดหลังเขียนล็อก = คนละตัวกับที่เขียน (เลข pid ถูกใช้ซ้ำ) */
function reused(lock: LockFile): boolean {
  if (lock.pid === undefined || lock.pid === process.pid) return false;
  const started = processStartedAt(lock.pid);
  return started !== undefined && started > lock.at + START_SLACK_MS;
}

/** pid ของเซิร์ฟเวอร์ที่ถือล็อกอยู่ · ไม่มีไฟล์ ไฟล์เสีย โปรเซสตายแล้ว หรือเลข pid เป็นของโปรแกรมอื่นแล้ว = undefined */
export function lockHolder(saveFile: string): number | undefined {
  const lock = readLock(saveFile);
  return lock && !reused(lock) ? lock.pid : undefined;
}

export class SaveLockedError extends Error {
  constructor(
    readonly saveFile: string,
    readonly pid: number,
  ) {
    super(`ไฟล์เซฟ ${saveFile} ถูกเซิร์ฟเวอร์อื่นใช้อยู่ (pid ${pid}) · ปิดตัวนั้นก่อน หรือใช้ไฟล์เซฟอื่น`);
  }
}

export interface SaveLock {
  release(): void;
}

/**
 * ขอล็อก · ล็อกของโปรเซสอื่นที่ยังมีชีวิตทำให้ throw SaveLockedError
 * `waitMs` ให้เวลาโปรเซสเก่าปิดตัวก่อน (tsx watch รีสตาร์ตเซิร์ฟเวอร์ใหม่ทันทีที่ตัวเก่ายังปิดไม่เสร็จ)
 */
export function acquireSaveLock(saveFile: string, opts: { waitMs?: number; pid?: number } = {}): SaveLock {
  const path = lockPathFor(saveFile);
  const pid = opts.pid ?? process.pid;
  const deadline = Date.now() + (opts.waitMs ?? 0);
  // (G18.66) เครื่องที่เพิ่งดึงโค้ดยังไม่มีโฟลเดอร์เซฟ: ตัวเปิดฐานข้อมูลสร้างให้ก็จริง แต่ล็อกมาก่อน
  mkdirSync(dirname(resolve(path)), { recursive: true });
  for (;;) {
    try {
      const fd = openSync(path, "wx");
      writeSync(fd, `${pid}\n`);
      closeSync(fd);
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      const lock = readLock(saveFile);
      if (!lock) {
        // เพิ่งถูกปล่อย
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
        continue;
      }
      if (lock.pid === pid) {
        // ล็อกของเราเอง (เรียกซ้ำ) หรือล็อกค้างที่บังเอิญเลขตรงกับเรา: เวลาต้องเป็นของรอบนี้ ไม่งั้นตัวอื่นเห็นเป็นล็อกค้าง
        utimesSync(path, new Date(), new Date());
        break;
      }
      // ถามเวลาเปิดของโปรเซสเฉพาะตอนรอจนครบแล้ว (ช้าราวครึ่งวินาที และปกติตัวเก่าปิดเองก่อน)
      if (lock.pid === undefined || (Date.now() >= deadline && reused(lock))) {
        // ล็อกค้าง (หรือไฟล์เสีย): ลบแล้วลองใหม่ · อีกตัวเพิ่งยึดไปก่อน = ไม่ลบของเขา
        try {
          const last = readLock(saveFile);
          if (last && last.text === lock.text && last.at === lock.at) unlinkSync(path);
        } catch {
          /* อีกตัวชิงลบไปก่อน ลองใหม่ */
        }
        continue;
      }
      if (Date.now() >= deadline) throw new SaveLockedError(saveFile, lock.pid);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    }
  }
  let released = false;
  return {
    release() {
      if (released) return;
      released = true;
      // ลบเฉพาะถ้ายังเป็นล็อกของเรา (ไม่ลบทับล็อกของตัวใหม่)
      try {
        if (Number.parseInt(readFileSync(path, "utf8").trim(), 10) === pid) unlinkSync(path);
      } catch {
        /* ไม่มีไฟล์แล้ว */
      }
    },
  };
}
