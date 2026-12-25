// (G15.48 แชมป์ 25 ธ.ค. 2026 · หัวหน้าสั่ง) ชื่อของในการ์ดร้านต้องอ่านได้เต็มทุกชื่อ:
// ชื่อที่ยาวเกินกล่องลดตัวอักษรเฉพาะชื่อนั้นจนพอดี ไม่ต่ำกว่า NAME_MIN_PX (ชื่อที่พออยู่แล้วไม่แตะ) ·
// ที่ 14 px ยังเกิน (เช่น "ยาฟื้นมานาขวดกลาง" ร้านโทบี้ 132 px ที่ 15 px ในกล่อง 121 px ≈ 123 px ที่ 14 px)
// บีบระยะตัวอักษรได้ไม่เกิน NAME_MIN_LETTER_PX · ยังเกินอีก = สองบรรทัดที่ 14 px (data-lines="2")
// วัดจาก Prompt-SemiBold ทุกชื่อ 319 ชื่อ (25 ธ.ค.): ร้านยาและร้านบรอนพอดีบรรทัดเดียวทุกชื่อ · ร้านโทบี้ (การ์ด 4 คอลัมน์ กล่อง 121 px)
// 14 ชื่อยาวเกินแม้ 14 px บีบสุด (ยาวสุด "กางเกงลาดตระเวนรวงทอง" 154 px) → สองบรรทัด

/** ตัวอักษรเล็กสุดของชื่อที่ลดขนาด */
export const NAME_MIN_PX = 14;
/** ระยะตัวอักษรแคบสุด (ลบ = บีบ) หลังลดถึง NAME_MIN_PX แล้วยังเกิน */
export const NAME_MIN_LETTER_PX = -0.5;
/** ลดทีละ: ขนาดตัว 0.25 px · ระยะตัวอักษร 0.05 px */
const PX_STEP = 0.25;
const LETTER_STEP = 0.05;

export interface NameFit {
  px: number;
  letter: number;
}

/**
 * ขนาดที่ทำให้ข้อความกว้าง width (วัดที่ขนาด base ระยะตัวอักษร 0) ลงกล่องกว้าง room ·
 * chars = จำนวนตัวที่มีระยะตัวอักษร · พอดีอยู่แล้วคืน undefined
 */
export function fitName(width: number, room: number, base: number, chars: number): NameFit | undefined {
  if (!(width > room) || room <= 0 || base <= 0) return undefined;
  const px = Math.min(base, Math.max(NAME_MIN_PX, Math.floor(((base * room) / width) / PX_STEP) * PX_STEP));
  const at = (width * px) / base;
  if (at <= room) return { px, letter: 0 };
  const letter = Math.max(NAME_MIN_LETTER_PX, Math.floor((room - at) / Math.max(1, chars) / LETTER_STEP) * LETTER_STEP);
  return { px, letter: Math.round(letter * 100) / 100 };
}

/** จำนวนตัว (กลุ่มตัวอักษรที่แสดงเป็นหนึ่ง: พยัญชนะ + สระบน/ล่าง/วรรณยุกต์ = 1) */
export function nameChars(text: string): number {
  const Seg = (Intl as { Segmenter?: new (l: string, o: { granularity: "grapheme" }) => { segment(t: string): Iterable<unknown> } }).Segmenter;
  return Seg ? [...new Seg("th", { granularity: "grapheme" }).segment(text)].length : [...text].length;
}

/** กล่องชื่อที่วัดได้ (ส่วนที่ fitNames ใช้ · เทสต์ส่งของปลอมได้) */
export interface NameBox {
  readonly clientWidth: number;
  readonly scrollWidth: number;
  readonly textContent: string | null;
  readonly style: { setProperty(name: string, value: string): void; removeProperty(name: string): string };
  readonly dataset: DOMStringMap;
}

type ReadStyle = (el: NameBox) => { fontSize: string; letterSpacing: string };

/**
 * ปรับชื่อทุกกล่องใน boxes ที่ยาวเกิน (scrollWidth > clientWidth) · อ่านทุกกล่องก่อนแล้วค่อยเขียน (จัดหน้าใหม่รอบละครั้ง) ·
 * ตรวจซ้ำสูงสุด 4 รอบ: ข้อความไม่ได้กว้างตามขนาดตัวตรงเป๊ะ · ยังเกินที่ขนาดเล็กสุด = สองบรรทัด 14 px (CSS ของร้านวาง
 * สองบรรทัดและย่อไอคอนตาม data-lines) · กล่องที่ยังไม่ได้วาด (กว้าง 0) ข้าม: เรียกใหม่ตอนหน้าต่างขึ้นจอ ·
 * คืนจำนวนชื่อที่ยังอ่านไม่ครบหลังสุด (ควรเป็น 0)
 */
export function fitNames(boxes: readonly NameBox[], read: ReadStyle = (el) => getComputedStyle(el as unknown as Element)): number {
  const stuck: NameBox[] = [];
  let todo = boxes.filter((b) => b.clientWidth > 0 && b.dataset.lines !== "2");
  for (let round = 0; round < 4 && todo.length > 0; round++) {
    const reads = todo.map((b) => {
      const s = read(b);
      return { b, room: b.clientWidth, width: b.scrollWidth, px: parseFloat(s.fontSize), letter: parseFloat(s.letterSpacing) || 0 };
    });
    const next: NameBox[] = [];
    for (const r of reads) {
      if (r.width <= r.room) continue;
      let fit: NameFit | undefined;
      if (round === 0 && r.letter === 0) fit = fitName(r.width, r.room, r.px, nameChars(r.b.textContent ?? ""));
      else if (r.px - PX_STEP >= NAME_MIN_PX) fit = { px: r.px - PX_STEP, letter: r.letter };
      else if (r.letter - LETTER_STEP >= NAME_MIN_LETTER_PX - 1e-9) fit = { px: r.px, letter: Math.round((r.letter - LETTER_STEP) * 100) / 100 };
      if (!fit || (fit.px === r.px && fit.letter === r.letter)) {
        stuck.push(r.b);
        continue;
      }
      r.b.style.setProperty("font-size", `${fit.px}px`);
      if (fit.letter) r.b.style.setProperty("letter-spacing", `${fit.letter}px`);
      else r.b.style.removeProperty("letter-spacing");
      r.b.dataset.fit = `${fit.px}/${fit.letter}`;
      next.push(r.b);
    }
    todo = next;
  }
  const wrap = [...stuck, ...todo.filter((b) => b.scrollWidth > b.clientWidth)];
  for (const b of wrap) {
    b.style.setProperty("font-size", `${NAME_MIN_PX}px`);
    b.style.removeProperty("letter-spacing");
    b.dataset.lines = "2";
    b.dataset.fit = `${NAME_MIN_PX}/0/2`;
  }
  return wrap.filter((b) => b.scrollWidth > b.clientWidth).length;
}
