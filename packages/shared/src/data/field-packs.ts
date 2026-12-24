// (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของ: "มอนยืนห่างกันไป ตีตัวหนึ่งแล้วก็เดิน อยากให้ต่อเนื่อง มอนเยอะขึ้นและเกาะกลุ่มมากขึ้น
// แต่บริเวณเส้นทางเดินให้เว้นช่วงบ้าง" · ตัววางมอนเป็นกลุ่ม (ใช้ได้ทุกแมพ) ต่อจากตัววางจุดเดี่ยว field-crowd.ts (G6.78)
// ใช้ตอนคำนวณและในการทดสอบเท่านั้น · ห้องเกมอ่านรายการกลุ่มที่วางเป็นค่าตายตัว · ไม่สุ่ม: ข้อมูลเดิม = ผลเดิมทุกครั้ง
//
// กติกา: กลุ่มละ 4–6 ตัว ชนิดเดียวกัน (จุดเดิมของ Codex ที่อยู่ใกล้กันอาจรวมกลุ่มต่างชนิดแต่เลเวลใกล้กัน) ในกลุ่มห่างกัน memberMin–memberMax
// ศูนย์กลางกลุ่มห่างกันอย่างน้อย packGap (กลุ่มถัดไปเห็นในจอเดียว) · ทุกตัวห่างขอบถนนในภาพอย่างน้อย roadClear (ตัวเรียกใส่ใน open)
// ขั้นตอน: 1) ศูนย์กลางกลุ่ม: ห่างกลุ่มทุกกลุ่มมากที่สุดก่อน จนไม่มีที่ห่างพอหรือถึงเพดานจำนวนมอน (ชนิด เลเวลจาก kind ตามถิ่น)
// 2) วางตัวในกลุ่มชิดกันที่สุดโดยห่างทุกตัวอย่างน้อย memberMin 3) จุดเดิม (seeds) แทนตัวใหม่ในกลุ่มชนิดเดียวกันที่ใกล้ที่สุด
import type { Point } from "../rules/geometry.ts";
import type { CrowdSite } from "./field-crowd.ts";

/** เส้นกลางถนน 1 เส้น (พิกัดโลก) และครึ่งความกว้างถนนของเส้นนี้ (tools/map-roads-trace.mjs ลากจากภาพแผนที่ย่อ) */
export interface RoadLine {
  half: number;
  line: readonly (readonly [number, number])[];
}

/** ไกลกว่านี้ไม่ต้องรู้ระยะจริง (roadGapOf คืนค่านี้) */
export const ROAD_REACH = 400;

/**
 * ระยะจาก p ถึงขอบถนนที่ใกล้ที่สุดของแมพ (ลบ = อยู่บนถนน · ไม่มีถนนในระยะ ROAD_REACH = ROAD_REACH)
 * เตรียมช่องค้นขนาด cell ครั้งเดียว: แต่ละช่องเก็บเฉพาะท่อนถนนที่อาจอยู่ในระยะ
 */
export function roadGapOf(roads: readonly RoadLine[], cell = 256): (p: Point) => number {
  type Seg = { ax: number; ay: number; bx: number; by: number; half: number };
  const grid = new Map<string, Seg[]>();
  for (const r of roads) {
    for (let i = 1; i < r.line.length; i++) {
      const [ax, ay] = r.line[i - 1]!;
      const [bx, by] = r.line[i]!;
      const seg = { ax, ay, bx, by, half: r.half };
      const pad = r.half + ROAD_REACH;
      for (let cy = Math.floor((Math.min(ay, by) - pad) / cell); cy <= Math.floor((Math.max(ay, by) + pad) / cell); cy++) {
        for (let cx = Math.floor((Math.min(ax, bx) - pad) / cell); cx <= Math.floor((Math.max(ax, bx) + pad) / cell); cx++) {
          const k = `${cx},${cy}`;
          (grid.get(k) ?? grid.set(k, []).get(k)!).push(seg);
        }
      }
    }
  }
  return (p) => {
    let gap = ROAD_REACH;
    for (const s of grid.get(`${Math.floor(p.x / cell)},${Math.floor(p.y / cell)}`) ?? []) {
      const dx = s.bx - s.ax;
      const dy = s.by - s.ay;
      const t = Math.max(0, Math.min(1, ((p.x - s.ax) * dx + (p.y - s.ay) * dy) / Math.max(1e-9, dx * dx + dy * dy)));
      gap = Math.min(gap, Math.hypot(p.x - s.ax - t * dx, p.y - s.ay - t * dy) - s.half);
    }
    return gap;
  };
}

