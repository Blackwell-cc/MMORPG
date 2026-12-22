// (G6.2 แชมป์ 22 ธ.ค. 2026 · เจ้าของรับ "ถ้าเรายืนอยู่อีกฝั่งของน้ำ") ฝั่งของลำธาร: ใช้ตัดสินว่าสไลม์กับเป้ายืนคนละฝั่งจริงไหม
// เส้นตรงระหว่างสองจุดแตะน้ำอย่างเดียวไม่พอ: ลำธารโค้ง เส้นตรงตามริมฝั่งเดียวกันตัดโค้งน้ำได้ (G6.2 ตรวจพบ 22 ธ.ค.)
// ลำธารเป็นกล่องชนแนวนอนเรียงตามแนว y (MEADOW_WATER) จึงมีช่วงน้ำได้ช่วงเดียวต่อแนว y และเส้นกลางน้ำเส้นเดียว
//   ในแนวที่มีน้ำ: ซ้ายของกลางน้ำ = ฝั่งตะวันตก · ขวา = ฝั่งตะวันออก
//   ในแนวที่ไม่มีน้ำระหว่างน้ำด้านบนและด้านล่าง (สะพาน): บนสะพาน = "ทั้งสองฝั่ง" (เดินถึงได้จากทั้งสองฝั่ง) · นอกสะพานตามขอบสะพาน
//   พ้นปลายลำธาร (ถ้าลำธารจบในแผนที่): "ทั้งสองฝั่ง" เพราะเดินอ้อมปลายน้ำถึงกันได้ · ทุ่งใบอ่อนวันนี้ลำธารยาวจากขอบบนถึงขอบล่าง
// ลำธารที่ช่วงน้ำแตกเป็นสองช่วงในแนวเดียว (ไหลย้อน) สร้างไม่ได้: compileStreamBanks โยนข้อผิดพลาด เทสต์จะล้มทันทีที่ผังเปลี่ยนแบบนั้น

import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";

export type Bank = "west" | "east" | "both";

/** ช่วง y หนึ่งช่วง: มีน้ำช่วงเดียว x0–x1 หรือไม่มีน้ำ (สะพาน) แล้วใช้ขอบสะพาน x0–x1 */
export interface StreamSlab {
  y0: number;
  y1: number;
  x0: number;
  x1: number;
  bridge: boolean;
}

export interface StreamBanks {
  /** กล่องน้ำที่ใช้สร้าง (เส้นตรงต้องผ่านน้ำด้วยจึงนับว่าข้ามน้ำ) */
  readonly water: CollisionWorld;
  /** ช่วง y เรียงจากบนลงล่าง ครอบตั้งแต่น้ำกล่องแรกถึงกล่องสุดท้ายไม่มีช่องว่าง */
  readonly slabs: readonly StreamSlab[];
  bankOf(p: Point): Bank;
}

/** สร้างฝั่งของลำธารจากกล่องน้ำ · โยนข้อผิดพลาดถ้าแนว y ไหนมีน้ำแยกเป็นสองช่วง หรือไม่มีน้ำเลย */
export function compileStreamBanks(water: CollisionWorld): StreamBanks {
  const rects = water.rects;
  if (rects.length === 0) throw new Error("stream has no water");
  const ys = [...new Set(rects.flatMap((r) => [r.y0, r.y1]))].sort((a, b) => a - b);
  const raw: { y0: number; y1: number; span?: [number, number] }[] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const y0 = ys[i]!, y1 = ys[i + 1]!;
    const mid = (y0 + y1) / 2;
    const cover = rects.filter((r) => r.y0 <= mid && mid < r.y1).map((r) => [r.x0, r.x1] as [number, number]).sort((a, b) => a[0] - b[0]);
    if (cover.length === 0) { raw.push({ y0, y1 }); continue; }
    let [x0, x1] = cover[0]!;
    for (const [a, b] of cover.slice(1)) {
      if (a > x1) throw new Error(`stream splits into two stretches at y ${y0}–${y1} (x ${x1}–${a} is dry)`);
      x1 = Math.max(x1, b);
    }
    raw.push({ y0, y1, span: [x0, x1] });
  }
  const slabs: StreamSlab[] = [];
  for (let i = 0; i < raw.length; i++) {
    const s = raw[i]!;
    if (s.span) { slabs.push({ y0: s.y0, y1: s.y1, x0: s.span[0], x1: s.span[1], bridge: false }); continue; }
    // ไม่มีน้ำในช่วงนี้แต่มีน้ำทั้งบนและล่าง (ys มาจากกล่องน้ำ จึงมีเสมอ) = สะพาน · ขอบสะพาน = ช่วงน้ำที่กว้างกว่าของด้านบนและล่าง
    let a = i - 1;
    while (!raw[a]!.span) a--;
    let b = i + 1;
    while (!raw[b]!.span) b++;
    const up = raw[a]!.span!, down = raw[b]!.span!;
    slabs.push({ y0: s.y0, y1: s.y1, x0: Math.min(up[0], down[0]), x1: Math.max(up[1], down[1]), bridge: true });
  }
  // รวมช่วงสะพานที่ติดกันให้ขอบเดียวกันทั้งสะพาน
  for (let i = 0; i < slabs.length; i++) {
    if (!slabs[i]!.bridge) continue;
    let j = i;
    while (j + 1 < slabs.length && slabs[j + 1]!.bridge) j++;
    const x0 = Math.min(...slabs.slice(i, j + 1).map((s) => s.x0)), x1 = Math.max(...slabs.slice(i, j + 1).map((s) => s.x1));
    for (let k = i; k <= j; k++) { slabs[k]!.x0 = x0; slabs[k]!.x1 = x1; }
    i = j;
  }
  const top = slabs[0]!.y0, bottom = slabs[slabs.length - 1]!.y1;
  const slabAt = (y: number): StreamSlab | undefined => {
    let lo = 0, hi = slabs.length - 1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1, s = slabs[m]!;
      if (y < s.y0) hi = m - 1;
      else if (y >= s.y1) lo = m + 1;
      else return s;
    }
    return undefined;
  };
  return {
    water,
    slabs,
    bankOf(p: Point): Bank {
      if (p.y < top || p.y >= bottom) return "both";
      const s = slabAt(p.y)!;
      if (s.bridge) return p.x < s.x0 ? "west" : p.x > s.x1 ? "east" : "both";
      return p.x < (s.x0 + s.x1) / 2 ? "west" : "east";
    },
  };
}
