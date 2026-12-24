// (G6.78 แชมป์ ทีม H 23 ธ.ค. 2026) ตัววางจุดเกิดมอนเพิ่มที่ใช้ได้กับทุกแมพ (ทำจากตัววางของทุ่งใบอ่อน G6.76)
// ใช้ตอนคำนวณจุดและในการทดสอบเท่านั้น · ห้องเกมอ่านรายการจุดที่วางเป็นค่าตายตัวแล้ว (meadow-crowd.ts, farm-crowd.ts)
// ไม่สุ่ม: แผนที่และจุดเดิมเหมือนกัน = ผลเหมือนกันทุกครั้ง · ทุ่งใบอ่อนได้ผลเดิมทุกตัว (meadow-crowd.test.ts ตรวจ)
import { isBlocked, type CollisionWorld } from "../rules/collision.ts";
import type { Point } from "../rules/geometry.ts";
import { propDefsOf, type MapLayout } from "./maps.ts";

/** จุดเกิดเพิ่ม 1 จุด: ชนิด (codexKey ของมอน) เลเวล และตำแหน่งบนแมพ */
export interface CrowdSite {
  id: string;
  key: string;
  level: number;
  x: number;
  y: number;
}

/** กติกาวางจุดของแมพหนึ่ง (เครื่องมือคำนวณและการทดสอบใช้ชุดเดียวกัน) */
export interface CrowdRules {
  /** ขนาดช่องที่นับจำนวนมอน */
  cellW: number;
  cellH: number;
  /** ห่างขอบแมพ (แถบป่าหรือหน้าผารอบแมพ) · บนห่างกว่าเพราะภาพมอนสูงขึ้นจากเท้า */
  edge: { top: number; bottom: number; side: number };
  /** (G6.78) พื้นที่สี่เหลี่ยมที่เดินได้แต่ภาพเป็นป่าทึบหรือหน้าผา (มุมแมพ แนวผาเฉียง) ที่ขอบตรงครอบไม่ได้ · ไม่ใส่ = ไม่มี */
  avoid?: readonly { x0: number; y0: number; x1: number; y1: number }[];
  /** ใต้ภาพของสูง (ต้นไม้ หน้าผา สิ่งก่อสร้าง สูงตั้งแต่ minHeight): ชนแค่โคน แต่ภาพบังมอนที่ยืนหลัง
   *  กว้าง halfWidth × ความสูงภาพ (+ ตัวมอน 22) จากโคนขึ้นไป up × ความสูง และลงมา down px */
  canopy: { minHeight: number; halfWidth: number; up: number; down: number };
  /** ที่ว่างรอบจุดเกิด (ตัวมอน + ที่ขยับ) ไม่ชิดต้นไม้ หิน น้ำ */
  clearance: number;
  /** ห่างจุดเกิดผู้เล่น */
  spawnSafe: number;
  /** ห่างประตูและจุดโผล่ของทุกประตู */
  gateSafe: number;
  /** ห่างมอนตัวอื่นอย่างน้อย */
  minSpacing: number;
  /** ช่องที่มีที่วางได้ (ตาราง 40 px) น้อยกว่านี้ถือว่าเดินไม่ถึง */
  walkableSpots: number;
}

export function crowdCell(rules: Pick<CrowdRules, "cellW" | "cellH">, p: Point): { col: number; row: number } {
  return { col: Math.floor(p.x / rules.cellW), row: Math.floor(p.y / rules.cellH) };
}

/** ถามว่าจุด p อยู่ใต้ภาพของสูงของแมพนี้หรือไม่ (เตรียมรายการของสูงครั้งเดียว) */
export function canopyOf(layout: MapLayout, rules: Pick<CrowdRules, "canopy">): (p: Point) => boolean {
  const c = rules.canopy;
  const defs = propDefsOf(layout);
  const tall = layout.props.flatMap((prop) => {
    const h = defs[prop.id]?.height ?? 0;
    return h < c.minHeight ? [] : [{ x: prop.x, y: prop.y, h }];
  });
  return (p) => tall.some((t) => Math.abs(p.x - t.x) < c.halfWidth * t.h + 22 && p.y > t.y - c.up * t.h && p.y < t.y + c.down);
}