/** กติกาวางกลุ่มของแมพหนึ่ง (เครื่องมือคำนวณและการทดสอบใช้ชุดเดียวกัน) */
export interface PackRules {
  /** ห่างขอบถนนในภาพอย่างน้อย (ตัวเรียกใส่ใน open ด้วย roadGapOf) */
  roadClear: number;
  /** ศูนย์กลางกลุ่มห่างกันอย่างน้อย */
  packGap: number;
  /** ในกลุ่ม: ห่างทุกตัว (ทุกกลุ่ม) อย่างน้อย memberMin · ตัวใหม่ห่างตัวที่ใกล้สุดในกลุ่มไม่เกิน memberMax */
  memberMin: number;
  memberMax: number;
  /** ตัวในกลุ่มอยู่ในรัศมีนี้จากศูนย์กลาง */
  packRadius: number;
  /** ศูนย์กลางต้องมีที่วางได้อย่างน้อยสัดส่วน room ของจุดตาราง grid ในรัศมี roomRadius */
  room: number;
  roomRadius: number;
  /** ตารางจุดที่ลองวาง (px) · ศูนย์กลางลองทุก 2 × grid */
  grid: number;
  /** ระยะเดินเล่นสูงสุดของมอนในกลุ่ม (ไม่ให้กลุ่มแตก · ห้องใช้ min กับค่าของชนิด) */
  wander: number;
  /** เพดานจำนวนมอนทั้งแมพ (หยุดเปิดกลุ่มใหม่เมื่อถึง) */
  limit: number;
}

/** กลุ่มใหม่ที่ศูนย์กลางหนึ่ง: ชนิด เลเวลของกลุ่ม และจำนวนตัว */
export interface PackKind {
  key: string;
  level: number;
  size: number;
}

export interface PackPlanInput {
  world: { width: number; height: number };
  edge: { top: number; bottom: number; side: number };
  rules: PackRules;
  /** ที่วางได้ (กันถนน ประตู จุดเกิด ใต้พุ่มไม้ ฯลฯ รวมแล้ว) */
  open: (p: Point) => boolean;
  /** จุดเดิมที่ต้องอยู่ครบ (ชนิด เลเวล รหัสเดิม · ตำแหน่งย้ายเข้ากลุ่มที่ใกล้ แทนตัวใหม่) */
  seeds: readonly CrowdSite[];
  /** ชนิด เลเวล จำนวนตัวของกลุ่มใหม่ที่ศูนย์กลาง c · เรียกตามลำดับที่เปิดกลุ่ม */
  kind: (c: Point) => PackKind;
  /** เลเวลของตัวใหม่ชนิด key ที่ p ในกลุ่มเลเวล packLevel (ต้องมีแถวเลเวลนั้น) */
  levelAt: (key: string, packLevel: number, p: Point) => number;
  /** เควสล่า: ชนิด key เลเวล min–max ต้องมีอย่างน้อย count ตัว · ไม่พอ = เลื่อนเลเวลกลุ่มชนิดนั้นที่เลเวลใกล้ช่วงที่สุดเข้าช่วง */
  needs?: readonly { key: string; min: number; max: number; count: number }[];
}

/** กลุ่ม 1 กลุ่ม: รหัส ชนิดหลัก เลเวลกลุ่ม จุดกลางของตัวในกลุ่ม และตัวในกลุ่ม (จุดเดิมใช้รหัสเดิม ตัวใหม่ x1, x2, ...) */
export interface Pack {
  id: string;
  key: string;
  level: number;
  x: number;
  y: number;
  members: CrowdSite[];
}

