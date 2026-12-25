// ตัวเลขและการจัดวางของ HUD ภาพจริง แยกจากส่วนวาดเพื่อทดสอบได้โดยไม่ต้องเปิดเบราว์เซอร์ · เจ้าของไฟล์: ลูกทีม ค
// ไม่คำนวณผลเกมใด ๆ ทุกค่าที่เข้ามาเป็นผลที่ฉากส่งให้ (มาจากเซิร์ฟเวอร์) ไฟล์นี้แค่แปลงเป็นสิ่งที่ต้องวาด
import type { BagLine, Vec2 } from "../../view/renderer.ts";

/**
 * ขนาด HUD เริ่มต้น 85% ตามแบบ V34 ของ Codex · (G15.16 · แชมป์ 16 ธ.ค.) เจ้าของให้ต่ำสุด 50% (เดิม 75%) สูงสุด 110%
 * ทีละ 5 จุด รวม 13 ระดับ · ชื่อ HUD_PERCENT / parseHudPercent และคีย์ upclass.hudPercent คงเดิม (Party HUD ของทีม จ อ่านค่านี้)
 */
export const HUD_PERCENT = { default: 85, min: 50, max: 110, step: 5 } as const;

/** ตำแหน่งปุ่มเลื่อนบนราง 0..1 ตามแบบ V95: (ค่า − 50) / 60 */
export function hudRail(percent: number): number {
  return (percent - HUD_PERCENT.min) / (HUD_PERCENT.max - HUD_PERCENT.min);
}

/** อ่านขนาด HUD จาก ?hud=50..110 หรือค่าที่จำในเครื่อง · ไม่ใส่หรือใส่ผิดใช้ค่าเริ่มต้น · ค่าเดิมที่อยู่ในช่วงคงไว้ตามนั้น */
export function parseHudPercent(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || raw.trim() === "") return HUD_PERCENT.default;
  const n = Number(raw);
  if (!Number.isFinite(n)) return HUD_PERCENT.default;
  return Math.min(HUD_PERCENT.max, Math.max(HUD_PERCENT.min, Math.round(n)));
}

/**
 * ตัวคูณตามขนาดจอ
 * - 1366×768 ถึง 1920×1080 ใช้ขนาดเท่าแบบ ตัวหนังสือไม่เล็กลงบนจอโน้ตบุ๊ก
 * - จอใหญ่กว่า 1080p ขยายตามความสูงหรือความกว้างที่น้อยกว่า
 * - หน้าต่างเล็กกว่า 1366×768 ย่อตามได้ไม่ต่ำกว่า 75% เพื่อไม่ให้แผงชนกัน
 */
export function screenFactor(width: number, height: number): number {
  if (!(width > 0) || !(height > 0)) return 1;
  const small = Math.min(width / 1366, height / 768);
  if (small < 1) return Math.max(0.75, small);
  return Math.max(1, Math.min(width / 1920, height / 1080));
}

export interface HudScale {
  /** สเกลของแผงที่วาดด้วยพิกัดแบบ 1920×1080 ของ Codex (ข้อมูลตัวละคร ช่องลัด) */
  canvas: number;
  /** สเกลของแผงที่ขนาดในแบบเป็นขนาดตอน HUD 85% แล้ว (มินิแมป A ข้อความแจ้ง) */
  css: number;
  /** ระยะจากขอบจอเป็นพิกเซลจอ */
  margin: number;
}

export function hudScale(width: number, height: number, percent: number = HUD_PERCENT.default): HudScale {
  const k = screenFactor(width, height);
  return { canvas: (percent / 100) * k, css: (percent / HUD_PERCENT.default) * k, margin: Math.round(24 * k) };
}

