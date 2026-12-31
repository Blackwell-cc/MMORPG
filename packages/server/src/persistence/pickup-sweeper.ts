// (G18.76 แชมป์ ทีม H 23 ธ.ค. 2026) กวาดผลเก็บของเก่า (pickup_requests) ออกจากเซฟ
// เหตุ: แถวอยู่ในเซฟตลอดไป · วัด 23 ธ.ค.: ผลล้มแถวละ ~305 ไบต์ คนโกงขอของรัวที่เพดาน 200/วินาที = ~210 MB ต่อชั่วโมง
//   (G18.116) วัด 31 ธ.ค.: ผลสำเร็จ 61,927 แถว ราว 28 จาก 37 MB ของเซฟ เล่นจริงวันเดียวเพิ่ม 43,446 แถว
//
// ผลล้ม (ok = 0) เก่ากว่า 10 นาที: ลบได้ ใช้แค่ตอบ requestId เดิมที่ส่งซ้ำ (เช่นหลังหลุดแล้วต่อใหม่ ภายในไม่กี่วินาที)
//   ผลหายแล้วส่งซ้ำ = ตัดสินใหม่ เหมือนไฟดับ (pickup-fail-disk.test.ts)
//
// (G18.116) ผลสำเร็จ (ok = 1) เก่ากว่า 1 ชั่วโมง: ลบได้เฉพาะของที่รหัสสุ่มต่อชิ้น (loot/rules.ts isRandomDropId) แถวนี้กันสองอย่าง
//   1. claimed_drop_id: ของชิ้นเดิมเข้ากระเป๋าครั้งที่สอง · เกิดได้ต่อเมื่อของยังอยู่บนพื้น (บันทึกแล้วแต่ห้องได้ error จึงวางคืน)
//      ของอยู่บนพื้นไม่เกิน 90 วินาทีนับจากตก และอยู่ในหน่วยความจำเท่านั้น ปิดเซิร์ฟเวอร์ ถอยรุ่น หรือกู้ชุดสำรอง = ของบนพื้นหายหมด
//      เวลาหมดอายุของของและ created_at ใช้นาฬิกาเดียวกัน (Date.now) แถวเก่า 1 ชั่วโมงจึงไม่มีของชิ้นนั้นเหลือให้เก็บแน่นอน
//   2. requestId: คำขอเดิมที่ส่งซ้ำได้ผลเดิม · ต่อห้องเดิมได้ภายใน 30 วินาที · เก่ากว่านั้นได้ "ไม่มีของแล้ว" ไม่ได้ของเพิ่ม
//   รหัสถาวร (tutorial-jelly:<ผู้เล่น> playtest-start:...) สร้างรหัสเดิมขึ้นใหม่ได้หลังเปิดเซิร์ฟเวอร์ แถวจึงเป็นหลักฐานเดียวว่ารับไปแล้ว: ไม่ลบเลย
//   คนอ่านตารางนี้ที่อื่น: visited-maps-seed.ts เติมแมพที่เคยไปครั้งเดียวตอนเปิดไฟล์ (ก่อนตัวกวาดเริ่ม) แล้วใช้ตาราง player_maps ต่อ
//
// ใช้ตัวเดินกวาดเดียวกับใบรับรางวัล (startBatchSweep): ทีละชุดตาม rowid ไม่รอดิสก์ พักระหว่างชุด
// กวาดตอนเริ่มและทุก 10 นาที · หยุด (stop) ก่อนปิดไฟล์เซฟ · ไม่เปลี่ยนรุ่นเซฟ ไม่เพิ่มตารางหรือดัชนี รุ่นก่อนเปิดไฟล์เดียวกันได้
import { startBatchSweep, type RewardPruneBatch, type RewardSweeper } from "./reward-sweeper.ts";

