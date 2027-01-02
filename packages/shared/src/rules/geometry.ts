// เรขาคณิตของพื้นที่ท่า ใช้ทั้งตรวจการโดนฝั่งเซิร์ฟเวอร์และวาดวงเตือนฝั่งภาพ · เจ้าของไฟล์: ลูกทีม ก
// ตำแหน่งเป็นพิกเซลในโลก มุมเป็นเรเดียน (0 = ขวา, π/2 = ลง ตามแกน y ของจอ)
// AreaShape แบบ cone: spread คือความกว้างทั้งพัด (ครึ่งหนึ่งอยู่แต่ละข้างของ angle)
// AreaShape แบบ rect: เริ่มที่ (x, y) ยื่นไปทาง angle ยาว length กว้าง width (ครึ่งหนึ่งต่อข้าง)

import type { AreaShape } from "../protocol.ts";

export interface Point {
  x: number;
  y: number;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function angleTo(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** ทำมุมให้อยู่ในช่วง -π ถึง π */
export function normalizeAngle(angle: number): number {
  let a = angle % (2 * Math.PI);
  if (a > Math.PI) a -= 2 * Math.PI;
  if (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** จุด (x, y) ที่มีรัศมีตัว bodyRadius แตะพื้นที่ท่าหรือไม่ แตะขอบก็นับว่าโดน */
export function isInArea(area: AreaShape, x: number, y: number, bodyRadius = 0): boolean {
  const dx = x - area.x;
  const dy = y - area.y;
  switch (area.shape) {
    case "circle":
      return (Math.hypot(dx,dy) <= area.radius + bodyRadius && Math.hypot(dx,dy)+bodyRadius >= (area.innerRadius??0)) ||
        (!!area.second && Math.hypot(x-area.second.x,y-area.second.y)<=area.radius+bodyRadius);
    case "cone": {
      const d = Math.hypot(dx, dy);
      if (d > area.radius + bodyRadius || d + bodyRadius < (area.innerRadius ?? 0)) return false;
      if (d <= bodyRadius || d < 1e-6) return true;
      const off = Math.abs(normalizeAngle(Math.atan2(dy, dx) - area.angle));
      const widen = Math.asin(Math.min(1, bodyRadius / d));
      return off <= area.spread / 2 + widen;
    }
    case "rect": {
      const matches = (angle:number) => {
        const c = Math.cos(angle), s = Math.sin(angle);
        const along = dx*c+dy*s, across = -dx*s+dy*c;
        return along>=-bodyRadius && along<=area.length+bodyRadius && Math.abs(across)<=area.width/2+bodyRadius;
      };
      return matches(area.angle) || (area.secondAngle!==undefined && matches(area.secondAngle));
    }
    case "ellipse":
      // (G5.15) ตามภาพ V102b/V103: hypot(dx, dy / yScale) <= radius (รัศมีตัวขยายวงตามแนวนอน)
      return Math.hypot(dx, dy / area.yScale) <= area.radius + bodyRadius;
  }
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
