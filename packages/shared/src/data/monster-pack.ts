// (G6.93 เจ้าของสั่ง 25 ธ.ค. 2026) มอนช่วยกันสู้และเข้าตีก่อน ค่าต่อแมพอยู่ไฟล์นี้ที่เดียว (ค่าทดลอง ระยะเป็นพิกเซล)
// - ตีตัวหนึ่ง ตัวใกล้ๆ หันมาช่วย (ไม่เรียกต่อเป็นทอด) · เดินเข้าใกล้ มอนเข้าตีก่อน
// - ทุ่งใบอ่อนไม่มีกติกานี้ (แมพเริ่มต้น): มอนไม่ตีก่อน ไม่ช่วยกัน เหมือนเดิมทุกอย่าง
// - เซิร์ฟเวอร์ใช้ใน server/src/rooms/monster-pack.ts · ระยะเลิกไล่และเดินกลับบ้านใช้ค่าของมอนแต่ละชนิดตามเดิม

export interface MonsterPackRule {
  /** ผู้เล่นเดินเข้าใกล้มอนเท่านี้ มอนเข้าตีก่อน · 0 = ไม่ตีก่อน */
  aggroRadius: number;
  /** ตีตัวหนึ่ง ตัวที่ห่างจากตัวนั้นไม่เกินนี้มาช่วย */
  helpRadius: number;
  /** ตัวที่มาช่วยรุมผู้เล่นคนเดียวพร้อมกันไม่เกินนี้ · 0 = ไม่ช่วยกัน */
  maxHelpers: number;
}

export const PACK_DEFAULT: MonsterPackRule = { aggroRadius: 180, helpRadius: 260, maxHelpers: 3 };

/** แมพที่ต่างจากค่ากลาง · null = ไม่มีกติกานี้ */
export const PACK_BY_MAP: Readonly<Record<string, Partial<MonsterPackRule> | null>> = {
  "meadow-01": null,
};

/** เขตพัก: มอนที่เรายังไม่ได้ตีไม่เข้าตีและเลิกไล่ · จุดเกิดใช้ spawn.clearRadius ของแมพ */
export const PACK_HAVEN = {
  /** นอกวงประตูออกไปอีกเท่านี้ */
  gateMargin: 64,
  /** รอบจุดที่โผล่เมื่อผ่านประตูมา */
  arriveRadius: 150,
} as const;

export function packRuleFor(mapId: string): MonsterPackRule | null {
  const own = PACK_BY_MAP[mapId];
  return own === null ? null : { ...PACK_DEFAULT, ...own };
}
