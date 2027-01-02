// ข้อมูลแผนที่ใหญ่ (ปุ่ม M) แบบฟังก์ชันล้วน ไม่แตะหน้าเว็บ · เจ้าของไฟล์: ลูกทีม ค
import type { MapLayout } from "@upclass/shared/data/maps.ts";

/** ชื่อบนแผนที่ 1 จุด · exit = จุดเชื่อมไปแมพอื่น (open false = ยังไม่มีปลายทาง ติดป้าย "ยังไม่เปิด") */
export interface WorldMapMarker {
  id: string;
  name: string;
  x: number;
  y: number;
  exit?: { id: string; open: boolean };
}

/** จุดสำคัญที่ใกล้จุดเชื่อมไม่เกินนี้ (หน่วยโลก) ถือเป็นที่เดียวกัน รวมเป็นป้ายเดียว */
export const EXIT_MERGE_DISTANCE = 260;

/**
 * ป้ายทั้งหมดบนแผนที่ใหญ่: จุดสำคัญทุกจุด (ประตูเมือง ปากถ้ำ ฯลฯ) และจุดเชื่อมแมพ
 * จุดเชื่อมที่ตรงกับจุดสำคัญ (ชื่อเดียวกันหรืออยู่ใกล้กัน) รวมเป็นป้ายเดียวที่ตำแหน่งจุดเชื่อม ไม่ให้ชื่อซ้ำซ้อนกัน
 */
export function worldMapMarkers(layout: Pick<MapLayout, "landmarks" | "links">): WorldMapMarker[] {
  const links = layout.links ?? [];
  const used = new Set<string>();
  const out: WorldMapMarker[] = [];
  for (const l of layout.landmarks ?? []) {
    const link = links.find(
      (k) => !used.has(k.id) && (k.label === l.name || Math.hypot(k.x - l.x, k.y - l.y) <= EXIT_MERGE_DISTANCE),
    );
    if (link) {
      used.add(link.id);
      out.push({ id: l.id, name: l.name, x: link.x, y: link.y, exit: { id: link.id, open: link.to !== null } });
    } else {
      out.push({ id: l.id, name: l.name, x: l.x, y: l.y });
    }
  }
  for (const k of links) {
    if (!used.has(k.id)) out.push({ id: k.id, name: k.label, x: k.x, y: k.y, exit: { id: k.id, open: k.to !== null } });
  }
  return out;
}

/**
 * ขนาดช่องแผนที่ใหญ่ในพื้นที่จอ (กว้าง hostW สูง hostH) คงอัตราส่วนแมพ ไม่ยืดภาพ
 * chrome = ความสูงหัวกรอบและแถบล่างที่ต้องเหลือไว้ · fill = สัดส่วนจอสูงสุดที่ใช้
 */
export function fitWorldMap(
  hostW: number,
  hostH: number,
  aspect: number,
  opts: { chrome?: number; fill?: number; maxWidth?: number } = {},
): { width: number; height: number } {
  const fill = opts.fill ?? 0.92;
  const chrome = opts.chrome ?? 96;
  const a = aspect > 0 && Number.isFinite(aspect) ? aspect : 16 / 9;
  const maxW = Math.max(1, Math.min(hostW * fill, opts.maxWidth ?? Infinity));
  const maxH = Math.max(1, hostH * fill - chrome);
  const width = Math.max(1, Math.floor(Math.min(maxW, maxH * a)));
  return { width, height: Math.round(width / a) };
}

/** ตำแหน่งในโลกเป็นร้อยละของแมพ (ใช้วางป้ายและจุดบนภาพแผนที่) */
export function mapPercent(p: { x: number; y: number }, world: { width: number; height: number }): { left: number; top: number } {
  const w = world.width > 0 ? world.width : 1;
  const h = world.height > 0 ? world.height : 1;
  return { left: Math.min(100, Math.max(0, (p.x / w) * 100)), top: Math.min(100, Math.max(0, (p.y / h) * 100)) };
}

/**
 * (G2.11 แชมป์ 19 ธ.ค.) จุดที่คลิกบนช่องแผนที่ (px จากมุมซ้ายบนของช่อง) เป็นจุดในโลก · กลับด้านของ mapPercent
 * port = ขนาดช่องแผนที่บนจอ · คลิกนอกช่อง (หรือช่องยังไม่มีขนาด) = undefined
 * ขอบช่องพอดีขอบแมพ จึงบีบให้อยู่ในแมพเสมอ (จุดที่เดินไม่ได้ ตัวเดินตามคลิกเลื่อนไปจุดเดินได้ใกล้สุดเอง)
 */
