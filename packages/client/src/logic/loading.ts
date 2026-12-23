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
 *   (G9.80 ต่อ · หัวหน้าสั่ง 23 ธ.ค.) เกิน ARRIVAL_CAP_MS แล้วภาพในจอยังคืบหน้า (ไบต์ยังเข้า) = รอต่อ ไม่เกิน ARRIVAL_MAX_MS
 *   ไม่คืบหน้า ARRIVAL_STALL_MS (ที่ภาพในจอเท่าไรก็ได้) หรือครบ ARRIVAL_MAX_MS = เปิดแบบเดิม
 *   (G9.80 ต่อ 2 · หัวหน้าสั่ง 23 ธ.ค.) เน็ตยุ่งไม่ใช่เน็ตค้าง: "ไม่คืบหน้า" = ไม่มีไบต์ของไฟล์ใดเลยเข้ามา (ไฟล์ไหนก็ได้
 *   ไบต์ภาพแมพ/แผ่นมอน ไฟล์หน้าเว็บที่โหลดเสร็จ ภาพในจอขึ้น) ไม่ใช่ "ภาพในจอไม่ขึ้น" · วัด b5e22bd2: ไฟล์ในจอต่อคิวหลัง
 *   ภาพอื่น 5 วินาทีทั้งที่เน็ตยังเต็ม จอเปิดที่ 31% · ช่วงเงียบนี้มีไว้สำหรับไฟล์เสีย ไม่ใช่คิว
 *   เจ้าของสั่งให้โหลดครบก่อนเข้า: วัดที่ 1.6 Mbps เมืองตอนเปิดที่ 20 วินาทีมีแต่พื้น ไม่มีอาคาร (ภาพในจอ 16–17%) จนผ่านไปอีก 10 วินาที
 */
export const ARRIVAL_STALL_MS = 5000;
export const ARRIVAL_STALL_COVERAGE = 0.85;
export const ARRIVAL_CAP_MS = 20000;
/**
 * (G9.80 ต่อ 2 · หัวหน้าสั่ง 23 ธ.ค.) เพดานสองค่าแทนค่าเดียว (นับจากตรวจชื่อเสร็จ)
 * - แมพที่มีมอน ARRIVAL_MAX_MS 55 วินาที: ห้องเริ่มช่วงกันโดน 60 วินาที (ARRIVAL_GUARD_MS) ตอนเข้าห้อง ซึ่งเกิดก่อนจอนี้เริ่มนับ
 *   ได้ถึงราว 2 วินาที + เฟรมพร้อม ARRIVAL_READY_MS: จอเปิด (ส่ง arrived) ก่อนช่วงกันโดนหมดเสมอ · วัด b5e22bd2 เดิม 60 วินาที
 *   เข้าทุ่งตรง ๆ จอเปิด 1.2 วินาทีหลังช่วงกันโดนหมด
 * - เมือง (ไม่มีมอน) ARRIVAL_TOWN_MAX_MS 75 วินาที: ไม่มีอะไรทำร้ายผู้เล่นได้
 * เดิม: (G9.80 ต่อ) จอแรกรอภาพในจอที่ยังคืบหน้าได้นานสุดเท่านี้ (นับจากตรวจชื่อเสร็จ) = ช่วงกันโดนของห้อง ARRIVAL_GUARD_MS (นับจากเข้าห้อง เทสต์ตรวจให้เท่ากัน)
 * ไม่ import จาก @upclass/shared: ไฟล์นี้อยู่ในจอโหลดแรก
 * ห้องเริ่มนับก่อนจอนี้ไม่กี่ร้อย ms ถึงราว 2 วินาที: แมพที่มีมอน ช่วงกันโดนอาจหมดก่อนจอเปิดไม่เกินเท่านั้น
 * วัดที่ 1.6 Mbps (ประมาณจาก 23 ธ.ค.): เมืองที่จุดเกิดครบราว 57 วินาทีหลังตรวจชื่อ
 */
export const ARRIVAL_MAX_MS = 55_000;
/** (G9.80 ต่อ 2) เพดานของเมือง (ไม่มีมอน) */
export const ARRIVAL_TOWN_MAX_MS = 75_000;
/** ภาพครบแล้วต้องวาดเฟรมที่กล้องต่อเนื่องนานเท่านี้ก่อนเปิด (ui/loading.ts) */
export const ARRIVAL_READY_MS = 120;
export type ArrivalOpen = "full" | "stalled" | "capped";

/**
 * coverage = ส่วนของของในจอที่โหลดแล้ว 0–1 (ภาพแมพ + ตัวละครของเราเอง)
 * quietMs = (G9.80 ต่อ 2) นานเท่าไรแล้วที่ไม่มีไบต์ของไฟล์ใดเข้ามาเลย · maxMs = เพดานของแมพนี้ (55 หรือ 75 วินาที)
 */
