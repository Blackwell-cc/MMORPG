// (G9.25 แชมป์) ป้ายประตูหมู่บ้านหลบกรอบ HUD บนจอ
// หัวหน้าตัดสิน 16 ธ.ค. 2026: ป้ายต้องอ่านได้และไม่อยู่ใต้กรอบ HUD · จุดยึดในโลกคงเดิม
// ถ้ากล่องป้ายทับกรอบ ย้ายบนจอไปที่ว่าง: ใต้วงก่อน แล้วเลื่อนข้าง · ทุกค่าเป็น CSS px นับจากมุมซ้ายบนของแคนวาสเกม

export type ScreenBox = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
export type ScreenPoint = { readonly x: number; readonly y: number };

/** ขอบเขตป้ายรอบจุดกลาง: ครึ่งกว้าง ขอบบน (ลบ) ขอบล่าง */
export type SignExtent = { readonly half: number; readonly top: number; readonly bottom: number };

export type SignDodge = {
  /** จุดกลางป้ายตามที่ตัววาดเดิมเลือก */
  readonly at: ScreenPoint;
  /** จุดกลางป้ายเมื่อวางใต้วงประตู */
  readonly below: ScreenPoint;
  readonly extent: SignExtent;
  /** กรอบ HUD ที่ป้ายห้ามทับ */
  readonly frames: readonly ScreenBox[];
  /** กล่องที่ไม่ควรย้ายป้ายไปทับ (ตัวเราและป้ายชื่อ) · ไม่ทำให้ป้ายที่ตำแหน่งเดิมต้องย้าย */
  readonly keepClear?: readonly ScreenBox[];
  readonly screen: { readonly width: number; readonly height: number };
  /** ระยะเว้นรอบป้าย (px) */
  readonly margin?: number;
};

export type SignPlace = ScreenPoint & { readonly how: "kept" | "below" | "beside" | "least" };

export const boxesOverlap = (a: ScreenBox, b: ScreenBox): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const overlapArea = (a: ScreenBox, b: ScreenBox): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export function signBox(c: ScreenPoint, e: SignExtent, margin = 0): ScreenBox {
  return { x: c.x - e.half - margin, y: c.y + e.top - margin, w: 2 * (e.half + margin), h: e.bottom - e.top + 2 * margin };
}

/** เลือกจุดกลางป้าย: ที่เดิมถ้าไม่ทับกรอบ → ใต้วง → เลื่อนข้าง (ใต้วงก่อน แล้วแถวเดิม)
 *  → แถวที่ชิดบนหรือล่างของกรอบที่ขวาง (ใกล้แถวเดิมก่อน) → ที่ทับน้อยที่สุด */
export function dodgeSign(o: SignDodge): SignPlace {
  const m = o.margin ?? 6;
  const e = o.extent;
  const frames = o.frames.filter((f) => f.w > 0 && f.h > 0);
  const hitsFrame = (c: ScreenPoint) => frames.some((f) => boxesOverlap(signBox(c, e, m), f));
  if (!hitsFrame(o.at)) return { ...o.at, how: "kept" };

  const clear = o.keepClear ?? [];
  const { width: W, height: H } = o.screen;
  const fits = (c: ScreenPoint) => {
    const b = signBox(c, e, m);
    return b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H;
  };
  const free = (c: ScreenPoint) => fits(c) && !hitsFrame(c) && !clear.some((k) => boxesOverlap(signBox(c, e, m), k));

  const lo = e.half + m;
  const hi = W - e.half - m;
  const clampX = (x: number) => (lo > hi ? W / 2 : Math.min(hi, Math.max(lo, x)));
  const besides = (row: ScreenPoint): ScreenPoint[] => {
    const xs = [row.x];
    for (const f of [...frames, ...clear]) xs.push(f.x - e.half - m - 1, f.x + f.w + e.half + m + 1);
    return [...new Set(xs.map(clampX))].sort((a, b) => Math.abs(a - row.x) - Math.abs(b - row.x)).map((x) => ({ x, y: row.y }));
  };

  const below = { x: o.below.x, y: o.below.y };
  if (free(below)) return { ...below, how: "below" };
  // แถวสำรอง: ชิดเหนือหรือใต้กรอบแต่ละกล่อง เมื่อทั้งแถวใต้วงและแถวเดิมเต็ม (เช่นป้ายต่ำ ใกล้แชทและช่องลัด)
  const rows = frames
    .flatMap((f) => [f.y - e.bottom - m - 1, f.y + f.h - e.top + m + 1])
    .sort((a, b) => Math.abs(a - o.at.y) - Math.abs(b - o.at.y))
    .map((y) => ({ x: o.at.x, y }));
  const tries = [...besides(below), ...besides(o.at), ...rows.flatMap(besides)];
  const found = tries.find(free);
  if (found) return { ...found, how: "beside" };

  // ไม่มีที่ว่างจริง (จอเล็กมาก): เลือกที่ทับกรอบน้อยที่สุดในจอ
  let best: ScreenPoint = o.at;
  let bestArea = Infinity;
  for (const c of [o.at, below, ...tries]) {
    if (!fits(c)) continue;
    const b = signBox(c, e, m);
    const area = frames.reduce((s, f) => s + overlapArea(b, f), 0);
    if (area < bestArea) [best, bestArea] = [c, area];
  }
  return { ...best, how: "least" };
}
