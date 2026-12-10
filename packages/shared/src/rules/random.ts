// ตัวสุ่มที่กำหนดค่าเริ่มได้ ใช้ให้การทดสอบได้ผลเดิมทุกครั้ง · เจ้าของไฟล์: ลูกทีม ก

/** ตัวสุ่มคืนค่า 0 (รวม) ถึง 1 (ไม่รวม) แบบเดียวกับ Math.random */
export type Rng = () => number;

/** ตัวสุ่ม mulberry32 ใส่ seed เดิมได้ลำดับเดิม ไม่ใช้กับเรื่องความปลอดภัย */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** สุ่มทศนิยมในช่วง min ถึง max */
export function randomBetween(rng: Rng, min: number, max: number): number {
  return min + (max - min) * rng();
}

/** สุ่มจำนวนเต็มในช่วง min ถึง max รวมทั้งสองค่า */
export function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}