export interface CooldownFace {
  active: boolean;
  /** ส่วนที่ยังเหลือ 0..1 ใช้วาดเงาวงกลมทับช่อง */
  fraction: number;
  /** ตัวเลขวินาทีบนช่อง ว่างคือไม่แสดง */
  label: string;
  /** (G18.85) ขั้นของวงกวาด (นับลงถึง 1) ขยับราว 15 ครั้งต่อวินาที · ไม่มี = ใช้ทีละ 2 องศาแบบเดิม */
  step?: number;
  /**
   * (G18.85) ส่วนของวงที่วาด = step / จำนวนขั้น · ภาพวงจึงขึ้นกับขั้นอย่างเดียว วาดทั้งแถบหรือเฉพาะช่องเมื่อไรก็ได้ภาพเดียวกัน
   * ไม่มี = วาดตาม fraction
   */
  ring?: number;
}

/** (G18.85) วงคูลดาวน์ขยับราว 15 ครั้งต่อวินาทีก็ลื่นพอ (เดิมทีละ 2 องศา = ทุกเฟรมเมื่อคูลดาวน์สั้น) */
export const RING_HZ = 15;

/** จำนวนขั้นของวงตลอดคูลดาวน์นี้: ราว 15 ขั้นต่อวินาที อย่างน้อย 1 ไม่เกิน 180 (2 องศา แบบเดิม) */
export function ringSteps(totalMs: number): number {
  return Math.max(1, Math.min(180, Math.round((totalMs * RING_HZ) / 1000)));
}

/**
 * หน้าตาคูลดาวน์บนช่องลัดแบบ V33
 * - เหลือเกิน 1 วินาที แสดงวินาทีปัดขึ้น
 * - เหลือไม่ถึง 1 วินาที แสดงทศนิยม 1 ตำแหน่ง
 * - ท่าที่คูลดาวน์รวมไม่ถึง 1 วินาที (ตีปกติ) แสดงแค่เงา ไม่ขึ้นตัวเลขกะพริบทุกครั้งที่ฟัน
 */
export function cooldownFace(remainingMs: number, totalMs: number): CooldownFace {
  if (!(remainingMs > 0) || !(totalMs > 0)) return { active: false, fraction: 0, label: "" };
  const left = Math.min(remainingMs, totalMs);
  let label = "";
  if (totalMs >= 1000) {
    const tenths = Math.ceil(left / 100);
    label = left > 1000 ? String(Math.ceil(left / 1000)) : tenths >= 10 ? "1" : `0.${tenths}`;
  }
  // ขั้นนับลงถึง 1 แล้วจึงพร้อม (เหลือ 0 = ไม่ active ทันทีในเฟรมนั้น) · วงที่วาดยังใช้สัดส่วนจริงตอนวาด
  const steps = ringSteps(totalMs);
  const step = Math.ceil((left / totalMs) * steps);
  return { active: true, fraction: left / totalMs, label, step, ring: step / steps };
}

/**
 * (G18.85) กุญแจของวงคูลดาวน์: เปลี่ยนเมื่อตัวเลขเปลี่ยน (ตรงทุกเฟรม) หรือวงขยับหนึ่งขั้น (ราว 15 ครั้งต่อวินาที)
 * ใบหน้าที่ไม่มี step ใช้ทีละ 2 องศาแบบเดิม · พร้อมแล้ว = "" ทันที
 */
/** กุญแจเทียบว่าภาพคูลดาวน์เปลี่ยนจริงไหม (เงาขยับทีละ 2 องศา) ลดการวาดซ้ำทุกเฟรม */
export function cooldownKey(face: CooldownFace): string {
  return face.active ? `${face.label}|${face.step ?? Math.round(face.fraction * 180)}` : "";
}

/** จำนวนเต็มมีจุลภาคคั่นหลักพัน ไม่ขึ้นกับภาษาของเครื่อง */
export function formatCount(n: number): string {
  const whole = Math.max(0, Math.floor(n));
  return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function hpText(hp: number, maxHp: number): string {
  return `${Math.max(0, Math.round(hp))} / ${Math.max(0, Math.round(maxHp))}`;
}

/** (ค่าชั่วคราว รอเจ้าของ) มานาแบบ "ปัจจุบัน / สูงสุด" เหมือน HP · ปัดลง 0 และไม่เกินสูงสุด */
export function mpText(mp: number, maxMp: number): string {
  const max = Math.max(0, Math.round(maxMp));
  return `${Math.min(max, Math.max(0, Math.round(mp)))} / ${max}`;
}

export function ratio(value: number, max: number): number {
  if (!(max > 0) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value / max));
}

