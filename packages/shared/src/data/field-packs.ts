// (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของ: "มอนยืนห่างกันไป ตีตัวหนึ่งแล้วก็เดิน อยากให้ต่อเนื่อง มอนเยอะขึ้นและเกาะกลุ่มมากขึ้น
// แต่บริเวณเส้นทางเดินให้เว้นช่วงบ้าง" · ตัววางมอนเป็นกลุ่ม (ใช้ได้ทุกแมพ) ต่อจากตัววางจุดเดี่ยว field-crowd.ts (G6.78)
// ใช้ตอนคำนวณและในการทดสอบเท่านั้น · ห้องเกมอ่านรายการกลุ่มที่วางเป็นค่าตายตัว · ไม่สุ่ม: ข้อมูลเดิม = ผลเดิมทุกครั้ง
//
// กติกา: กลุ่มละ 4–6 ตัว ชนิดเดียวกัน (จุดเดิมของ Codex ที่อยู่ใกล้กันอาจรวมกลุ่มต่างชนิดแต่เลเวลใกล้กัน) ในกลุ่มห่างกัน memberMin–memberMax
// ศูนย์กลางกลุ่มห่างกันอย่างน้อย packGap (กลุ่มถัดไปเห็นในจอเดียว) · ทุกตัวห่างขอบถนนในภาพอย่างน้อย roadClear (ตัวเรียกใส่ใน open)
// ขั้นตอน: 1) ศูนย์กลางกลุ่ม: ห่างกลุ่มทุกกลุ่มมากที่สุดก่อน จนไม่มีที่ห่างพอหรือถึงเพดานจำนวนมอน (ชนิด เลเวลจาก kind ตามถิ่น)
// 2) วางตัวในกลุ่มชิดกันที่สุดโดยห่างทุกตัวอย่างน้อย memberMin 3) จุดเดิม (seeds) แทนตัวใหม่ในกลุ่มชนิดเดียวกันที่ใกล้ที่สุด
//
// (G6.95 25 ธ.ค.) แมพนอกทุ่ง: มอนเข้าตีก่อนและช่วยกัน (G6.93) จึงตั้ง apart: ทุกตัวห่างตัวของกลุ่มอื่นอย่างน้อย apart เสมอ
// (ตีฝูงหนึ่งแล้วฝูงข้างๆ ไม่มาช่วย) · ศูนย์กลางที่วางได้ไม่ถึง minSize ตัวข้ามไปศูนย์กลางที่ไกลถัดไป · ไม่ตั้ง apart = แบบทุ่งใบอ่อนเดิม
import type { Point } from "../rules/geometry.ts";
import type { CrowdSite } from "./field-crowd.ts";

