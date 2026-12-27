// (G6.109 เจ้าของสั่ง 27 ธ.ค. 2026) ของตกน้อยลง ไม่ต้องตกทุกตัว · ค่าทดลอง ปรับได้ที่ไฟล์นี้ที่เดียว
// ตารางของ Codex (data/Monster/** และ *.generated.ts) ไม่ถูกแก้: สุ่มแถวตามตารางเดิมก่อน แล้วค่อยเก็บแถวนั้นไว้ตามอัตรานี้
// (rules/combat.ts rollDrops) · หน้าจอและเครื่องมือที่บอกโอกาสอ่านจาก dropOdds ในไฟล์เดียวกัน จึงตรงกับที่สุ่มจริง

/**
 * โอกาสใหม่ ÷ โอกาสในตารางเดิม แยกตามกลุ่มของ (DropChance.pool)
 * - ของทั่วไป (วัตถุดิบ สมุนไพร ของซื้อขาย) รับส่วนลดทั้งหมด: มอนราว 40% ให้ของ จากเดิมราว 86–90%
 * - อุปกรณ์เหลือครึ่งหนึ่ง แล้วยังไม่เกินเพดาน GEAR_CAP ต่อตัว · ของสะสม สมบัติ และของหายากประจำแมพเท่าเดิม
 */
export const DROP_RATE: Readonly<Record<string, number>> = {
  material: 0.43,
  herb: 0.43,
  trade: 0.43,
  collectible: 1,
  equipment: 0.5,
  treasure: 1,
  mapRare: 1,
};

/**
 * (G6.109 เจ้าของสั่งเพิ่ม 27 ธ.ค. "อาวุธแล้วก็ชุดค่อนข้างดร็อปง่ายเกินไป ปรับเรทให้ยากกว่านี้")
 * เพดานโอกาสอุปกรณ์ทุกชิ้นรวมกันต่อการล้มมอน 1 ตัว ตามเลเวลมอน · นับชิ้นสวมใส่ที่เป็นของหายากประจำแมพ (mapRare) ด้วย แต่ตัวมันเองไม่ถูกลด
 * ตารางที่ต่ำกว่าเพดานอยู่แล้วไม่เปลี่ยน · สัดส่วนระหว่างชิ้นในตารางเดียวกันคงเดิม
 */
export const GEAR_CAP = { highFrom: 8, low: 1 / 120, high: 1 / 220 } as const;
export const gearCapOf = (monsterLevel: number | undefined): number => ((monsterLevel ?? 1) >= GEAR_CAP.highFrom ? GEAR_CAP.high : GEAR_CAP.low);

/** แถวที่ไม่ระบุกลุ่ม (ตารางทดสอบ) = ไม่ลด · อุปกรณ์ใช้ gearRate ของ rules/combat.ts ที่คิดเพดานด้วย */
export function dropRateOf(pool: string | undefined): number {
  return pool !== undefined && Object.hasOwn(DROP_RATE, pool) ? DROP_RATE[pool]! : 1;
}

/**
 * มอนไม่ดรอปเงิน รายได้มาจากการขายของ: ของทั่วไปตกน้อยลงเหลือ 43% ร้านจึงรับซื้อแพงขึ้นเท่านี้ (ปัดเป็นจำนวนเต็ม)
 * เหรียญต่อตัวจึงลดราว 15–25% ไม่ใช่เกินครึ่ง · ใช้ที่ data/shop.ts lootPrice
 */
export const COMMON_PRICE_RATE = 2.3;
export const COMMON_POOLS: readonly string[] = ["material", "herb", "trade"];
