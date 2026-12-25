// (G18.85 แชมป์ ทีม H) เทียบภาพแถบลัดสองภาพ (ใช้ในเทสต์และ e2e เท่านั้น ไม่ได้ใช้ตอนเล่น)
// ต่างที่ "เห็นได้" = ต่างของสีที่คูณความทึบแล้ว (premultiplied) คือสิ่งที่ปรากฏเมื่อวางบนพื้นใดก็ได้
// สี RGB ของพิกเซลแทบโปร่งใส (เงาจาง ๆ) ต่างกันได้มากหลังแปลงกลับ แต่มองไม่เห็น จึงรายงานแยกเป็น rawMax

export interface DiffCell {
  x: number;
  y: number;
  w: number;
  h: number;
  /** พิกเซลในช่องที่ต่างเกินที่ยอม */
  count: number;
  max: number;
}

export interface PixelDiff {
  width: number;
  height: number;
  /** พิกเซลที่ต่างแบบเห็นได้เลย (เกิน 0) */
  any: number;
  /** พิกเซลที่ต่างเกินที่ยอม (tol จาก 255) */
  over: number;
  /** ต่างมากสุดแบบเห็นได้ (จาก 255) */
  max: number;
  /** ต่างมากสุดของค่า RGBA ตรง ๆ จาก getImageData (รวมพิกเซลแทบโปร่งใส) */
  rawMax: number;
  tol: number;
  /** ช่องตาราง cw × ch ที่มีพิกเซลเกินที่ยอม เรียงจากต่างมากสุด (ไม่เกิน 12 ช่อง) */
  cells: DiffCell[];
}

/** ต่างที่เห็นได้ของพิกเซลที่ i (ตำแหน่งเริ่มของ RGBA) */
export function visibleDiff(a: ArrayLike<number>, b: ArrayLike<number>, i: number): number {
  const aa = a[i + 3]!, ba = b[i + 3]!;
  let m = Math.abs(aa - ba);
  for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(Math.round((a[i + k]! * aa) / 255) - Math.round((b[i + k]! * ba) / 255)));
  return m;
}

export function diffImages(a: ArrayLike<number>, b: ArrayLike<number>, width: number, height: number, tol = 1, cw = 40, ch = 20): PixelDiff {
  const cols = Math.ceil(width / cw);
  const grid = new Map<number, DiffCell>();
  let any = 0, over = 0, max = 0, rawMax = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      for (let k = 0; k < 4; k++) rawMax = Math.max(rawMax, Math.abs(a[i + k]! - b[i + k]!));
      const d = visibleDiff(a, b, i);
      if (!d) continue;
      any++;
      if (d > max) max = d;
      if (d <= tol) continue;
      over++;
      const key = Math.floor(y / ch) * cols + Math.floor(x / cw);
      const cell = grid.get(key) ?? grid.set(key, { x: (key % cols) * cw, y: Math.floor(key / cols) * ch, w: cw, h: ch, count: 0, max: 0 }).get(key)!;
      cell.count++;
      if (d > cell.max) cell.max = d;
    }
  const cells = [...grid.values()].sort((p, q) => q.max - p.max || q.count - p.count).slice(0, 12);
  return { width, height, any, over, max, rawMax, tol, cells };
}

/**
 * ภาพซูม (ไม่เกลี่ยพิกเซล) ของช่องหนึ่งจากสองภาพ วางข้างกัน: ซ้าย = a · กลาง = b · ขวา = พิกเซลที่ต่าง (แดง = เกินที่ยอม · เหลือง = ไม่เกิน)
 * คืน data URL ของ PNG · ใช้ DOM (เรียกในเบราว์เซอร์เท่านั้น)
 */
export function zoomPair(a: Uint8ClampedArray, b: Uint8ClampedArray, width: number, height: number, cell: DiffCell, scale = 6, margin = 10, tol = 1): string {
  const x0 = Math.max(0, cell.x - margin), y0 = Math.max(0, cell.y - margin);
  const w = Math.min(width, cell.x + cell.w + margin) - x0, h = Math.min(height, cell.y + cell.h + margin) - y0;
  const crop = (src: Uint8ClampedArray, mark?: Uint8ClampedArray) => {
    const out = new ImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = ((y0 + y) * width + x0 + x) * 4, o = (y * w + x) * 4;
        if (mark) {
          const d = visibleDiff(src, mark, i);
          out.data.set(d > tol ? [230, 30, 30, 255] : d ? [240, 200, 40, 255] : [30, 30, 30, 255], o);
        } else out.data.set(src.subarray(i, i + 4), o);
      }
    return out;
  };
  const gap = 8;
  const zoom = document.createElement("canvas");
  zoom.width = (w * 3 + gap * 2) * scale;
  zoom.height = h * scale;
  const zc = zoom.getContext("2d")!;
  // ลายตารางหมากรุกใต้ภาพ ให้เห็นส่วนโปร่งใส
  for (let y = 0; y < zoom.height; y += 12) for (let x = 0; x < zoom.width; x += 12) {
    zc.fillStyle = (x / 12 + y / 12) % 2 ? "#8a8a8a" : "#b8b8b8";
    zc.fillRect(x, y, 12, 12);
  }
  zc.imageSmoothingEnabled = false;
  const tmp = document.createElement("canvas");
  tmp.width = w;
  tmp.height = h;
  const tc = tmp.getContext("2d")!;
  [crop(a), crop(b), crop(a, b)].forEach((img, k) => {
    tc.clearRect(0, 0, w, h);
    tc.putImageData(img, 0, 0);
    zc.drawImage(tmp, 0, 0, w, h, k * (w + gap) * scale, 0, w * scale, h * scale);
  });
  return zoom.toDataURL("image/png");
}