/** เส้นกลางถนน 1 เส้น (พิกัดโลก) และครึ่งความกว้างถนนของเส้นนี้ (tools/map-roads-trace.mjs ลากจากภาพแผนที่ย่อ) */
export interface RoadLine {
  half: number;
  line: readonly (readonly [number, number])[];
  /** (G6.95) เส้นที่เติมมือเพราะภาพจางจนลากเองไม่ได้ (tools/roads/<แมพ>.json) */
  hand?: true;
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
  /** (G6.95) ทุกตัวห่างตัวของกลุ่มอื่นอย่างน้อยเท่านี้ (ไม่ตั้ง = ดันออกแบบนุ่มของทุ่งใบอ่อน) */
  apart?: number;
  /** (G6.95 ใช้กับ apart) กลุ่มต้องวางได้อย่างน้อยเท่านี้ตัว ไม่ถึง = ไม่เปิดกลุ่มที่ศูนย์กลางนั้น */
  minSize?: number;
  /** (G6.95 ใช้กับ apart) ลองวางได้สูงสุดเท่านี้ตัวก่อนถามชนิด (ขนาดกลุ่ม = น้อยกว่าระหว่างที่วางได้กับขนาดของชนิด) */
  maxSize?: number;
  /** (G6.95 ใช้กับ anchorSize) จุดเดิมชนิดเดียวกันที่ห่างจุดเดิมตัวแรกของกลุ่มไม่เกินนี้รวมกลุ่มเดียวกันได้ */
  anchorReach?: number;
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
  /**
   * (G6.95 ใช้กับ apart) ขนาดฝูงของชนิด key · ใส่ = จุดเดิมรวมเป็นกลุ่มชนิดเดียวกัน (ในระยะ anchorReach เลเวลห่างไม่เกิน 2
   * ไม่เกินขนาดนี้) แล้วจับคู่กลุ่มกับช่องฝูงให้ระยะย้ายรวมน้อยที่สุด ช่องนั้นเป็นฝูงชนิดและเลเวลของจุดเดิมตัวแรก (apartPacks)
   */
  anchorSize?: (key: string) => number;
  /** เควสล่า: ชนิด key เลเวล min–max ต้องมีอย่างน้อย count ตัว · ไม่พอ = เลื่อนเลเวลกลุ่มชนิดนั้นที่เลเวลใกล้ช่วงที่สุดเข้าช่วง */
  needs?: readonly { key: string; min: number; max: number; count: number }[];
  /** (G6.95 รอบ 3) รหัสตัวใหม่ลำดับที่ n (เริ่ม 1) · ไม่ใส่ = x1, x2, ... · แมพว่างมีจุดเดิมรหัส x อยู่แล้ว จึงต่อเลขจากตัวสุดท้าย */
  newId?: (n: number) => string;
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

/** จุดเดิมที่ไม่มีกลุ่มไหนรับได้ (ที่วางไม่พอ) · ตัววางแมพว่าง (planWildPacks) ขยายฝูงของชนิดนั้นแล้ววางใหม่ */
export class PackSeedError extends Error {
  constructor(readonly seed: CrowdSite) {
    super(`ไม่มีกลุ่มรับจุดเดิม ${seed.id} (${seed.key} Lv ${seed.level})`);
  }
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
  if (R.apart !== undefined) {
    const { built, home } = apartPacks(input, spots, centres);
    return finishPacks(input, built, home);
  }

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
  return finishPacks(input, built);
}

type Member = { site: CrowdSite | undefined; key: string; level: number; p: Point };
type Built = { d: { key: string; level: number; size: number; c: Point }; members: Member[] };

/**
 * (G6.95) กลุ่มแบบห่างกันจริง 3 ขั้น
 * 1) ช่องฝูง: ศูนย์กลางไกลช่องเดิมที่สุดก่อน (ไม่ต่ำกว่า packGap) · ที่ศูนย์กลางนั้นวาง maxSize ตัวชิดกันที่สุดโดยทุกตัวห่างตัวของ
 *    ช่องอื่นอย่างน้อย apart และห่างทุกตัวอย่างน้อย memberMin · ได้ไม่ถึง minSize = ข้าม (ใช้ที่ให้ได้ช่องมากที่สุดก่อน ไม่สนชนิด)
 * 2) จุดเดิม (anchorSize): จุดเดิมตัวแรกที่ยังไม่มีกลุ่ม + จุดเดิมชนิดเดียวกันที่ใกล้ที่สุด (ในระยะ anchorReach เลเวลห่างไม่เกิน 2)
 *    จนครบขนาดฝูงของชนิด = 1 กลุ่ม · จับคู่กลุ่มกับช่องที่จุได้ทั้งกลุ่มให้ผลรวมระยะยกกำลังสองน้อยที่สุด (ระยะย้ายรวมน้อย ไม่มีกลุ่มไหนย้ายไกลมาก)
 * 3) ช่องที่มีกลุ่ม: ชนิดและเลเวลของจุดเดิมตัวแรก · ช่องที่เหลือถามชนิด (kind) ตามลำดับช่อง แล้วตัดเหลือขนาดของชนิด
 * 4) เติม: ฝูงที่เล็กกว่าช่องคืนที่ · ลองศูนย์กลางที่ยังไม่ใช่ฝูงอีกรอบแบบขั้น 1 (ถามชนิดก่อน วางตามขนาดของชนิด) จนไม่มีที่
 */
function apartPacks(input: PackPlanInput, spots: readonly Point[], centres: readonly Point[]): { built: Built[]; home: Map<string, Built> } {
  const { rules: R, seeds } = input;
  const apart = R.apart!;
  const minSize = R.minSize ?? 1;
  const maxSize = R.maxSize ?? Infinity;
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  // 1) ช่องฝูง
  const placed: Point[] = [];
  const slots: { c: Point; got: Point[] }[] = [];
  const far = centres.map(() => Infinity);
  const tried = centres.map(() => false);
  let ci = seeds.length ? centres.reduce((bi, c, i) => (dist(c, seeds[0]!) < dist(centres[bi]!, seeds[0]!) ? i : bi), 0) : 0;
  while (ci >= 0) {
    tried[ci] = true;
    const c = centres[ci]!;
    const near = spots.filter((p) => dist(p, c) <= R.packRadius && !placed.some((q) => dist(p, q) < apart));
    const got: Point[] = [];
    while (got.length < maxSize) {
      let best: Point | undefined;
      let bs = Infinity;
      for (const p of near) {
        if (got.some((q) => dist(p, q) < R.memberMin)) continue;
        if (got.length && Math.min(...got.map((q) => dist(q, p))) > R.memberMax) continue;
        const score = got.reduce((a, q) => a + dist(q, p), 0) + dist(p, c);
        if (score < bs) [best, bs] = [p, score];
      }
      if (!best) break;
      got.push(best);
    }
    if (got.length >= minSize) {
      slots.push({ c, got });
      placed.push(...got);
      for (let i = 0; i < centres.length; i++) far[i] = Math.min(far[i]!, dist(centres[i]!, c));
    }
    ci = -1;
    let bd = -1;
    for (let i = 0; i < centres.length; i++) if (!tried[i] && far[i]! >= R.packGap && far[i]! > bd) [ci, bd] = [i, far[i]!];
  }
  // 2) กลุ่มจุดเดิม → ช่อง
  const groups: { group: CrowdSite[]; size: number; mid: Point }[] = [];
  if (input.anchorSize) {
    const reach = R.anchorReach ?? R.packRadius * 2;
    const left = [...seeds];
    while (left.length) {
      const s = left.shift()!;
      const size = input.anchorSize(s.key);
      const mates = left.filter((o) => o.key === s.key && Math.abs(o.level - s.level) <= 2 && dist(o, s) <= reach).sort((a, b) => dist(a, s) - dist(b, s));
      const group = [s, ...mates.slice(0, Math.max(0, size - 1))];
      for (const o of group) if (o !== s) left.splice(left.indexOf(o), 1);
      groups.push({ group, size, mid: { x: group.reduce((t, o) => t + o.x, 0) / group.length, y: group.reduce((t, o) => t + o.y, 0) / group.length } });
    }
  }
  const NO = 1e15;
  const slotOf = matchMin(groups.length, slots.length, (g, k) => (slots[k]!.got.length >= groups[g]!.group.length ? dist(groups[g]!.mid, slots[k]!.c) ** 2 : NO));
  // 3) ฝูง
  const built: Built[] = [];
  const home = new Map<string, Built>();
  const groupAt = new Map<number, number>();
  slotOf.forEach((k, g) => {
    if (k >= 0 && slots[k]!.got.length >= groups[g]!.group.length) groupAt.set(k, g);
  });
  let total = 0;
  // (G6.95 รอบ 2) ถึงเพดาน limit ระหว่างขั้นนี้ได้ (ค่ายกระโจม ป่ารากอำพัน): เผื่อที่ให้กลุ่มจุดเดิมที่ยังไม่ถึงคิวก่อนตั้งฝูงใหม่
  // (กลุ่มละอย่างน้อย minSize) ไม่อย่างนั้นจุดเดิมที่ช่องถูกข้ามต้องย้ายไปแทนตัวใหม่ไกลและเหลือฝูง 1–2 ตัว · ฝูงใหม่ต้องได้อย่างน้อย minSize
  const keep = (g: number) => Math.max(minSize, groups[g]!.group.length);
  let codexLeft = [...groupAt.values()].reduce((t, g) => t + keep(g), 0);
  slots.forEach((slot, k) => {
    if (total >= R.limit) return;
    const g = groupAt.get(k);
    const grp = g === undefined ? undefined : groups[g]!;
    if (g !== undefined) codexLeft -= keep(g);
    const kind = grp ? { key: grp.group[0]!.key, level: grp.group[0]!.level, size: Math.max(grp.size, grp.group.length) } : input.kind(slot.c);
    const n = Math.min(kind.size, slot.got.length, R.limit - total - codexLeft);
    if (n < minSize && !grp) return;
    const members = slot.got.slice(0, n).map((p) => ({ site: undefined, key: kind.key, level: input.levelAt(kind.key, kind.level, p), p }));
    const b: Built = { d: { key: kind.key, level: kind.level, size: members.length, c: slot.c }, members };
    built.push(b);
    total += members.length;
    for (const o of grp?.group ?? []) home.set(o.id, b);
  });
  // 4) เติม
  const used = new Set(built.map((b) => b.d.c));
  const taken: Point[] = built.flatMap((b) => b.members.map((m) => m.p));
  const far2 = centres.map((c) => Math.min(Infinity, ...built.map((b) => dist(c, b.d.c))));
  const done = centres.map((c) => used.has(c));
  for (;;) {
    if (total >= R.limit) break;
    let ci2 = -1;
    let bd = -1;
    for (let i = 0; i < centres.length; i++) if (!done[i] && far2[i]! >= R.packGap && far2[i]! > bd) [ci2, bd] = [i, far2[i]!];
    if (ci2 < 0) break;
    done[ci2] = true;
    const c = centres[ci2]!;
    const near = spots.filter((p) => dist(p, c) <= R.packRadius && !taken.some((q) => dist(p, q) < apart));
    const got: Point[] = [];
    while (got.length < Math.min(maxSize, R.limit - total)) {
      let best: Point | undefined;
      let bs = Infinity;
      for (const p of near) {
        if (got.some((q) => dist(p, q) < R.memberMin)) continue;
        if (got.length && Math.min(...got.map((q) => dist(q, p))) > R.memberMax) continue;
        const score = got.reduce((a, q) => a + dist(q, p), 0) + dist(p, c);
        if (score < bs) [best, bs] = [p, score];
      }
      if (!best) break;
      got.push(best);
    }
    if (got.length < minSize) continue;
    const kind = input.kind(c);
    const members = got.slice(0, Math.min(kind.size, got.length)).map((p) => ({ site: undefined, key: kind.key, level: input.levelAt(kind.key, kind.level, p), p }));
    built.push({ d: { key: kind.key, level: kind.level, size: members.length, c }, members });
    taken.push(...members.map((m) => m.p));
    total += members.length;
    for (let i = 0; i < centres.length; i++) far2[i] = Math.min(far2[i]!, dist(centres[i]!, c));
  }
  return { built, home };
}

/**
 * จับคู่แถว 0..n-1 กับคอลัมน์ 0..m-1 ให้ผลรวม cost น้อยที่สุด (วิธีฮังการี) · คืนคอลัมน์ของแต่ละแถว (-1 = ไม่ได้คู่ เมื่อ n > m)
 * แถวเกินคอลัมน์: แถวท้ายๆ ที่ไม่ได้คู่ตามผลการจับคู่ของคอลัมน์ที่เพิ่มเป็นค่าสูงสุด
 */
export function matchMin(n: number, m: number, cost: (row: number, col: number) => number): number[] {
  if (!n) return [];
  const size = Math.max(n, m);
  const BIG = 1e18;
  const c = (i: number, j: number) => (i < n && j < m ? cost(i, j) : i < n ? BIG / 1e3 : 0);
  const u = new Array<number>(size + 1).fill(0);
  const v = new Array<number>(size + 1).fill(0);
  const p = new Array<number>(size + 1).fill(0);
  const way = new Array<number>(size + 1).fill(0);
  for (let i = 1; i <= size; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array<number>(size + 1).fill(Infinity);
    const used = new Array<boolean>(size + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = p[j0]!;
      let delta = Infinity;
      let j1 = 0;
      for (let j = 1; j <= size; j++) {
        if (used[j]) continue;
        const cur = c(i0 - 1, j - 1) - u[i0]! - v[j]!;
        if (cur < minv[j]!) [minv[j], way[j]] = [cur, j0];
        if (minv[j]! < delta) [delta, j1] = [minv[j]!, j];
      }
      for (let j = 0; j <= size; j++) {
        if (used[j]) {
          u[p[j]!] = u[p[j]!]! + delta;
          v[j] = v[j]! - delta;
        } else minv[j] = minv[j]! - delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      const j1 = way[j0]!;
      p[j0] = p[j1]!;
      j0 = j1;
    } while (j0);
  }
  const out = new Array<number>(n).fill(-1);
  for (let j = 1; j <= size; j++) if (p[j]! >= 1 && p[j]! <= n && j <= m) out[p[j]! - 1] = j - 1;
  return out;
}

/** จุดเดิมเข้ากลุ่ม เควสล่ามีมอนครบ แล้วตั้งรหัส (ทุ่งใบอ่อนและแบบห่างกันจริงใช้ร่วมกัน) */
function finishPacks(input: PackPlanInput, built: Built[], home?: ReadonlyMap<string, Built>): Pack[] {
  const { seeds } = input;
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  // (G6.95) จุดเดิมที่จองฝูงไว้ (apartPacks) เข้าฝูงนั้นก่อน: แทนตัวใหม่ที่ใกล้ตำแหน่งเดิมที่สุด
  const done = new Set<string>();
  for (const s of seeds) {
    const b = home?.get(s.id);
    if (!b) continue;
    let bi = -1;
    for (let i = 0; i < b.members.length; i++) if (!b.members[i]!.site && (bi < 0 || dist(b.members[i]!.p, s) < dist(b.members[bi]!.p, s))) bi = i;
    if (bi < 0) continue;
    b.members[bi] = { site: s, key: s.key, level: s.level, p: b.members[bi]!.p };
    done.add(s.id);
  }
  // 3) จุดเดิมเข้ากลุ่ม: กลุ่มชนิดเดียวกันเลเวลห่างไม่เกิน 1 ที่ใกล้ที่สุดก่อน แล้วห่าง 2 แล้วชนิดอื่นเลเวลห่างไม่เกิน 2
  //    แทนตัวใหม่ที่ใกล้ตำแหน่งเดิมที่สุด (จำนวนรวมเท่าเดิม ตำแหน่งเดิมของกลุ่ม) · ไม่มีกลุ่มรับเลย = error (ต้องอยู่ครบ)
  for (const s of seeds) {
    if (done.has(s.id)) continue;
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
    if (!best) throw new PackSeedError(s);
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
    members: b.members.map((m) => ({ id: m.site?.id ?? (input.newId ? input.newId(++n) : `x${++n}`), key: m.key, level: m.level, x: m.p.x, y: m.p.y })),
  }));
}

