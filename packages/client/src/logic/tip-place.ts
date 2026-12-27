// (G7.129 · แชมป์ 27 ธ.ค.) วางกล่องลอยข้างของที่ชี้: อยู่ในจอทั้งกล่องและไม่ทับของใต้เมาส์ · ตรรกะล้วน (ไม่มี DOM)
export interface TipRect { x: number; y: number; w: number; h: number }
export interface TipSpot { x: number; y: number; scale: number }

export const TIP_GAP = 10;
export const TIP_EDGE = 8;

/**
 * หาที่วางกล่องขนาด w × h (ก่อนย่อ) ที่ขนาด scale · ลองขวา ซ้าย ล่าง บน
 * ไม่มีด้านไหนพอ: ย่อเท่าที่จำเป็นบนด้านที่ว่างที่สุด แต่ไม่เล็กกว่า min · เล็กกว่านั้น = undefined
 */
export function placeTip(anchor: TipRect, w: number, h: number, view: { w: number; h: number }, scale: number, min = scale): TipSpot | undefined {
  const inW = view.w - 2 * TIP_EDGE, inH = view.h - 2 * TIP_EDGE;
  const sides = [
    { roomW: view.w - TIP_EDGE - (anchor.x + anchor.w + TIP_GAP), roomH: inH, at: (): { x: number } => ({ x: anchor.x + anchor.w + TIP_GAP }) },
    { roomW: anchor.x - TIP_GAP - TIP_EDGE, roomH: inH, at: (bw: number): { x: number } => ({ x: anchor.x - TIP_GAP - bw }) },
    { roomW: inW, roomH: view.h - TIP_EDGE - (anchor.y + anchor.h + TIP_GAP), at: (): { y: number } => ({ y: anchor.y + anchor.h + TIP_GAP }) },
    { roomW: inW, roomH: anchor.y - TIP_GAP - TIP_EDGE, at: (_: number, bh: number): { y: number } => ({ y: anchor.y - TIP_GAP - bh }) },
  ].map((s) => ({ ...s, fits: Math.min(s.roomW / w, s.roomH / h) }));
  const best = sides.find((s) => s.fits >= scale) ?? sides.reduce((a, b) => (b.fits > a.fits ? b : a));
  const k = Math.min(scale, best.fits);
  if (!(k >= min)) return undefined;
  const bw = w * k, bh = h * k;
  const middle = (at: number, len: number, size: number, max: number): number => Math.max(TIP_EDGE, Math.min(max - TIP_EDGE - size, at + len / 2 - size / 2));
  return { x: middle(anchor.x, anchor.w, bw, view.w), y: middle(anchor.y, anchor.h, bh, view.h), ...best.at(bw, bh), scale: k };
}
