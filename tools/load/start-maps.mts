// (G18.70 แชมป์ ทีม H 23 ธ.ค. 2026) บอทในทุ่งกระจายหลายแมพ: load-server --field-map <แมพ>,<แมพ>,... วนบอทตามลำดับ
// ทั้งเซิร์ฟเวอร์ (บอทไปแมพไหน) และ bots.mts --maps (ลำดับของบอทในแมพของตัวเอง ให้ --spread กระจายทั่วแมพ) ใช้สูตรเดียวกันจากไฟล์นี้

/** เจ็ดแมพที่มีมอนบนเกมออนไลน์ เรียงตามเลเวล · compare.mts map=farm */
export const FARM_MAPS = ["meadow-01", "hollowwood-01", "forest-stairs-01", "watchtower-01", "caravan-camp-01", "windmill-bluff-01", "amber-root-01"] as const;

/** ลำดับบอทจาก playerKey ของ bots.mts (load-<รอบ>-<ลำดับ>-<สุ่ม>) · ไม่ใช่บอท = undefined */
export function botIndex(playerKey: string): number | undefined {
  const m = /^load-[0-9a-f]+-(\d+)-/.exec(playerKey);
  return m ? Number(m[1]) : undefined;
}

/** บอทลำดับ index (1..) อยู่แมพช่องไหนจาก n แมพ · บอทเมืองนับลำดับด้วยแต่ไปเมือง */
export function mapSlot(index: number, n: number): number {
  return (index - 1) % n;
}

/**
 * (G3.7) บอทในทุ่งที่แมพล่าสุดเป็นเมือง (ล้มแล้วกลับไปเกิดที่เมือง) เข้าเกมใหม่ที่แมพเริ่มของตัวเอง
 * แทนการเดินจากเมืองกลับไปล่า ไม่งั้นบอทที่ล้มจะค้างในเมืองและโหลดของทุ่งลดลงเรื่อย ๆ
 */
export function botStartMap(saved: string | null, start: string | null, townMapId: string): string | null {
  return saved === null || saved === townMapId ? start : saved;
}

/** บอทในทุ่งลำดับ index จากบอททั้งหมด total ตัว (บอทเมือง = ลำดับ 1..towns): ช่องแมพ ลำดับในแมพนั้น (0..) และจำนวนบอทในแมพนั้น */
export function slotPlace(index: number, towns: number, total: number, n: number): { slot: number; ordinal: number; count: number } {
  const slot = mapSlot(index, n);
  let ordinal = 0;
  let count = 0;
  for (let j = towns + 1; j <= total; j++) {
    if (mapSlot(j, n) !== slot) continue;
    if (j < index) ordinal++;
    count++;
  }
  return { slot, ordinal, count };
}