/** ตัวทั้งหมดของทุกกลุ่มเรียงตามกลุ่ม */
export function packMembers(packs: readonly Pick<Pack, "members">[]): CrowdSite[] {
  return packs.flatMap((p) => p.members);
}

/**
 * (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของ: "มอนเกาะกลุ่มอย่างเดียวดูผิดแปลก อยากให้มีทั้งเดินเกาะกลุ่มและเดินกระจาย · กระจายทั่วแมพกว่านี้
 * มีกระจุกบ้างได้ แต่อยากให้มีเยอะ ๆ รองรับผู้เล่นเยอะ" · ฝูงเดิมอยู่ครบ แล้วเติมตัวเดี่ยวและคู่ในที่ว่างระหว่างฝูง (planLoose)
 * ขั้นตอน: จุดที่ไกลมอนทุกตัว (ฝูงและตัวเดี่ยวที่วางแล้ว) ที่สุดก่อน วาง 1 ตัว (ทุก pairEvery ครั้งเป็นคู่) จนจุดที่ไกลสุดใกล้กว่า gap หรือถึงเพดาน
 * จุดที่วางได้ต้องห่างทุกตัวของฝูงอย่างน้อย packClear · ชนิดและเลเวลถามตามตำแหน่ง (kind) แบบฝูงใหม่ · ไม่สุ่ม ข้อมูลเดิม = ผลเดิม
 * (G6.111 27 ธ.ค.) เจ้าของ: "กระจายทั้งมีอยู่ประปรายบ้างแล้วก็เป็นกลุ่มบ้าง ค่อนข้างเต็มพื้นที่" · จำนวนรวม (limit) เป็นตัวหยุด
 * jitter = ไม่เลือกจุดไกลสุดเสมอ แต่เลือกจากจุดที่ไกลเกือบเท่ากัน (ลำดับตายตัว) ระยะห่างจึงไม่เท่ากันทุกตัว ไม่ดูเป็นตาราง
 */
