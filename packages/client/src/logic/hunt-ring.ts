// (G12.21 แชมป์ ทีม G 26 ธ.ค. 2026) เจ้าของสั่ง: เห็นระยะล่าของ AUTO ในจอเกม ไม่ใช่เดาจากตัวเลข
// วงเป็นพิกัดโลก ค่าเดียวกับที่ส่งให้ห้อง (autoArea) ซูมและขอบแมพจึงตรงเองทุกกรณี · ไฟล์นี้ไม่มีหน้าเว็บ (ทดสอบด้วย node ได้)
import { autoArea, type AutoChoice, type Point } from "./auto-hunt.ts";

/** strong = กำลังปรับระยะ (เส้นชัด นอกวงมืดลง) · ไม่ใช่ = AUTO กำลังล่า (เส้นจาง) */
export interface HuntRing extends Point { r: number; strong: boolean }
type Box = { x: number; y: number; width: number; height: number };

/**
 * วงที่ต้องวาดตอนนี้: กึ่งกลาง = จุดที่ AUTO ล่ารอบ ๆ จริง · ล่าอยู่ = จุดเริ่ม ยังไม่ล่า = ที่ที่เรายืน (กดเริ่มตรงนี้) · ติดตามเพื่อน = ตัวเพื่อน
 * ล่าทั่วแมพ หรือไม่ได้ปรับและไม่ได้ล่า = ไม่มีวง
 */
export function huntRing(o: { config: AutoChoice; setting: boolean; origin: Point | undefined; me: Point | undefined; friend: Point | undefined }): HuntRing | undefined {
  if (!o.setting && !o.origin) return undefined;
  const anchor = o.config.follow ? o.friend : o.origin ?? o.me;
  const area = anchor && autoArea(o.config, anchor);
  return area && { ...area, strong: o.setting };
}

/** เส้นวงผ่านจอไหม: "line" = เห็นเส้น · "within" = ทั้งจออยู่ในวง · "outside" = ทั้งจออยู่นอกวง */
export function ringOnView(ring: Point & { r: number }, view: Box): "line" | "within" | "outside" {
  const right = view.x + view.width, bottom = view.y + view.height;
  const near = Math.hypot(Math.max(view.x - ring.x, 0, ring.x - right), Math.max(view.y - ring.y, 0, ring.y - bottom));
  const far = Math.hypot(Math.max(ring.x - view.x, right - ring.x), Math.max(ring.y - view.y, bottom - ring.y));
  return near > ring.r ? "outside" : far < ring.r ? "within" : "line";
}