/**
 * จุดที่เดินไปถึงได้จาก start (ตาราง step px ตัวกว้าง r) · ใช้ตอนคำนวณและทดสอบ
 * คืนฟังก์ชันถามว่าจุด x,y อยู่ในช่องตารางที่เดินถึงหรือไม่
 */
export function reachFrom(world: CollisionWorld, start: Point, step = 20, r = 22): (x: number, y: number) => boolean {
  const cols = Math.floor(world.width / step);
  const rows = Math.floor(world.height / step);
  const open = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * step + step / 2;
    const y = j * step + step / 2;
    if (x >= 40 + r && y >= 40 + r && x <= world.width - 40 - r && y <= world.height - 40 - r && !isBlocked(world, x, y, r)) open[j * cols + i] = 1;
  }
  const seen = new Uint8Array(cols * rows);
  let best = -1;
  let bestD = Infinity;
  for (let k = 0; k < open.length; k++) {
    if (!open[k]) continue;
    const d = Math.hypot((k % cols) * step + step / 2 - start.x, Math.floor(k / cols) * step + step / 2 - start.y);
    if (d < bestD) [best, bestD] = [k, d];
  }
  const queue = [best];
  seen[best] = 1;
  while (queue.length) {
    const k = queue.pop()!;
    const i = k % cols;
    const j = Math.floor(k / cols);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const nk = nj * cols + ni;
      if (open[nk] && !seen[nk]) {
        seen[nk] = 1;
        queue.push(nk);
      }
    }
  }
  return (x, y) => {
    const i = Math.floor(x / step);
    const j = Math.floor(y / step);
    return i >= 0 && j >= 0 && i < cols && j < rows && seen[j * cols + i] === 1;
  };
}

/**
 * ที่วางมอนเพิ่มได้: เดินถึงจาก start ไม่อยู่ในแถบขอบแมพ ไม่ชิดของกีดขวาง ไม่อยู่ใต้ของสูง
 * ห่างจุดเกิดผู้เล่น ประตู และจุดโผล่ของทุกประตูในผัง (ทั้งประตูที่เปิดและปิด)
 */
export function openGround(layout: MapLayout, world: CollisionWorld, rules: CrowdRules, start: Point): (p: Point) => boolean {
  const reach = reachFrom(world, start);
  const canopy = canopyOf(layout, rules);
  const links = layout.links ?? [];
  return (p) =>
    p.x >= rules.edge.side && p.y >= rules.edge.top && p.x <= world.width - rules.edge.side && p.y <= world.height - rules.edge.bottom &&
    !(rules.avoid ?? []).some((a) => p.x >= a.x0 && p.x <= a.x1 && p.y >= a.y0 && p.y <= a.y1) &&
    reach(p.x, p.y) && !isBlocked(world, p.x, p.y, rules.clearance) && !canopy(p) &&
    Math.hypot(p.x - layout.spawn.x, p.y - layout.spawn.y) >= rules.spawnSafe &&
    !links.some((l) => Math.hypot(p.x - l.x, p.y - l.y) < rules.gateSafe || Math.hypot(p.x - l.arrive.x, p.y - l.arrive.y) < rules.gateSafe);
}

/** ที่วางได้ทั้งแมพ (ตาราง 40 px เริ่มที่ขอบตามกติกา · (G6.95) ฝูงใช้ step 20) เรียงแถวจากบนลงล่าง ซ้ายไปขวา */
export function crowdSpots(world: Pick<CollisionWorld, "width" | "height">, rules: Pick<CrowdRules, "edge">, open: (p: Point) => boolean, step = 40): Point[] {
  const spots: Point[] = [];
  for (let y = rules.edge.top; y <= world.height - rules.edge.bottom; y += step) {
    for (let x = rules.edge.side; x <= world.width - rules.edge.side; x += step) {
      if (open({ x, y })) spots.push({ x, y });
    }
  }
  return spots;
}