export interface LooseRules {
  /** ห่างขอบถนนในภาพอย่างน้อย (ตัวเรียกใส่ใน open) · น้อยกว่าฝูงได้ */
  roadClear: number;
  /** ห่างทุกตัวของฝูงอย่างน้อย */
  packClear: number;
  /** วางต่อจนจุดที่ไกลมอนทุกตัวที่สุดใกล้กว่านี้ (= ตัวเดี่ยวห่างกันราวนี้) */
  gap: number;
  /** คู่: ตัวที่สองห่างตัวแรก pairMin–pairMax และห่างมอนตัวอื่นทุกตัวอย่างน้อย pairMin */
  pairMin: number;
  pairMax: number;
  /** วางครั้งที่ pairEvery, 2 × pairEvery, ... เป็นคู่ (0 = ไม่มีคู่) */
  pairEvery: number;
  /** ระยะเดินเล่นของตัวเดี่ยว (ห้องใช้ค่านี้) · ระยะห่างฝูงและห่างถนนคิดจากค่านี้ */
  wander: number;
  /** ตารางจุดที่ลองวาง (px) */
  grid: number;
  /** เพดานจำนวนมอนทั้งแมพ (ฝูง + ตัวเดี่ยว) */
  limit: number;
  /** (G6.111) 0–1: เลือกจากจุดที่ห่างมอนอย่างน้อย (1 − jitter) ของจุดที่ไกลที่สุด · ไม่ใส่ = จุดไกลสุดเสมอ */
  jitter?: number;
  /** (G6.111) ในจุดที่เลือกได้ เลือกจุดในช่อง (กว้าง × สูง) ที่ยังไม่มีมอนก่อน · ใช้ขนาดหนึ่งในสี่จอ: ทุกส่วนของแมพมีมอน */
  cell?: { w: number; h: number };
}