export function worldFromMap(
  at: { x: number; y: number },
  port: { width: number; height: number },
  world: { width: number; height: number },
): { x: number; y: number } | undefined {
  if (!(port.width > 0 && port.height > 0 && world.width > 0 && world.height > 0)) return undefined;
  if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) return undefined;
  if (at.x < 0 || at.y < 0 || at.x > port.width || at.y > port.height) return undefined;
  const x = (at.x / port.width) * world.width;
  const y = (at.y / port.height) * world.height;
  return { x: Math.min(world.width - 1, Math.max(1, x)), y: Math.min(world.height - 1, Math.max(1, y)) };
}

/**
 * ป้ายที่มีจุดผู้เล่น (ลูกศรตัวเรา/จุดคนอื่น) ทับอยู่ ต้องหลบให้อ่านได้ (12 ธ.ค. รอบ 2)
 * ป้ายอยู่เหนือหมุด (below = ใต้หมุด) กว้างข้างละ halfWidth px · จุดที่อยู่ในช่วงหมุดถึงตัวป้ายถือว่าทับ
 * labels/marks เป็นร้อยละของแมพ (mapPercent) · port = ขนาดช่องแผนที่บนจอเป็น px
 */
export function labelsUnderMarks(
  labels: ReadonlyArray<{ left: number; top: number; below?: boolean }>,
  marks: ReadonlyArray<{ left: number; top: number }>,
  port: { width: number; height: number },
  opts: { halfWidth?: number; reach?: number; slack?: number } = {},
): boolean[] {
  const halfWidth = opts.halfWidth ?? 60;
  const reach = opts.reach ?? 40;
  const slack = opts.slack ?? 16;
  return labels.map((l) =>
    marks.some((m) => {
      const dx = ((m.left - l.left) / 100) * port.width;
      const dy = ((m.top - l.top) / 100) * port.height;
      const along = l.below ? dy : -dy;
      return Math.abs(dx) <= halfWidth && along >= -slack && along <= reach;
    }),
  );
}

// ---------- (G9.105) NPC สำคัญบนแผนที่เมือง ----------

/** คนหรือกระดานหนึ่งจุดบนแผนที่ใหญ่ · face = ไฟล์ภาพหน้าคนที่อนุมัติแล้ว (v81) หรือ "board" = ตรากิลด์ */
export interface WorldMapNpc {
  id: string;
  name: string;
  /** หน้าที่ เช่น "ช่างตีเหล็ก" · กระดานไม่มี */
  job: string;
  x: number;
  y: number;
  face: string;
}

/** ภาพหน้าของ NPC ตัวเดียวกับที่ยืนในเมืองและกล่องคุย · ไม่อยู่ในตาราง = ไม่ขึ้นแผนที่ (ยามและตัวประกอบ) */
const NPC_FACE: Readonly<Record<string, string>> = {
  "guild-clerk": "guild-clerk", "quest-board": "board", "town-buyer": "merchant", "potion-seller": "potion-seller",
  smith: "smith", "storage-clerk": "merchant", kai: "traveler", trainer: "hunter", luna: "healer", "world-market": "world-market",
};

export function worldMapNpcs(npcs: ReadonlyArray<{ id: string; name: string; x: number; y: number; role: string; fieldArt?: string }>): WorldMapNpc[] {
  return npcs.flatMap((n) => {
    const face = NPC_FACE[n.id] ?? n.fieldArt;
    if (!face || n.role === "ambient") return [];
    const [name = n.name, job = ""] = n.name.split(" · ");
    return [{ id: n.id, name, job, x: n.x, y: n.y, face }];
  });
}

export interface Rect { x: number; y: number; w: number; h: number }
const overlap = (a: Rect, b: Rect): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/**
 * วางหน้าและชื่อ NPC บนช่องแผนที่ (px) ไม่ให้ทับกัน
 * - หน้าที่ชิดกันเกินขนาดวง ขยับออกจากกันเท่าที่ต้อง (มีนากับลูน่ายืนห่างกัน 26 px บนจอ 1366)
 * - ป้ายสถานที่ (marks) ที่ทับหน้า พลิกไปอยู่ใต้หมุด หรือเลื่อนข้างเท่าที่ต้อง (หมุดยังอยู่ในแนวป้าย)
 * - ชื่อ: ใต้ เหนือ ขวา ซ้าย แล้วมุม · เลือกที่ทับของอื่นน้อยสุด ตามลำดับนี้เมื่อเท่ากัน
 */
