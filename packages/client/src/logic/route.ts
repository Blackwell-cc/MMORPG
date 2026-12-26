// หาทางเดินบนแมพที่มีของกีดขวาง (A* บนตารางช่องเล็ก) · เจ้าของไฟล์: ลูกทีม ค
// ใช้ในเทสต์และสคริปต์ทดสอบ 2 หน้าต่าง (tools/e2e) ให้ตัวละครเดินอ้อมต้นไม้ หิน และน้ำได้จริง
// ตัวเกมยังไม่ใช้ (ยังไม่มีคลิกเพื่อเดิน) · กติกาการชนใช้ตัวเดียวกับเซิร์ฟเวอร์ (@upclass/shared/rules/collision.ts)
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";

export interface RoutePoint {
  x: number;
  y: number;
}

export interface RouteGridOptions {
  /** รัศมีตัว (PLAYER.bodyRadius) */
  radius: number;
  /** ขนาดช่องตาราง ยิ่งเล็กยิ่งเดินลอดช่องแคบได้ แต่คำนวณนานขึ้น */
  cell?: number;
  /** ระยะเผื่อจากขอบของกีดขวาง กันเดินเฉียดจนติดตอนหักเลี้ยว */
  margin?: number;
}

/** ตารางช่องว่าง/ช่องติดของ สร้างครั้งเดียวต่อแมพ */
export class RouteGrid {
  readonly cell: number;
  readonly cols: number;
  readonly rows: number;
  /** 1 = ตัวละครยืนกลางช่องนี้แล้วซ้อนของกีดขวาง (รวมระยะเผื่อ) */
  readonly blocked: Uint8Array;