/** (G6.111) หนึ่งในสี่ของจอ 1366 × 768: ทุกช่องขนาดนี้ที่วางมอนได้ควรมีมอน (เครื่องมือวัดใช้ค่าเดียวกัน) */
export const FILL_CELL = { w: 683, h: 384 } as const;

/** (G6.111) เลขคงที่ 0–1 ของครั้งที่ n (กระจายสม่ำเสมอ ไม่สุ่ม) */
function steady(n: number): number {
  let t = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35) >>> 0;
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

export interface LoosePlanInput {
  world: { width: number; height: number };
  edge: { top: number; bottom: number; side: number };
  rules: LooseRules;
  /** ที่วางตัวเดี่ยวได้ (กันถนน ประตู จุดเกิด ใต้พุ่มไม้ ฯลฯ รวมแล้ว) */
  open: (p: Point) => boolean;
  /** ฝูงที่วางแล้ว (ไม่แตะ) */
  packs: readonly Pick<Pack, "members">[];
  /** ชนิดและเลเวลของตัวเดี่ยวที่ p · เรียกตามลำดับที่วาง (คู่ใช้ชนิดและเลเวลของตัวแรก) */
  kind: (p: Point) => { key: string; level: number };
  /** รหัสตัวที่ n (เริ่ม 1) · ไม่ใส่ = l1, l2, ... */
  newId?: (n: number) => string;
}