export function arrivalOpen(coverage: number, sinceStartMs: number, quietMs: number, maxMs: number = ARRIVAL_MAX_MS): ArrivalOpen | undefined {
  if (coverage >= 1) return "full";
  if (coverage >= ARRIVAL_STALL_COVERAGE && quietMs >= ARRIVAL_STALL_MS) return "stalled";
  if (sinceStartMs >= maxMs) return "capped";
  if (sinceStartMs >= ARRIVAL_CAP_MS && quietMs >= ARRIVAL_STALL_MS) return "capped";
  return undefined;
}

/**
 * (G9.80 ต่อ 2) ภาพในจอแรก 0–1 = ชิ้นแผนที่ในกล้อง + ชิ้นของตัวเรา · ไม่มีภาพแผนที่แยกชิ้น = ตัวเราอย่างเดียว (ไม่มีตัว = ครบ)
 * แผนที่ยังไม่รู้ชิ้น (manifest ยังไม่มา total 0) = 0 เหมือนเดิม
 */
export function arrivalShare(map: { done: number; total: number } | undefined, self: { done: number; total: number }): number {
  if (!map) return self.total ? self.done / self.total : 1;
  return map.total ? (map.done + self.done) / (map.total + self.total) : 0;
}

/**
 * (G18.60 แชมป์ ทีม G) ปุ่มลองใหม่ของจอแรกขึ้นเมื่อไม่มีอะไรคืบหน้านานเท่านี้ (ไม่มีไบต์หรือไฟล์ใหม่ สถานะไม่เปลี่ยน ภาพในจอไม่เพิ่ม)
 * เดิมจับเวลาตายตัว 30 วินาที: CPU ช้า 6 เท่า เน็ต 1.6 Mbps ครั้งแรก ปุ่มขึ้นที่ 50 วินาทีทั้งที่ยังโหลดอยู่ กดแล้วเริ่มโหลดใหม่
 */
export const ARRIVAL_RETRY_STALL_MS = 15000;
/**
 * โหลดไฟล์ก่อนเข้าฉากเสร็จเร็วกว่านี้นับจากไบต์แรก ไม่ต้องขึ้นเปอร์เซ็นต์ ไม่ให้ข้อความกะพริบ
 * (วัดจริงเครื่องที่งานอื่นรันอยู่: โหลดจากแคชหรือเซิร์ฟเวอร์ในเครื่องใช้ 1.2–2 วินาที · 0.8 วินาทียังกะพริบ 0.2–0.4 วินาที)
 */
export const ARRIVAL_LOAD_TEXT_AFTER_MS = 2000;

/**
 * ถึงเวลาขึ้นปุ่มลองใหม่หรือยัง · mapStartedMs = เริ่มโหลดแผนที่แล้ว (ตรวจชื่อเสร็จ): ช่วงนี้ arrivalOpen เปิดเกมเองภายใน ARRIVAL_CAP_MS
 * จึงไม่ขึ้นปุ่มก่อนเลยเพดาน (ไม่ให้ปุ่มโผล่แล้วเกมเปิดเองอีก 5 วินาทีต่อมา)
 * (G9.80 ต่อ) เกินเพดานแล้ว arrivalOpen เปิดเองเมื่อภาพในจอไม่คืบหน้า 5 วินาที (ปุ่มต้องไม่มีอะไรคืบหน้า 15 วินาที) จึงขึ้นได้เฉพาะตอนที่
 * จอเปิดเองไม่ได้ (ยังไม่มีตัวเราในแมพ) · ไบต์ของไฟล์ภาพที่ยังเข้ามานับเป็นความคืบหน้า (startArrival.tick) ปุ่มไม่ขึ้นระหว่างนั้น
 */
export function arrivalRetryDue(nowMs: number, lastProgressMs: number, mapStartedMs?: number): boolean {
  if (nowMs - lastProgressMs < ARRIVAL_RETRY_STALL_MS) return false;
  return mapStartedMs === undefined || nowMs - mapStartedMs >= ARRIVAL_CAP_MS + 1000;
}

/** ส่วนที่โหลดแล้ว 0–1 = (ไฟล์ที่จบแล้ว + ส่วนที่มาแล้วของไฟล์ที่กำลังโหลด) / ไฟล์ทั้งหมด · ไม่รู้ขนาด (-1) นับ 0 */
export function loadFraction(done: number, inflight: readonly number[], total: number): number {
  if (total <= 0) return 1;
  const partial = inflight.reduce((sum, p) => sum + Math.min(1, Math.max(0, p)), 0);
  return Math.min(1, Math.max(0, (done + partial) / total));
}

/** หัวข้อจอแรกระหว่างโหลดไฟล์เกม (ข้อความเดิมของจอ ไม่เพิ่มชิ้นใหม่) */
export function loadingTitle(fraction: number): string {
  return `กำลังโหลดเกม ${Math.min(99, Math.floor(fraction * 100))}%`;
}