export interface CrowdPlanInput {
  world: Pick<CollisionWorld, "width" | "height">;
  rules: CrowdRules;
  /** ที่วางได้ (openGround หรือที่วางได้ร่วมกันทุกชุดสวิตช์) */
  open: (p: Point) => boolean;
  /** จุดเดิมของ Codex (ไม่แตะ นับรวมในจำนวนต่อช่องและระยะห่าง) */
  old: readonly Point[];
  /** จำนวนที่อยากได้ต่อช่อง (นับรวมจุดเดิม) เมื่อช่องนั้นเดินถึงได้ */
  want: (col: number, row: number, spots: number) => number;
  /** ชนิดและเลเวลของจุดใหม่ที่ p · เรียกตามลำดับที่วางจริง */
  pick: (p: Point) => { key: string; level: number };
}

export interface CrowdPlan {
  sites: CrowdSite[];
  /** ต่อช่อง: จุดเดิม จุดเพิ่ม ที่วางได้ (ตาราง 40 px) และเดินถึงหรือไม่ */
  cells: { col: number; row: number; have: number; added: number; spots: number; walkable: boolean }[];
}

/**
 * วางจุดเพิ่มทีละช่อง: ช่องที่ที่ว่างน้อยวางก่อน (เท่ากันตามแถว แล้วคอลัมน์) ช่องใหญ่ข้างๆ จึงไม่กินที่ของช่องเล็ก
 * ในช่องเลือกที่ว่างที่ห่างมอนทุกตัวมากที่สุด จนได้จำนวนตาม want หรือที่เหลือชิดตัวอื่นเกิน minSpacing
 * ผลเรียงตามแถว คอลัมน์ y x แล้วตั้งรหัส x1, x2, ...
 */
export function planCrowd(input: CrowdPlanInput): CrowdPlan {
  const { world, rules: R, open, old, want, pick } = input;
  const spots = crowdSpots(world, R, open);
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const cols = Math.ceil(world.width / R.cellW);
  const rows = Math.ceil(world.height / R.cellH);
  const placed: CrowdSite[] = [];
  const all = (): Point[] => [...old, ...placed];
  const cells: { c: number; r: number; inCell: Point[] }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ c, r, inCell: spots.filter((p) => crowdCell(R, p).col === c && crowdCell(R, p).row === r) });
  const order = [...cells].sort((a, b) => a.inCell.length - b.inCell.length || a.r - b.r || a.c - b.c);
  const out: CrowdPlan["cells"] = [];
  let n = 0;
  for (const { c, r, inCell } of order) {
    const have = old.filter((s) => crowdCell(R, s).col === c && crowdCell(R, s).row === r).length;
    const walkable = inCell.length >= R.walkableSpots;
    const wanted = walkable ? want(c, r, inCell.length) : 0;
    let added = 0;
    while (walkable && have + added < wanted) {
      // จุดที่ห่างมอนทุกตัวมากที่สุด (เท่ากันเลือกตัวแรกตามลำดับตาราง)
      let best: Point | undefined;
      let bestD = -1;
      for (const p of inCell) {
        const d = Math.min(...all().map((q) => dist(p, q)));
        if (d > bestD) [best, bestD] = [p, d];
      }
      if (!best || bestD < R.minSpacing) break;
      const kind = pick(best);
      placed.push({ id: `x${++n}`, key: kind.key, level: kind.level, x: best.x, y: best.y });
      added++;
    }
    out.push({ col: c, row: r, have, added, spots: inCell.length, walkable });
  }
  const rank = (s: CrowdSite) => crowdCell(R, s);
  placed.sort((a, b) => rank(a).row - rank(b).row || rank(a).col - rank(b).col || a.y - b.y || a.x - b.x);
  placed.forEach((s, i) => (s.id = `x${i + 1}`));
  out.sort((a, b) => a.row - b.row || a.col - b.col);
  return { sites: placed, cells: out };
}

/** ตารางนับต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) ไว้พิมพ์ใต้รายการจุด */
export function crowdCellTable(plan: CrowdPlan): string[] {
  const rows = new Map<number, string[]>();
  for (const c of plan.cells) {
    const line = rows.get(c.row) ?? rows.set(c.row, []).get(c.row)!;
    line[c.col] = `${c.walkable ? "" : "~"}${c.have}+${c.added}`.padStart(5);
  }
  return [...rows].map(([r, line]) => `row ${r}: ${line.join(" ")}`);
}