export function placeNpcs(
  port: { width: number; height: number },
  npcs: ReadonlyArray<{ at: { x: number; y: number }; name: { w: number; h: number } }>,
  marks: ReadonlyArray<{ above: Rect; below: Rect; pin: Rect; canFlip: boolean; canShift?: boolean; reserveDodge?: boolean; flipped: boolean }>,
  size: number,
  /** ของที่ห้ามทับเพิ่ม เช่นป้าย "ยังไม่เปิด" ใต้ประตู */
  solid: readonly Rect[] = [],
): { faces: Array<{ x: number; y: number }>; names: Array<{ x: number; y: number }>; tags: Array<{ below: boolean; dx: number }> } {
  const faces = npcs.map((n) => ({ x: n.at.x, y: n.at.y }));
  const gap = size + 2;
  for (let round = 0; round < 12; round++) {
    let moved = false;
    for (let i = 0; i < faces.length; i++) for (let j = i + 1; j < faces.length; j++) {
      const a = faces[i]!, b = faces[j]!;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= gap - 0.01) continue;
      const ux = d > 0 ? dx / d : 1, uy = d > 0 ? dy / d : 0, push = (gap - d) / 2;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      moved = true;
    }
    if (!moved) break;
  }
  const half = size / 2;
  for (const f of faces) {
    f.x = Math.min(port.width - half, Math.max(half, f.x));
    f.y = Math.min(port.height - half, Math.max(half, f.y));
  }
  const taken: Rect[] = faces.map((f) => ({ x: f.x - half, y: f.y - half, w: size, h: size }));
  taken.push(...solid);
  const sum = (r: Rect, list: readonly Rect[]): number => list.reduce((n, o) => n + overlap(r, o), 0);
  const tags = marks.map((m) => {
    let best = { below: m.flipped, dx: 0 };
    const base = m.flipped ? m.below : m.above;
    let least = sum(base, taken);
    if ((m.canFlip || m.canShift) && least > 0) {
      const far = m.canShift ? base.w + size : Math.max(0, base.w / 2 - 10);
      for (const below of m.canFlip ? [m.flipped, !m.flipped] : [m.flipped]) for (let step = 0; step <= far; step += 6) for (const dx of step ? [step, -step] : [0]) {
        const r = below ? m.below : m.above;
        if (r.x + dx < 0 || r.x + dx + r.w > port.width || r.y < 0 || r.y + r.h > port.height) continue;
        const cost = sum({ ...r, x: r.x + dx }, taken) + step * 0.5;
        if (cost < least - 0.5) (best = { below, dx }), (least = cost);
      }
    }
    return best;
  });
  marks.forEach((m, i) => {
    const tag=tags[i]!,r=tag.below?m.below:m.above;
    const placed={...r,x:r.x+tag.dx};
    taken.push(m.pin,placed);
    // Town labels can dodge vertically when a player walks by. Keep NPC names
    // out of both positions without moving the names on every movement frame.
    if(m.reserveDodge)taken.push({...placed,y:placed.y+(tag.below?17:-17)});
  });
  const names = npcs.map((n, i) => {
    const f = faces[i]!, { w, h } = n.name, g = 1;
    const spots: Rect[] = [
      [f.x - w / 2, f.y + half + g], [f.x - w / 2, f.y - half - g - h], [f.x + half + g, f.y - h / 2], [f.x - half - g - w, f.y - h / 2],
      [f.x - half, f.y + half + g], [f.x + half - w, f.y + half + g], [f.x - half, f.y - half - g - h], [f.x + half - w, f.y - half - g - h],
      [f.x - w / 2, f.y + half + g + h], [f.x - w / 2, f.y - half - g - 2 * h],
    ].map(([x, y]) => ({ x: x!, y: y!, w, h }));
    let best = spots[0]!, least = Infinity;
    for (const r of spots) {
      const inside = overlap(r, { x: 2, y: 2, w: port.width - 4, h: port.height - 4 });
      const cost = sum(r, taken) + 4 * (w * h - inside);
      if (cost < least - 0.5) (best = r), (least = cost);
    }
    taken.push(best);
    return { x: best.x, y: best.y };
  });
  return { faces, names, tags };
}