/** เปอร์เซ็นต์ EXP แบบ V34 (ทศนิยม 1 ตำแหน่ง) · ไม่มีเลเวลถัดไปขึ้น MAX */
export function expText(exp: number, expToNext: number): string {
  if (!(expToNext > 0)) return "MAX";
  return `${(Math.floor(ratio(exp, expToNext) * 1000) / 10).toFixed(1)}%`;
}

/**
 * เหรียญจากรายการกระเป๋า ใช้แสดงเงินก่อนฉากเรียก setWallet
 * คืน undefined เมื่อรายการไม่บอกชนิดไอเทม (ยังไม่รู้จริง ไม่เดาว่า 0)
 */
export function coinsInBag(lines: readonly BagLine[], coinTypeId: string): number | undefined {
  if (!lines.some((l) => l.itemTypeId !== undefined)) return undefined;
  return lines.filter((l) => l.itemTypeId === coinTypeId).reduce((sum, l) => sum + l.qty, 0);
}

/** แถวในการ์ดกระเป๋า เหรียญอยู่แถวเงินแล้วจึงไม่ซ้ำในการ์ด เกินจำนวนแถวรวมเป็น "อีก N รายการ" */
export function bagCardRows(lines: readonly BagLine[], coinTypeId: string, maxRows = 6): { rows: BagLine[]; more: number } {
  const items = lines.filter((l) => l.itemTypeId !== coinTypeId);
  return { rows: items.slice(0, maxRows), more: Math.max(0, items.length - maxRows) };
}

// ---------- มินิแมป A ----------

/** ช่องแผนที่ในกรอบมินิแมป A (classic.css: กว้าง 280 ลบขอบ 1 พิกเซลสองข้าง สูง 178) */
export const MINI_PORT = { width: 278, height: 178 } as const;
/**
 * ซูมมินิแมป · 1 คือเห็นทั้งแผนที่ เลยไม่ให้ย่อต่ำกว่า 1
 * แมพใหญ่ v64 (7680 × 4320): ซูม 2 เห็นรอบตัวราว 1/4 ของแมพ (ค่าเริ่ม) ซูม 4 เห็นราวหนึ่งจอ Full HD
 * classic.js เดิมซูมทีละ 0.1 ถึง 2 ซึ่งช้าเกินไปสำหรับแมพนี้ จึงเปลี่ยนเป็นทีละ 0.5
 */
export const MINI_ZOOM = { min: 1, max: 4, step: 0.5, start: 2 } as const;

export function stepZoom(zoom: number, dir: 1 | -1): number {
  const next = Math.round((zoom + dir * MINI_ZOOM.step) * 10) / 10;
  return Math.min(MINI_ZOOM.max, Math.max(MINI_ZOOM.min, next));
}

/** ส่วนของภาพแผนที่ (กว้าง imgW สูง imgH ทั้งแมพ) ที่ตกในช่องมินิแมป วาดเฉพาะส่วนนี้ ไม่ต้องย่อทั้งภาพทุกครั้ง */
export function miniSourceRect(
  pr: MiniProjection,
  img: { width: number; height: number },
  port: { width: number; height: number } = MINI_PORT,
): { sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number } | undefined {
  const dx = Math.max(0, pr.ox);
  const dy = Math.max(0, pr.oy);
  const dw = Math.min(port.width, pr.ox + pr.w) - dx;
  const dh = Math.min(port.height, pr.oy + pr.h) - dy;
  if (dw <= 0 || dh <= 0 || pr.w <= 0 || pr.h <= 0) return undefined;
  const kx = img.width / pr.w;
  const ky = img.height / pr.h;
  return { sx: (dx - pr.ox) * kx, sy: (dy - pr.oy) * ky, sw: dw * kx, sh: dh * ky, dx, dy, dw, dh };
}