/** ตัวเดี่ยวหรือคู่ 1 กลุ่ม (รหัส s1, s2, ...) · รูปแบบเดียวกับฝูง (Pack) สมาชิก 1–2 ตัว */
export type LooseGroup = Pack;

export function planLoose(input: LoosePlanInput): LooseGroup[] {
  const { world, edge, rules: R, open, packs } = input;
  const pack = packMembers(packs);
  const spots: Point[] = [];
  for (let y = edge.top; y <= world.height - edge.bottom; y += R.grid) {
    for (let x = edge.side; x <= world.width - edge.side; x += R.grid) if (open({ x, y })) spots.push({ x, y });
  }
  // ระยะถึงตัวของฝูงที่ใกล้สุด (ช่องค้น) · ระยะถึงมอนที่ใกล้สุด (ฝูง + ตัวเดี่ยว) อัปเดตทุกครั้งที่วาง
  const cell = 256;
  const grid = new Map<string, Point[]>();
  for (const m of pack) {
    const k = `${Math.floor(m.x / cell)},${Math.floor(m.y / cell)}`;
    (grid.get(k) ?? grid.set(k, []).get(k)!).push(m);
  }
  const ring = Math.ceil(Math.max(R.packClear, R.gap) / cell) + 1;
  const near = new Float64Array(spots.length);
  const okPack = new Uint8Array(spots.length);
  for (let i = 0; i < spots.length; i++) {
    const p = spots[i]!;
    let d = Infinity;
    const cx = Math.floor(p.x / cell);
    const cy = Math.floor(p.y / cell);
    for (let gy = cy - ring; gy <= cy + ring; gy++) for (let gx = cx - ring; gx <= cx + ring; gx++) for (const m of grid.get(`${gx},${gy}`) ?? []) d = Math.min(d, Math.hypot(m.x - p.x, m.y - p.y));
    near[i] = d;
    okPack[i] = d >= R.packClear ? 1 : 0;
  }
  const cellOf = (p: Point) => (R.cell ? `${Math.floor(p.x / R.cell.w)},${Math.floor(p.y / R.cell.h)}` : "");
  const filled = new Set(pack.map(cellOf));
  const take = (q: Point) => {
    filled.add(cellOf(q));
    for (let i = 0; i < spots.length; i++) {
      const d = Math.hypot(spots[i]!.x - q.x, spots[i]!.y - q.y);
      if (d < near[i]!) near[i] = d;
    }
  };
  type Draft = { key: string; level: number; pts: Point[] };
  const drafts: Draft[] = [];
  let total = pack.length;
  for (let n = 1; total < R.limit; n++) {
    let bi = -1;
    for (let i = 0; i < spots.length; i++) if (okPack[i] && (bi < 0 || near[i]! > near[bi]!)) bi = i;
    if (bi < 0 || near[bi]! < R.gap) break;
    if (R.jitter) {
      const least = Math.max(R.gap, near[bi]! * (1 - R.jitter));
      const good: number[] = [];
      const fresh: number[] = [];
      for (let i = 0; i < spots.length; i++) {
        if (!okPack[i] || near[i]! < least) continue;
        good.push(i);
        if (R.cell && !filled.has(cellOf(spots[i]!))) fresh.push(i);
      }
      const from = fresh.length ? fresh : good;
      bi = from[Math.floor(steady(n) * from.length)]!;
    }
    const first = spots[bi]!;
    const k = input.kind(first);
    take(first);
    const pts = [first];
    if (R.pairEvery > 0 && n % R.pairEvery === 0 && total + 1 < R.limit) {
      // คู่: จุดในวง pairMin–pairMax ของตัวแรกที่ไกลมอนตัวอื่นที่สุด (ต้องห่างตัวอื่นทุกตัวอย่างน้อย pairMin)
      let mi = -1;
      for (let i = 0; i < spots.length; i++) {
        if (!okPack[i]) continue;
        const d = Math.hypot(spots[i]!.x - first.x, spots[i]!.y - first.y);
        if (d < R.pairMin || d > R.pairMax || near[i]! < R.pairMin) continue;
        if (mi < 0 || near[i]! > near[mi]!) mi = i;
      }
      if (mi >= 0) {
        take(spots[mi]!);
        pts.push(spots[mi]!);
      }
    }
    drafts.push({ key: k.key, level: k.level, pts });
    total += pts.length;
  }
  // รหัส: เรียงตามแถว 720 px แล้ว x แบบฝูง · ตัวเดี่ยว l1, l2, ... ตามลำดับกลุ่ม
  const mid = (d: Draft) => ({ x: Math.round(d.pts.reduce((t, p) => t + p.x, 0) / d.pts.length), y: Math.round(d.pts.reduce((t, p) => t + p.y, 0) / d.pts.length) });
  const order = drafts.map((d) => ({ d, c: mid(d) })).sort((a, b) => Math.floor(a.c.y / 720) - Math.floor(b.c.y / 720) || a.c.x - b.c.x || a.c.y - b.c.y);
  let id = 0;
  return order.map(({ d, c }, i) => ({
    id: `s${i + 1}`,
    key: d.key,
    level: d.level,
    x: c.x,
    y: c.y,
    members: d.pts.map((p) => ({ id: input.newId ? input.newId(++id) : `l${++id}`, key: d.key, level: d.level, x: p.x, y: p.y })),
  }));
}