/** เก็บผลล้มไว้อย่างน้อยเท่านี้ (ให้คำขอที่ส่งซ้ำหลังต่อใหม่ได้ผลเดิม) */
export const FAILED_PICKUP_KEEP_MS = 10 * 60_000;
/** (G18.116) เก็บผลสำเร็จไว้อย่างน้อยเท่านี้ · ต้องนานกว่าอายุของบนพื้น + เวลากวาดของ + เวลาต่อห้องเดิม (180 วินาที) หลายเท่า */
export const CLAIMED_PICKUP_KEEP_MS = 60 * 60_000;
/** กวาดทุกเท่านี้ (นับจากเริ่ม) */
export const PICKUP_SWEEP_EVERY_MS = 10 * 60_000;
/**
 * แถวต่อชุด และเวลาพักระหว่างชุด: ผลล้มลบได้ 2,000 แถวต่อวินาที = ทันคนขอของรัวที่เพดาน 10 คนพร้อมกัน
 * (G18.116) ผลสำเร็จลบไม่เกิน 50 แถวต่อชุด: หนึ่งแถวแตะดัชนีสุ่มสองตัว ชุดใหญ่และถี่ (200 แถว 25 ms) ทำให้ WAL โตเร็วกว่าที่ worker ย้ายทัน
 *   แล้วเธรดเกมต้อง checkpoint เอง (checkpoint-worker.ts maxPendingPages · วัดบนสำเนาเซฟได้ 5 ครั้ง) · 50 แถว 100 ms = 0 ครั้ง
 */
export const PICKUP_SWEEP_BATCH = 200;
export const PICKUP_SWEEP_CLAIMED_BATCH = 50;
export const PICKUP_SWEEP_PAUSE_MS = 100;

/** ส่วนของตัวบันทึกที่ตัวกวาดใช้ (SQLite) */
export interface PickupPruner {
  /**
   * ชุดเดียว: อ่านไม่เกิน limit แถวต่อจาก rowid after แล้วลบผลล้มที่ created_at < failedBefore
   * และผลสำเร็จของรหัสสุ่มที่ created_at < claimedBefore ไม่เกิน claimedLimit แถว (ครบแล้วจบชุด ชุดหน้าเริ่มต่อจากตรงนั้น)
   * ไม่รอดิสก์ · ปิดเซฟแล้ว = ไม่ทำอะไร
   */
  prunePickups(after: number, limit: number, failedBefore: number, claimedBefore: number, claimedLimit?: number): RewardPruneBatch;
}

export interface PickupSweeperOptions {
  /** แถวที่อ่านต่อชุด · ค่าเริ่ม PICKUP_SWEEP_BATCH */
  batch?: number;
  /** ผลสำเร็จที่ลบได้มากสุดต่อชุด · ค่าเริ่ม PICKUP_SWEEP_CLAIMED_BATCH */
  claimedBatch?: number;
  /** พักระหว่างชุด (มิลลิวินาที) · ค่าเริ่ม PICKUP_SWEEP_PAUSE_MS */
  pauseMs?: number;
  /** อายุขั้นต่ำของผลล้มที่ลบได้ · ค่าเริ่ม FAILED_PICKUP_KEEP_MS */
  keepMs?: number;
  /** อายุขั้นต่ำของผลสำเร็จที่ลบได้ · ค่าเริ่ม CLAIMED_PICKUP_KEEP_MS */
  claimedKeepMs?: number;
  /** ระยะระหว่างรอบ · ค่าเริ่ม PICKUP_SWEEP_EVERY_MS */
  everyMs?: number;
  now?: () => number;
  log?: (message: string) => void;
}

/** เริ่มกวาดทันที (แถวเก่าของรอบก่อนรีสตาร์ต) แล้วทุก everyMs จนกว่าจะ stop() */
export function startPickupSweeper(save: PickupPruner, options: PickupSweeperOptions = {}): RewardSweeper {
  const keepMs = options.keepMs ?? FAILED_PICKUP_KEEP_MS;
  const claimedKeepMs = options.claimedKeepMs ?? CLAIMED_PICKUP_KEEP_MS;
  const claimedBatch = options.claimedBatch ?? PICKUP_SWEEP_CLAIMED_BATCH;
  const everyMs = options.everyMs ?? PICKUP_SWEEP_EVERY_MS;
  const now = options.now ?? Date.now;
  const sweep = startBatchSweep(
    {
      name: "pickup-sweeper",
      prune: (after, limit) => save.prunePickups(after, limit, now() - keepMs, now() - claimedKeepMs, claimedBatch),
      done: (deleted) => `ลบผลเก็บของเก่า (ล้มเกิน ${Math.round(keepMs / 60_000)} นาที สำเร็จเกิน ${Math.round(claimedKeepMs / 60_000)} นาที) ${deleted} แถว`,
      failed: "กวาดผลเก็บของเก่าไม่สำเร็จ",
    },
    { batch: options.batch ?? PICKUP_SWEEP_BATCH, pauseMs: options.pauseMs ?? PICKUP_SWEEP_PAUSE_MS, ...(options.log && { log: options.log }) },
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
