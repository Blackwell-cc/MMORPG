// (G15.42 แชมป์ 25 ธ.ค. 2026) เลขดาเมจเริ่มเหนือป้ายชื่อ หลอดเลือด คำ BREAK และป้ายชื่อผู้เล่น
// ตัววาดเลขของ Codex (painters.js paintNumbers / paintWarriorHurt) ตั้งเลขไว้เหนือจุดโดนระยะคงที่ (96 / 93 หน่วยเดโม)
// แต่ป้ายชื่อและหลอดของมอนแต่ละชนิดสูงไม่เท่ากัน เลขจึงตกทับชื่อ · ไม่แก้ตัววาด: world.ts ส่งจุดโดนที่ยกขึ้นให้แทน
// หน่วยทั้งหมดเป็นหน่วยเดโมบนแคนวาส · y ของเลข = เส้นฐาน (ตัวเลขอยู่เหนือเส้นนี้)

/** มุมซ้ายบน กว้าง สูง */
export type NumberBox = { x: number; y: number; w: number; h: number };

/** ช่องว่างใต้เลขเหนือกรอบที่หลบ */
export const NUMBER_GAP = 4;

/**
 * เส้นฐานใหม่ของเลขกว้าง w สูง h ที่กลาง x · ไม่ต่ำกว่าเดิม · ยกขึ้นทีละกรอบที่ทับ (ยกน้อยสุดก่อน) จนไม่ทับกรอบไหน
 * กรอบซ้อนกันเป็นชั้น (ชื่อเหนือหลอด) จึงยกพ้นทั้งชั้น · ฝูงที่โดนพร้อมกันก็หลบป้ายของตัวข้าง ๆ ด้วย
 */
export function liftNumber(x: number, y: number, w: number, h: number, boxes: readonly NumberBox[], gap = NUMBER_GAP): number {
  let base = y;
  const left = x - w / 2, right = x + w / 2;
  for (let round = 0; round < 16; round++) {
    let hit: NumberBox | undefined;
    for (const b of boxes) {
      if (left < b.x + b.w && b.x < right && base - h < b.y + b.h && b.y < base && (!hit || b.y > hit.y)) hit = b;
    }
    if (!hit) break;
    base = hit.y - gap;
  }
  return base;
}
