// (G15.35 แชมป์) วัดความกว้างข้อความจากไฟล์ฟอนต์จริงของเกม (public/art/v62/fonts) โดยไม่เปิดเบราว์เซอร์
// อ่านตาราง cmap (format 4) + hmtx ของ TTF แล้วรวมความกว้างของแต่ละตัวอักษร · สระบน/ล่างและวรรณยุกต์ไทยมีความกว้าง 0 ในฟอนต์นี้
// ไม่คิด kerning จึงคลาดได้เล็กน้อย เทสต์ที่ใช้ควรเผื่อที่ไว้
import { readFileSync } from "node:fs";

type Font = { unitsPerEm: number; advance: (code: number) => number };
const cache = new Map<string, Font>();

export function loadFont(file: string): Font {
  const hit = cache.get(file);
  if (hit) return hit;
  const b = readFileSync(new URL(`../public/art/v62/fonts/${file}`, import.meta.url));
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const tables = new Map<string, number>();
  const n = dv.getUint16(4);
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    tables.set(String.fromCharCode(b[o]!, b[o + 1]!, b[o + 2]!, b[o + 3]!), dv.getUint32(o + 8));
  }
  const unitsPerEm = dv.getUint16(tables.get("head")! + 18);
  const metrics = dv.getUint16(tables.get("hhea")! + 34);
  const hmtx = tables.get("hmtx")!;
  const adv = (g: number) => dv.getUint16(hmtx + 4 * Math.min(g, metrics - 1));
  // cmap: หาตาราง Unicode BMP format 4
  const cmap = tables.get("cmap")!;
  let sub = -1;
  for (let i = 0; i < dv.getUint16(cmap + 2); i++) {
    const r = cmap + 4 + i * 8;
    const off = cmap + dv.getUint32(r + 4);
    if (dv.getUint16(off) === 4 && (dv.getUint16(r) === 3 || dv.getUint16(r) === 0)) { sub = off; break; }
  }
  if (sub < 0) throw new Error(`${file}: no cmap format 4`);
  const segX2 = dv.getUint16(sub + 6);
  const ends = sub + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
  const glyph = (c: number): number => {
    for (let i = 0; i < segX2 / 2; i++) {
      if (dv.getUint16(ends + 2 * i) < c) continue;
      const start = dv.getUint16(starts + 2 * i);
      if (start > c) return 0;
      const delta = dv.getInt16(deltas + 2 * i), ro = dv.getUint16(ranges + 2 * i);
      if (ro === 0) return (c + delta) & 0xffff;
      const g = dv.getUint16(ranges + 2 * i + ro + 2 * (c - start));
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  };
  const font = { unitsPerEm, advance: (c: number) => adv(glyph(c)) };
  cache.set(file, font);
  return font;
}

/** ความกว้างเป็นพิกเซลที่ขนาดฟอนต์ px */
export function textWidth(text: string, px: number, file = "Prompt-Medium.ttf"): number {
  const f = loadFont(file);
  let units = 0;
  for (const ch of text) units += f.advance(ch.codePointAt(0)!);
  return (units / f.unitsPerEm) * px;
}