export interface MiniProjection {
  /** พิกเซลแผนที่ต่อหน่วยโลก */
  scale: number;
  ox: number;
  oy: number;
  /** ขนาดแผนที่ทั้งผืนในช่อง */
  w: number;
  h: number;
}

/** วางแผนที่ทั้งผืนให้เต็มช่อง ซูมแล้วตามตัวเรา ไม่เลื่อนจนเห็นขอบว่าง */
export function miniProjection(
  world: { width: number; height: number },
  center: Vec2 | undefined,
  zoom: number,
  port: { width: number; height: number } = MINI_PORT,
): MiniProjection {
  const ww = world.width > 0 ? world.width : 1;
  const wh = world.height > 0 ? world.height : 1;
  const scale = Math.max(port.width / ww, port.height / wh) * Math.max(MINI_ZOOM.min, zoom);
  const w = ww * scale;
  const h = wh * scale;
  const cx = center?.x ?? ww / 2;
  const cy = center?.y ?? wh / 2;
  const ox = w <= port.width ? (port.width - w) / 2 : Math.min(0, Math.max(port.width - w, port.width / 2 - cx * scale));
  const oy = h <= port.height ? (port.height - h) / 2 : Math.min(0, Math.max(port.height - h, port.height / 2 - cy * scale));
  return { scale, ox, oy, w, h };
}

export function miniPoint(p: Vec2, pr: MiniProjection): Vec2 {
  return { x: pr.ox + p.x * pr.scale, y: pr.oy + p.y * pr.scale };
}

/**
 * กรอบมุมกล้องบนมินิแมป A (V80 · ลูกทีม ค รอบ 10) แบบเดียวกับ radar() ใน previews/journey-v73/main.mjs ของ Codex
 * (หน้าที่ V80 ต่อยอด): นอกกรอบทึบลง #071c2470 · เส้นสี #f9e5aa กว้าง 2 พิกเซลบนแผนที่กว้าง 512
 * ช่องมินิแมป A กว้าง 278 จึงใช้สัดส่วนเดียวกัน 2 × 278 / 512 ≈ 1.09 หน่วยช่อง
 */
export const MINI_VIEW_FRAME = { line: "#f9e5aa", width: (2 * MINI_PORT.width) / 512, dim: "#071c2470" } as const;

export interface MiniRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * ส่วนที่กล้องเห็น (cam.worldView · พิกัดโลก) → สี่เหลี่ยมบนช่องมินิแมป (หน่วยช่อง ยังไม่ตัดขอบ)
 * ค่าที่อ่านไม่ได้ (ไม่ใช่ตัวเลข กว้างหรือสูงไม่เกิน 0) = undefined ไม่วาดกรอบ
 */
export function miniViewRect(view: { x: number; y: number; width: number; height: number } | undefined, pr: MiniProjection): MiniRect | undefined {
  if (!view) return undefined;
  const { x, y, width, height } = view;
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return undefined;
  return { x: pr.ox + x * pr.scale, y: pr.oy + y * pr.scale, w: width * pr.scale, h: height * pr.scale };
}

/** ส่วนของสี่เหลี่ยมที่อยู่ในช่องมินิแมป · อยู่นอกช่องทั้งหมด = undefined */
export function clipToPort(r: MiniRect, port: { width: number; height: number } = MINI_PORT): MiniRect | undefined {
  const x0 = Math.max(0, r.x);
  const y0 = Math.max(0, r.y);
  const x1 = Math.min(port.width, r.x + r.w);
  const y1 = Math.min(port.height, r.y + r.h);
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : undefined;
}

/** ทิศหัวลูกศรตัวเรา (ซ้าย -1 ขวา 1) จากการขยับระหว่างสองครั้งที่ได้ข้อมูล ขยับน้อยกว่าครึ่งหน่วยคงทิศเดิม */
export function facingFrom(prevX: number | undefined, x: number, prevDir: 1 | -1): 1 | -1 {
  if (prevX === undefined) return prevDir;
  const dx = x - prevX;
  if (Math.abs(dx) < 0.5) return prevDir;
  return dx > 0 ? 1 : -1;
}
