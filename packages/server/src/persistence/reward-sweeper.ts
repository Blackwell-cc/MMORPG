// (G18.25 แชมป์ 22 ธ.ค. 2026) กวาดใบรับรางวัลมอนของห้องที่ปิดแล้วออกจาก applied_rewards ทีละชุดเล็ก
// ไม่ลบทีเดียวทั้งตาราง: แต่ละชุดอ่านและลบไม่เกิน batch แถว (งานสั้น ๆ ในลูปเกม) แล้วพัก pauseMs ให้ห้องเดินต่อ
// กวาดตอนเปิดเซิร์ฟเวอร์ (ใบรับของรอบก่อนรีสตาร์ต) และหลังห้องปิดครบเวลารอ (room-rewards.ts)
// ไม่เปลี่ยนรุ่นเซฟ ไม่เพิ่มตารางหรือดัชนี · แถวที่ไม่ใช่ใบรับมอน (ชุดเริ่มต้น ทดลองเล่น ฯลฯ) ไม่ถูกแตะ
import { onRoomClosed, ROOM_REWARD_GRACE_MS, roomRewardsInUse } from "./room-rewards.ts";

/** ผลของชุดหนึ่ง · next = rowid ที่อ่านถึง (ชุดต่อไปเริ่มหลังจากนี้) · null = ถึงท้ายตารางแล้ว */
export interface RewardPruneBatch {
  next: number | null;
  scanned: number;
  deleted: number;
}

/** ส่วนของตัวบันทึกที่ตัวกวาดใช้ (SQLite) */
export interface RewardPruner {
  pruneKillRewards(after: number, limit: number, inUse: (roomId: string) => boolean): RewardPruneBatch;
}

export interface RewardSweeperOptions {
  /** แถวต่อชุด · ค่าเริ่ม 200 */
  batch?: number;
  /** พักระหว่างชุด (มิลลิวินาที) · ค่าเริ่ม 25 */
  pauseMs?: number;
  /** รอหลังห้องปิดก่อนลบใบรับของห้อง · ค่าเริ่ม ROOM_REWARD_GRACE_MS */
  graceMs?: number;
  now?: () => number;
  log?: (message: string) => void;
}

export interface RewardSweeper {
  /** ขอกวาดหนึ่งรอบ (กำลังกวาดอยู่ = กวาดซ้ำอีกรอบเมื่อจบ) */
  request(): void;
  /** รอจนไม่มีรอบที่กำลังกวาดหรือรอกวาดซ้ำ (ไม่รอนัดหลังห้องปิด) */
  idle(): Promise<void>;
  /** หยุดก่อนปิดไฟล์เซฟ: ยกเลิกชุดถัดไปและนัดทั้งหมด (ชุดที่ทำอยู่เป็น synchronous จบไปแล้วเสมอ) */
  stop(): void;
  /** แถวที่ลบไปทั้งหมดตั้งแต่เริ่ม */
  readonly deleted: number;
}

export function startRewardSweeper(save: RewardPruner, options: RewardSweeperOptions = {}): RewardSweeper {
  const batch = options.batch ?? 200;
  const pauseMs = options.pauseMs ?? 25;
  const graceMs = options.graceMs ?? ROOM_REWARD_GRACE_MS;
  const now = options.now ?? Date.now;
  const log = options.log ?? ((message: string) => console.log(message));
  const inUse = (roomId: string) => roomRewardsInUse(roomId, now(), graceMs);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let running = false;
  let again = false;
  let stopped = false;
  let total = 0;
  let waiters: (() => void)[] = [];

  const later = (fn: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      fn();
    }, ms);
    timer.unref?.();
    timers.add(timer);
  };
  const finish = () => {
    running = false;
    const done = waiters;
    waiters = [];
    for (const resolve of done) resolve();
  };
  const step = (after: number, deleted: number) => {
    if (stopped) return finish();
    let result: RewardPruneBatch;
    try {
      result = save.pruneKillRewards(after, batch, inUse);
    } catch (err) {
      console.error("[reward-sweeper] กวาดใบรับรางวัลไม่สำเร็จ", err);
      again = false;
      return finish();
    }
    deleted += result.deleted;
    total += result.deleted;
    if (result.next !== null) return later(() => step(result.next!, deleted), pauseMs);
    if (deleted > 0) log(`[reward-sweeper] ลบใบรับรางวัลมอนของห้องที่ปิดแล้ว ${deleted} แถว`);
    if (again) {
      again = false;
      return later(() => step(0, 0), pauseMs);
    }
    finish();
  };
  const request = () => {
    if (stopped) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    later(() => step(0, 0), 0);
  };
  // ห้องปิด: ใบรับของห้องยังเก็บไว้จนครบเวลารอ แล้วกวาดหนึ่งรอบ
  const unlisten = onRoomClosed(() => later(request, graceMs + 1_000));

  return {
    request,
    idle: () => (running ? new Promise<void>((resolve) => waiters.push(resolve)) : Promise.resolve()),
    stop() {
      stopped = true;
      unlisten();
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      finish();
    },
    get deleted() {
      return total;
    },
  };
}