export function planPacks(input: PackPlanInput): Pack[] {
  const { world, edge, rules: R, open, seeds } = input;
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const spots: Point[] = [];
  const spotSet = new Set<string>();
  for (let y = edge.top; y <= world.height - edge.bottom; y += R.grid) {
    for (let x = edge.side; x <= world.width - edge.side; x += R.grid) {
      if (!open({ x, y })) continue;
      spots.push({ x, y });
      spotSet.add(`${x},${y}`);
    }
  }
  const roomOf = (c: Point) => {
    let n = 0;
    let t = 0;
    for (let dy = -R.roomRadius; dy <= R.roomRadius; dy += R.grid) {
      for (let dx = -R.roomRadius; dx <= R.roomRadius; dx += R.grid) {
        if (dx * dx + dy * dy > R.roomRadius * R.roomRadius) continue;
        t++;
        if (spotSet.has(`${c.x + dx},${c.y + dy}`)) n++;
      }
    }
    return n / t;
  };
  const step = R.grid * 2;
  const centres = spots.filter((p) => (p.x - edge.side) % step === 0 && (p.y - edge.top) % step === 0 && roomOf(p) >= R.room);
  if (!centres.length) return [];

  // 1) ศูนย์กลางกลุ่ม: เริ่มที่ศูนย์กลางที่ใกล้จุดเดิมแรกที่สุด (ไม่มีจุดเดิม = จุดแรกของตาราง) แล้วไกลกลุ่มเดิมที่สุดก่อน
  type Draft = { key: string; level: number; size: number; c: Point };
  const drafts: Draft[] = [];
  const first = seeds.length ? centres.reduce((a, c) => (dist(c, seeds[0]!) < dist(a, seeds[0]!) ? c : a)) : centres[0]!;
  const far = centres.map(() => Infinity);
  let total = 0;
  for (let c: Point | undefined = first; c && total < R.limit;) {
    const k = input.kind(c);
    const size = Math.min(k.size, R.limit - total);
    drafts.push({ key: k.key, level: k.level, size, c });
    total += size;
    for (let i = 0; i < centres.length; i++) far[i] = Math.min(far[i]!, dist(centres[i]!, c));
    let bi = -1;
    let bd = -1;
    for (let i = 0; i < centres.length; i++) if (far[i]! > bd) [bi, bd] = [i, far[i]!];
    c = bd >= R.packGap ? centres[bi] : undefined;
  }
  // 2) วางตัวในกลุ่ม: ตัวแรกที่ว่างใกล้ศูนย์กลางที่สุด ตัวต่อไปชิดกลุ่มที่สุด (ห่างทุกตัวอย่างน้อย memberMin ห่างตัวใกล้สุดในกลุ่มไม่เกิน memberMax)
  const placed: Point[] = [];
  type Member = { site: CrowdSite | undefined; key: string; level: number; p: Point };
  // ตัวของกลุ่มอื่นในระยะ PACK_APART ดันออก (กลุ่มไม่ไหลเข้าหากันจนจุดกลางชิดกว่า packGap มาก)
  const PACK_APART = 300;
  const built = drafts.map((d) => {
    const near = spots.filter((p) => dist(p, d.c) <= R.packRadius);
    const members: Member[] = [];
    const others = placed.filter((q) => dist(q, d.c) <= R.packRadius + PACK_APART);
    const push = (p: Point) => others.reduce((a, q) => a + Math.max(0, PACK_APART - dist(p, q)), 0);
    while (members.length < d.size) {
      let best: Point | undefined;
      let bs = Infinity;
      for (const p of near) {
        if (placed.some((q) => dist(p, q) < R.memberMin)) continue;
        if (members.length && Math.min(...members.map((m) => dist(m.p, p))) > R.memberMax) continue;
        const score = members.reduce((a, m) => a + dist(m.p, p), 0) + dist(p, d.c) + push(p);
        if (score < bs) [best, bs] = [p, score];
      }
      if (!best) break;
      members.push({ site: undefined, key: d.key, level: input.levelAt(d.key, d.level, best), p: best });
      placed.push(best);
    }
    return { d, members };
  });
  // 3) จุดเดิมเข้ากลุ่ม: กลุ่มชนิดเดียวกันเลเวลห่างไม่เกิน 1 ที่ใกล้ที่สุดก่อน แล้วห่าง 2 แล้วชนิดอื่นเลเวลห่างไม่เกิน 2
  //    แทนตัวใหม่ที่ใกล้ตำแหน่งเดิมที่สุด (จำนวนรวมเท่าเดิม ตำแหน่งเดิมของกลุ่ม) · ไม่มีกลุ่มรับเลย = error (ต้องอยู่ครบ)
  for (const s of seeds) {
    let best: { b: (typeof built)[number]; i: number } | undefined;
    let bs = Infinity;
    for (const b of built) {
      const dl = Math.abs(b.d.level - s.level);
      const tier = b.d.key === s.key ? (dl <= 1 ? 0 : dl <= 2 ? 1 : 3) : dl <= 2 ? 2 : 3;
      if (tier === 3) continue;
      for (let i = 0; i < b.members.length; i++) {
        if (b.members[i]!.site) continue;
        const score = tier * 100_000 + dist(b.members[i]!.p, s);
        if (score < bs) [best, bs] = [{ b, i }, score];
      }
    }
    if (!best) throw new Error(`ไม่มีกลุ่มรับจุดเดิม ${s.id} (${s.key} Lv ${s.level})`);
    const m = best.b.members[best.i]!;
    best.b.members[best.i] = { site: s, key: s.key, level: s.level, p: m.p };
  }
  // 4) เควสล่ามีมอนครบ: กลุ่มชนิดนั้นที่ยังไม่อยู่ในช่วง เลื่อนเลเวลกลุ่มเข้าช่วง (ใกล้ช่วงที่สุดก่อน · เท่ากันตามลำดับที่เปิดกลุ่ม)
  for (const need of input.needs ?? []) {
    const inBand = (m: Member) => m.key === need.key && m.level >= need.min && m.level <= need.max;
    const off = (b: (typeof built)[number]) => (b.d.level < need.min ? need.min - b.d.level : b.d.level - need.max);
    const count = () => built.reduce((a, b) => a + b.members.filter(inBand).length, 0);
    const queue = built.filter((b) => b.d.key === need.key && off(b) > 0).sort((a, b) => off(a) - off(b));
    for (const b of queue) {
      if (count() >= need.count) break;
      b.d.level = b.d.level < need.min ? need.min : need.max;
      for (const m of b.members) if (!m.site) m.level = input.levelAt(b.d.key, b.d.level, m.p);
    }
  }
  // รหัส: กลุ่มเรียงตามแถว 720 px แล้ว x · ตัวใหม่ x1, x2, ... ตามลำดับกลุ่มและลำดับที่วาง
  const mid = (b: (typeof built)[number]) => ({
    x: Math.round(b.members.reduce((a, m) => a + m.p.x, 0) / b.members.length),
    y: Math.round(b.members.reduce((a, m) => a + m.p.y, 0) / b.members.length),
  });
  const rowOf = (p: Point) => Math.floor(p.y / 720);
  const order = built.filter((b) => b.members.length).map((b) => ({ b, c: mid(b) }));
  order.sort((a, b) => rowOf(a.c) - rowOf(b.c) || a.c.x - b.c.x || a.c.y - b.c.y);
  let n = 0;
  return order.map(({ b, c }, i) => ({
    id: `p${i + 1}`,
    key: b.d.key,
    level: b.d.level,
    x: c.x,
    y: c.y,
    members: b.members.map((m) => ({ id: m.site?.id ?? `x${++n}`, key: m.key, level: m.level, x: m.p.x, y: m.p.y })),
  }));
}

/** ตัวทั้งหมดของทุกกลุ่มเรียงตามกลุ่ม */
export function packMembers(packs: readonly Pick<Pack, "members">[]): CrowdSite[] {
  return packs.flatMap((p) => p.members);
}