  constructor(world: CollisionWorld, opts: RouteGridOptions) {
    const cell = opts.cell ?? 16;
    const clear = opts.radius + (opts.margin ?? 4);
    this.cell = cell;
    this.cols = Math.max(1, Math.floor(world.width / cell));
    this.rows = Math.max(1, Math.floor(world.height / cell));
    const blocked = new Uint8Array(this.cols * this.rows);
    this.blocked = blocked;

    const mark = (x0: number, y0: number, x1: number, y1: number, hit: (cx: number, cy: number) => boolean) => {
      const c0 = Math.max(0, Math.floor(x0 / cell));
      const c1 = Math.min(this.cols - 1, Math.floor(x1 / cell));
      const r0 = Math.max(0, Math.floor(y0 / cell));
      const r1 = Math.min(this.rows - 1, Math.floor(y1 / cell));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const i = r * this.cols + c;
          if (!blocked[i] && hit((c + 0.5) * cell, (r + 0.5) * cell)) blocked[i] = 1;
        }
      }
    };
    for (const o of world.circles) {
      const reach = o.r + clear;
      mark(o.x - reach, o.y - reach, o.x + reach, o.y + reach, (x, y) => Math.hypot(x - o.x, y - o.y) < reach);
    }
    for (const b of world.rects) {
      mark(b.x0 - clear, b.y0 - clear, b.x1 + clear, b.y1 + clear, (x, y) => {
        const px = Math.min(b.x1, Math.max(b.x0, x));
        const py = Math.min(b.y1, Math.max(b.y0, y));
        return Math.hypot(x - px, y - py) < clear;
      });
    }
    // ขอบแมพ
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = (c + 0.5) * cell;
        const y = (r + 0.5) * cell;
        if (x < clear || y < clear || x > world.width - clear || y > world.height - clear) blocked[r * this.cols + c] = 1;
      }
    }
  }

  cellOf(p: RoutePoint): number {
    const c = Math.min(this.cols - 1, Math.max(0, Math.floor(p.x / this.cell)));
    const r = Math.min(this.rows - 1, Math.max(0, Math.floor(p.y / this.cell)));
    return r * this.cols + c;
  }

  centerOf(i: number): RoutePoint {
    return { x: ((i % this.cols) + 0.5) * this.cell, y: (Math.floor(i / this.cols) + 0.5) * this.cell };
  }

  isFree(i: number): boolean {
    return i >= 0 && i < this.blocked.length && this.blocked[i] === 0;
  }

  /** ช่องว่างที่ใกล้ที่สุด (ค้นเป็นวงออกไป) ไม่มีเลยคืน -1 */
  nearestFree(p: RoutePoint, maxRings = 64): number {
    const start = this.cellOf(p);
    if (this.isFree(start)) return start;
    const sc = start % this.cols;
    const sr = Math.floor(start / this.cols);
    for (let ring = 1; ring <= maxRings; ring++) {
      let best = -1;
      let bestD = Infinity;
      for (let dr = -ring; dr <= ring; dr++) {
        for (let dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
          const c = sc + dc;
          const r = sr + dr;
          if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
          const i = r * this.cols + c;
          if (!this.isFree(i)) continue;
          const q = this.centerOf(i);
          const d = Math.hypot(q.x - p.x, q.y - p.y);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
}

const DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

/**
 * ทางเดินจาก from ไป to เป็นจุดเลี้ยว (ทุกช่วงตรงแนว 8 ทิศ ตรงกับปุ่ม WASD)
 * จุดแรกและจุดสุดท้ายเป็นกลางช่องว่างที่ใกล้ from/to ที่สุด ไปไม่ถึงคืน undefined
 * (G2.10 แชมป์ 18 ธ.ค.) avoid = ช่องที่ห้ามเดินผ่านเพิ่มเฉพาะครั้งนี้ (1 = ห้าม) เช่นวงประตูที่ไม่ใช่ที่หมาย · ช่องเริ่มเดินได้เสมอ
 */
export function findRoute(grid: RouteGrid, from: RoutePoint, to: RoutePoint, avoid?: Uint8Array): RoutePoint[] | undefined {
  const start = grid.nearestFree(from);
  const goal = grid.nearestFree(to);
  if (start < 0 || goal < 0) return undefined;
  const n = grid.cols * grid.rows;
  const g = new Float64Array(n).fill(Infinity);
  const came = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const gc = goal % grid.cols;
  const gr = Math.floor(goal / grid.cols);
  const h = (i: number) => {
    const dx = Math.abs((i % grid.cols) - gc);
    const dy = Math.abs(Math.floor(i / grid.cols) - gr);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const heap = new MinHeap();
  g[start] = 0;
  heap.push(h(start), start);
  while (heap.size > 0) {
    const cur = heap.pop();
    if (closed[cur]) continue;
    if (cur === goal) break;
    closed[cur] = 1;
    const c = cur % grid.cols;
    const r = Math.floor(cur / grid.cols);
    for (const [dc, dr, cost] of DIRS) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue;
      const ni = nr * grid.cols + nc;
      if (closed[ni] || !grid.isFree(ni) || (avoid && avoid[ni] === 1)) continue;
      // ไม่ตัดมุมเฉียงผ่านช่องติดของ
      if (dc !== 0 && dr !== 0 && (!grid.isFree(r * grid.cols + nc) || !grid.isFree(nr * grid.cols + c))) continue;
      const ng = g[cur]! + cost;
      if (ng < g[ni]!) {
        g[ni] = ng;
        came[ni] = cur;
        heap.push(ng + h(ni), ni);
      }
    }
  }
  if (start !== goal && came[goal] === -1) return undefined;
  const cells: number[] = [];
  for (let i = goal; i !== -1; i = came[i]!) cells.push(i);
  cells.reverse();
  return turns(cells.map((i) => grid.centerOf(i)));
}

/** เก็บเฉพาะจุดที่ทิศเปลี่ยน */
function turns(points: RoutePoint[]): RoutePoint[] {
  if (points.length <= 2) return points;
  const out: RoutePoint[] = [points[0]!];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const c = points[i + 1]!;
    const same = Math.sign(b.x - a.x) === Math.sign(c.x - b.x) && Math.sign(b.y - a.y) === Math.sign(c.y - b.y);
    if (!same) out.push(b);
  }
  out.push(points[points.length - 1]!);
  return out;
}

export function routeLength(points: readonly RoutePoint[]): number {
  let d = 0;
  for (let i = 1; i < points.length; i++) d += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  return d;
}

/** ทิศปุ่มเดิน 8 ทิศที่ใกล้ทิศ (dx, dy) ที่สุด ค่าแต่ละแกนเป็น -1, 0 หรือ 1 */
export function eightWay(dx: number, dy: number): { x: -1 | 0 | 1; y: -1 | 0 | 1 } {
  if (dx === 0 && dy === 0) return { x: 0, y: 0 };
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  const a = (sector * Math.PI) / 4;
  const sx = Math.round(Math.cos(a));
  const sy = Math.round(Math.sin(a));
  return { x: (sx === 0 ? 0 : sx) as -1 | 0 | 1, y: (sy === 0 ? 0 : sy) as -1 | 0 | 1 };
}

/**
 * ผู้เดินตามทาง: เรียกทุกครั้งที่รู้ตำแหน่งปัจจุบัน ได้ทิศปุ่มที่ควรกด
 * ถึงจุดเลี้ยว (ใกล้กว่า reach) แล้วเปลี่ยนไปจุดถัดไป ถึงจุดสุดท้ายแล้วคืนทิศ 0
 */
export class RouteFollower {
  readonly points: readonly RoutePoint[];
  private readonly reach: number;
  private index = 1;

  // เขียนช่องแบบธรรมดา (ไม่ใช้ constructor(private ...)) ให้ Node อ่านไฟล์นี้ตรง ๆ ได้ในสคริปต์ tools/e2e
  constructor(points: readonly RoutePoint[], reach = 10) {
    this.points = points;
    this.reach = reach;
    if (points.length < 2) this.index = points.length;
  }

  get done(): boolean {
    return this.index >= this.points.length;
  }

  get target(): RoutePoint | undefined {
    return this.points[this.index];
  }

  /** (G2.10) ระยะตามทางที่เหลือจาก pos: ถึงจุดเลี้ยวถัดไป แล้วตามจุดที่เหลือจนสุดทาง */
  remaining(pos: RoutePoint): number {
    if (this.done) return 0;
    let d = Math.hypot(this.points[this.index]!.x - pos.x, this.points[this.index]!.y - pos.y);
    for (let i = this.index + 1; i < this.points.length; i++) d += Math.hypot(this.points[i]!.x - this.points[i - 1]!.x, this.points[i]!.y - this.points[i - 1]!.y);
    return d;
  }

  /** (G2.16) จุดบนทางที่เหลือ ห่างจาก pos ตามทางไม่เกิน distance (ทางสั้นกว่า = ปลายทาง) */
  ahead(pos: RoutePoint, distance: number): RoutePoint {
    let from = pos;
    let left = distance;
    for (let i = this.index; i < this.points.length; i++) {
      const p = this.points[i]!;
      const d = Math.hypot(p.x - from.x, p.y - from.y);
      if (d >= left) return d === 0 ? p : { x: from.x + ((p.x - from.x) * left) / d, y: from.y + ((p.y - from.y) * left) / d };
      left -= d;
      from = p;
    }
    return from;
  }

  /**
   * ทิศ 8 ทางไปจุดเลี้ยวถัดไป · step = ระยะที่ตัวขยับในเฟรมล่าสุด
   * (G2.10 แชมป์ 18 ธ.ค.) เฟรมช้า (เครื่องกระตุก 8 fps ก้าวละ ~27 px) ก้าวข้ามจุดเลี้ยวที่รัศมี 12 px (จุดสุดท้าย 6 px)
   * แล้วหันกลับไปกลับมาไม่จบ (เคยวนหน้าร้านยาเกิน 1 นาที) จึงขยายรัศมีตามก้าว และนับว่าผ่านจุดแล้วเมื่อเลยจุดไปตามแนวทาง
   */
  steer(pos: RoutePoint, step = 0): { x: -1 | 0 | 1; y: -1 | 0 | 1 } {
    while (!this.done) {
      const t = this.points[this.index]!;
      const last = this.index === this.points.length - 1;
      const d = Math.hypot(t.x - pos.x, t.y - pos.y);
      const reach = last ? Math.max(this.reach / 2, step / 2 + 1) : Math.max(this.reach, step);
      const prev = this.points[this.index - 1];
      const passed = !!prev && d <= this.reach + step && (pos.x - t.x) * (t.x - prev.x) + (pos.y - t.y) * (t.y - prev.y) > 0;
      if (d > reach && !passed) return eightWay(t.x - pos.x, t.y - pos.y);
      this.index++;
    }
    return { x: 0, y: 0 };
  }
}

/** คิวลำดับความสำคัญแบบ binary heap (ค่าน้อยออกก่อน) */
class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];

  get size(): number {
    return this.vals.length;
  }

  push(key: number, val: number): void {
    const k = this.keys;
    const v = this.vals;
    let i = v.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p]! <= key) break;
      k[i] = k[p]!;
      v[i] = v[p]!;
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }

  pop(): number {
    const k = this.keys;
    const v = this.vals;
    const top = v[0]!;
    const lastK = k.pop()!;
    const lastV = v.pop()!;
    const n = v.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && k[r]! < k[l]! ? r : l;
        if (k[c]! >= lastK) break;
        k[i] = k[c]!;
        v[i] = v[c]!;
        i = c;
      }
      k[i] = lastK;
      v[i] = lastV;
    }
    return top;
  }
}
