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
