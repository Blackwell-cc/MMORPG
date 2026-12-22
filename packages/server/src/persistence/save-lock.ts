// (G17.13) ล็อกไฟล์เซฟตอนเซิร์ฟเวอร์เปิด: เขียน <เซฟ>.lock ใส่เลข pid ของโปรเซส
// - เปิดเซิร์ฟเวอร์ตัวที่สองบนไฟล์เซฟเดียวกัน (พอร์ตหรือ host อื่นก็ตาม) ถูกปฏิเสธ
// - `beta:restore` อ่านไฟล์นี้เพื่อรู้ว่ามีเซิร์ฟเวอร์ถือเซฟอยู่ ไม่ต้องพึ่ง /health พอร์ตเดียว
// - ล็อกค้างจากโปรเซสที่ตายไปแล้ว (pid ไม่มีอยู่) ถูกยึดต่อได้เอง
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeSync } from "node:fs";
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

/** pid ที่ถือล็อกอยู่และยังมีชีวิต · ไม่มีไฟล์ ไฟล์เสีย หรือโปรเซสตายแล้ว = undefined */
export function lockHolder(saveFile: string): number | undefined {
  let text: string;
  try {
    text = readFileSync(lockPathFor(saveFile), "utf8");
  } catch {
    return undefined;
  }
  const pid = Number.parseInt(text.trim(), 10);
  return pidAlive(pid) ? pid : undefined;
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
      const holder = lockHolder(saveFile);
      if (holder === pid) break; // ล็อกของเราเอง (เรียกซ้ำ)
      if (holder === undefined) {
        // ล็อกค้างจากโปรเซสที่ตายแล้ว (หรือไฟล์เสีย): ลบแล้วลองใหม่
        try {
          unlinkSync(path);
        } catch {
          /* อีกตัวชิงลบไปก่อน ลองใหม่ */
        }
        continue;
      }
      if (Date.now() >= deadline) throw new SaveLockedError(saveFile, holder);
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
