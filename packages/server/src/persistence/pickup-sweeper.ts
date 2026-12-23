// (G18.76 แชมป์ ทีม H 23 ธ.ค. 2026) กวาดผลเก็บของที่ล้ม (pickup_requests ok = 0) ที่เก่ากว่า 10 นาทีออกจากเซฟ
// เหตุ: ผลล้มอยู่ในเซฟตลอดไป · วัด 23 ธ.ค.: แถวละ ~305 ไบต์ · คนโกงขอของรัวที่เพดาน 200/วินาที = ~210 MB ต่อชั่วโมง
// ลบได้ปลอดภัย: ผลล้มใช้แค่ตอบ requestId เดิมที่ส่งซ้ำ (เช่นหลังหลุดแล้วต่อใหม่ ภายในไม่กี่วินาที) · ผลหายแล้วส่งซ้ำ =
//   ตัดสินใหม่ เหมือนไฟดับ (pickup-fail-disk.test.ts) · ผลสำเร็จ (ok = 1, claimed_drop_id กันของเข้ากระเป๋าซ้ำ) ไม่ถูกแตะเลย
// ใช้ตัวเดินกวาดเดียวกับใบรับรางวัล (startBatchSweep): ชุดละ 200 แถวตาม rowid ไม่รอดิสก์ พัก 25 ms ระหว่างชุด
// กวาดตอนเริ่มและทุก 10 นาที · หยุด (stop) ก่อนปิดไฟล์เซฟ · ไม่เปลี่ยนรุ่นเซฟ ไม่เพิ่มตารางหรือดัชนี
import { startBatchSweep, type RewardPruneBatch, type RewardSweeper } from "./reward-sweeper.ts";

/** เก็บผลล้มไว้อย่างน้อยเท่านี้ (ให้คำขอที่ส่งซ้ำหลังต่อใหม่ได้ผลเดิม) */
export const FAILED_PICKUP_KEEP_MS = 10 * 60_000;
/** กวาดทุกเท่านี้ (นับจากเริ่ม) */
export const FAILED_PICKUP_SWEEP_EVERY_MS = 10 * 60_000;

/** ส่วนของตัวบันทึกที่ตัวกวาดใช้ (SQLite) */
export interface FailedPickupPruner {
  /**
   * ชุดเดียว: อ่านไม่เกิน limit แถวต่อจาก rowid after แล้วลบเฉพาะผลล้ม (ok = 0) ที่ created_at < before
   * ผลสำเร็จไม่ถูกลบไม่ว่าเก่าแค่ไหน · ไม่รอดิสก์ · ปิดเซฟแล้ว = ไม่ทำอะไร
   */
  pruneFailedPickups(after: number, limit: number, before: number): RewardPruneBatch;
}

export interface PickupSweeperOptions {
  /** แถวต่อชุด · ค่าเริ่ม 200 */
  batch?: number;
  /** พักระหว่างชุด (มิลลิวินาที) · ค่าเริ่ม 25 */
  pauseMs?: number;
  /** อายุขั้นต่ำของผลล้มที่ลบได้ · ค่าเริ่ม FAILED_PICKUP_KEEP_MS */
  keepMs?: number;
  /** ระยะระหว่างรอบ · ค่าเริ่ม FAILED_PICKUP_SWEEP_EVERY_MS */
  everyMs?: number;
  now?: () => number;
  log?: (message: string) => void;
}

/** เริ่มกวาดทันที (ผลล้มของรอบก่อนรีสตาร์ต) แล้วทุก everyMs จนกว่าจะ stop() */
export function startPickupSweeper(save: FailedPickupPruner, options: PickupSweeperOptions = {}): RewardSweeper {
  const keepMs = options.keepMs ?? FAILED_PICKUP_KEEP_MS;
  const everyMs = options.everyMs ?? FAILED_PICKUP_SWEEP_EVERY_MS;
  const now = options.now ?? Date.now;
  const sweep = startBatchSweep(
    {
      name: "pickup-sweeper",
      prune: (after, limit) => save.pruneFailedPickups(after, limit, now() - keepMs),
      done: (deleted) => `ลบผลเก็บของที่ล้มซึ่งเก่ากว่า ${Math.round(keepMs / 60_000)} นาที ${deleted} แถว`,
      failed: "กวาดผลเก็บของที่ล้มไม่สำเร็จ",
    },
    options,
  );
  const tick = () => {
    sweep.request();
    sweep.later(tick, everyMs);
  };
  tick();
  return {
    request: sweep.request,
    idle: sweep.idle,
    stop: sweep.stop,
    get deleted() {
      return sweep.deleted;
    },
  };
}
