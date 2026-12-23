// (G18.69 / G18.73 แชมป์ E 23 ธ.ค. 2026) กล่อง "ใกล้ตัว" ที่ห้องใช้ส่งมอน (near-monsters.ts) และเหตุการณ์ต่อสู้ (area-events.ts)
// ย้ายมาไว้ที่นี่เพื่อให้ไคลเอนต์นับมอนใกล้ตัวด้วยกล่องเดียวกัน (ตัวเลขมุมจอไม่ขึ้นกับสวิตช์)
// จอกว้างสุดที่ออกแบบไว้ 2560×1440 CSS ที่กล้อง 100% = 3180×1789 หน่วยโลก · เหตุผลของแต่ละค่าอยู่ใน near-monsters.ts

type Point = { readonly x: number; readonly y: number };
type Size = { readonly width: number; readonly height: number };
type Box = { readonly w: number; readonly h: number };

export const NEAR_BOX = {
  /** ครึ่งจอกว้างสุด */
  screenHalf: { w: 1590, h: 895 },
  /** เพิ่มเมื่อเข้ากล่องนี้ (ครึ่งกว้าง ครึ่งสูง) */
  add: { w: 1950, h: 1250 },
  /** เอาออกเมื่อพ้นกล่องนี้ (ใหญ่กว่ากล่องเพิ่ม 300) */
  drop: { w: 2250, h: 1550 },
} as const;

/** จุดกลางกล่อง: ตำแหน่งตัวละครที่ดันเข้าในแมพแบบเดียวกับกล้องของจอกว้างสุด */
export function nearCentre(p: Point, map: Size): Point {
  const clamp = (v: number, half: number, size: number) => (size <= half * 2 ? size / 2 : Math.min(size - half, Math.max(half, v)));
  return { x: clamp(p.x, NEAR_BOX.screenHalf.w, map.width), y: clamp(p.y, NEAR_BOX.screenHalf.h, map.height) };
}

export const inBox = (c: Point, p: Point, b: Box): boolean => Math.abs(p.x - c.x) <= b.w && Math.abs(p.y - c.y) <= b.h;

/** มอนที่ยังไม่ตายในกล่องเพิ่มรอบตัว · ห้องที่ส่งเฉพาะมอนใกล้ตัวส่งทุกตัวในกล่องนี้เสมอ จึงได้เลขเดียวกันทั้งสองแบบ */
type NearMob = Point & { readonly hp: number; readonly mode?: string };
export function countNear(me: Point, map: Size, monsters: { forEach(cb: (m: NearMob) => void): void }): number {
  const c = nearCentre(me, map);
  let n = 0;
  monsters.forEach((m) => {
    if (m.hp > 0 && m.mode !== "dead" && inBox(c, m, NEAR_BOX.add)) n++;
  });
  return n;
}
