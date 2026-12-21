// Weighted startup stages, not a timer or an estimate of bytes left.
export function arrivalPercent(assets: number, connected: boolean, view?: number): number {
  if (assets < 1) return Math.floor(45 * Math.max(0, assets));
  if (!connected) return 45;
  if (view === undefined) return 52;
  return Math.min(99, 55 + Math.floor(44 * Math.max(0, view)));
}

/**
 * (G18.57 แชมป์ ทีม G) จอโหลดเปิดเกมเมื่อไร นับจากตรวจชื่อเสร็จ (เริ่มโหลดแผนที่) · วัดจากไฟล์ build จริง
 * - full: ภาพในจอครบ (เครื่องว่าง 2.5 วินาที · CPU ช้า 4 เท่า เน็ต 9 Mbps 3.8 วินาที · CPU ช้า 6 เท่า เน็ต 1.6 Mbps 6.4 วินาที)
 * - stalled: เกือบครบแต่ไม่คืบหน้าเลย = ไฟล์ภาพเสียหรือหาย (เดิมค้าง 97% ตลอดไป ลองใหม่ก็ค้างซ้ำ) ช่องที่ขาดใช้ภาพรองของพื้นไปก่อน
 * - capped: รอนานเกินกำหนด เปิดเกมไปก่อน ภาพโหลดต่อในเกม
 */
export const ARRIVAL_STALL_MS = 5000;
export const ARRIVAL_STALL_COVERAGE = 0.85;
export const ARRIVAL_CAP_MS = 20000;
export type ArrivalOpen = "full" | "stalled" | "capped";

/** coverage = ส่วนของภาพในจอที่โหลดแล้ว 0–1 · sinceProgressMs = นานเท่าไรแล้วที่ค่านี้ไม่ขึ้น */
export function arrivalOpen(coverage: number, sinceStartMs: number, sinceProgressMs: number): ArrivalOpen | undefined {
  if (coverage >= 1) return "full";
  if (coverage >= ARRIVAL_STALL_COVERAGE && sinceProgressMs >= ARRIVAL_STALL_MS) return "stalled";
  if (sinceStartMs >= ARRIVAL_CAP_MS) return "capped";
  return undefined;
}
