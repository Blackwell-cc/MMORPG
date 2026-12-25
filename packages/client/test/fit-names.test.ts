// (G15.48) ชื่อของในการ์ดร้านยาวเกินกล่อง: ลดตัวอักษรเฉพาะชื่อนั้น ไม่ต่ำกว่า 14 px แล้วค่อยบีบระยะตัวอักษร
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fitName, fitNames, nameChars, NAME_MIN_LETTER_PX, NAME_MIN_PX, type NameBox } from "../src/ui/fit-names.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("G15.48 fitName: names that fit are left alone; long ones shrink to the size that fits, never below 14 px, then tighten letters", () => {
  assert.equal(NAME_MIN_PX, 14);
  assert.equal(fitName(117, 121, 15, 14), undefined, "พออยู่แล้ว");
  assert.equal(fitName(121, 121, 15, 14), undefined, "พอดีเป๊ะ");
  // เกินนิดเดียว: ลดตัวพอ ไม่ต้องบีบ (15 × 121/125 = 14.52 → 14.5)
  assert.deepEqual(fitName(125, 121, 15, 14), { px: 14.5, letter: 0 });
  // ร้านโทบี้ (sweep 25 ธ.ค.): "ยาฟื้นพลังขวดกลาง" 131 px ที่ 15 px ในกล่อง 121 px → 14 px ยังเกิน ~1.3 px → บีบระยะตัวอักษร
  const f = fitName(131, 121, 15, 14)!;
  assert.equal(f.px, 14);
  assert.ok(f.letter < 0 && f.letter >= NAME_MIN_LETTER_PX, String(f.letter));
  assert.ok((131 * 14) / 15 + f.letter * 14 <= 121, "พอดีกล่อง");
  // ยาวเกินทุกทาง: 14 px และบีบสุดที่ −0.5 (ยังเหลือ … ให้ e2e จับได้)
  assert.deepEqual(fitName(200, 121, 15, 14), { px: 14, letter: NAME_MIN_LETTER_PX });
  // ขนาดตั้งต้นเล็กกว่า 14 อยู่แล้วไม่ขยาย
  assert.equal(fitName(130, 121, 13, 14)!.px, 13);
});

test("G15.48 nameChars: a Thai consonant with its marks above and below counts once", () => {
  assert.equal(nameChars("ยาฟื้นพลังขวดกลาง"), 14);
  assert.equal(nameChars("กางเกงนักเดินทาง"), 14);
  assert.equal(nameChars("Potion"), 6);
});

/** กล่องปลอม: ข้อความกว้างตามขนาดตัวเกือบเป็นเส้นตรง (เผื่อ 1.5% ให้ต้องตรวจซ้ำ) + ระยะตัวอักษร × จำนวนตัว ·
 *  data-lines="2" = ตัดสองบรรทัด (บรรทัดยาวสุดราวครึ่งหนึ่ง) */
function box(text: string, width15: number, room: number) {
  const style = new Map<string, string>();
  const b: NameBox & { px(): number; letter(): number } = {
    textContent: text,
    clientWidth: room,
    get scrollWidth() {
      const px = this.px();
      const w = Math.ceil(width15 * (px / 15) * (px < 15 ? 1.015 : 1) + this.letter() * nameChars(text));
      return this.dataset.lines === "2" ? Math.max(Math.ceil(w * 0.55), Math.min(w, room)) : w;
    },
    style: {
      setProperty: (k: string, v: string) => void style.set(k, v),
      removeProperty: (k: string) => {
        const v = style.get(k) ?? "";
        style.delete(k);
        return v;
      },
    },
    dataset: {},
    px: () => parseFloat(style.get("font-size") ?? "15"),
    letter: () => parseFloat(style.get("letter-spacing") ?? "0"),
  };
  return b;
}
const read = (b: NameBox) => {
  const x = b as ReturnType<typeof box>;
  return { fontSize: `${x.px()}px`, letterSpacing: x.letter() ? `${x.letter()}px` : "normal" };
};

test("G15.48 fitNames: only overflowing names change, every one ends readable in full (one line, else two at 14 px), unlaid boxes wait", () => {
  const short = box("ดาบนักเดินทาง", 100, 121);
  const mid = box("ยาฟื้นพลังขวดกลาง", 131, 121);
  const mana = box("ยาฟื้นมานาขวดกลาง", 132, 121);
  const hidden = box("ยาฟื้นมานาขวดกลาง", 132, 0);
  // ยาวสุดในเกม (ร้านโทบี้ กล่อง 121): ~165 px ที่ 15 px → 14 px บีบสุดยังเกิน → สองบรรทัด
  const pants = box("กางเกงลาดตระเวนรวงทอง", 176, 121);
  const left = fitNames([short, mid, mana, hidden, pants], read);
  assert.equal(left, 0, "ทุกชื่ออ่านได้ครบ");
  assert.equal(short.dataset.fit, undefined, "ชื่อที่พอไม่แตะ");
  assert.equal(short.px(), 15);
  for (const b of [mid, mana]) {
    assert.ok(b.scrollWidth <= b.clientWidth, `${b.textContent} ${b.scrollWidth} > ${b.clientWidth}`);
    assert.ok(b.px() >= NAME_MIN_PX && b.letter() >= NAME_MIN_LETTER_PX, `${b.px()} / ${b.letter()}`);
  }
  assert.equal(hidden.dataset.fit, undefined, "กล่องที่ยังไม่ได้วาด (กว้าง 0) ข้าม");
  for (const b of [short, mid, mana]) assert.equal(b.dataset.lines, undefined, `${b.textContent} บรรทัดเดียว`);
  assert.equal(pants.dataset.lines, "2", "ยาวเกินแม้บีบสุด: สองบรรทัด");
  assert.deepEqual([pants.px(), pants.letter()], [NAME_MIN_PX, 0], "สองบรรทัด: 14 px ระยะตัวอักษรปกติ");
  assert.ok(pants.scrollWidth <= pants.clientWidth);
  // สองบรรทัดยังเกิน (ชื่อยาวผิดปกติ) นับเป็นที่เหลือ ให้ e2e จับได้
  assert.equal(fitNames([box("ก".repeat(60), 500, 121)], read), 1);
  // เรียกซ้ำ (กล่องได้ขนาด / ฟอนต์โหลดเสร็จ) ไม่ลดต่ออีก
  const before = [mid.px(), mid.letter()];
  fitNames([mid], read);
  assert.deepEqual([mid.px(), mid.letter()], before);
});

test("G15.48 shop: card names are fitted after every catalog render, when the list first gets a size, and after fonts load", () => {
  const shop = src("ui/shop-d2.ts");
  assert.match(shop, /this\.fitCardNames\(\);\s*this\.renderDetail\(preview \? list : all\);/, "ท้าย renderCatalog");
  assert.match(shop, /new ResizeObserver\(\(\) => this\.fitCardNames\(\)\);\s*this\.nameFit\.observe\(this\.el\.catalog\);/);
  assert.match(shop, /document\.fonts\?\.ready\.then\(\(\) => this\.fitCardNames\(\)\)/);
  assert.match(shop, /fitNames\(\[\.\.\.this\.el\.catalog\.querySelectorAll<HTMLElement>\("\.d2-card-name"\)\]\)/);
  assert.match(shop, /this\.nameFit\?\.disconnect\(\);/);
  // สองบรรทัดเฉพาะการ์ด 4 คอลัมน์ ไอคอนย่อให้ที่ · ราคาไม่ขยับ
  assert.match(shop, /\.d2-shop:not\(\.bron,\.prim\) \.d2-card-name\[data-lines="2"\]\{top:40px;line-height:17px;white-space:normal/);
  assert.match(shop, /\.d2-shop:not\(\.bron,\.prim\) \.d2-card:has\(>\.d2-card-name\[data-lines="2"\]\)>\.d2-card-ico\{transform:scale\(\.67\)/);
  assert.ok(40 + 2 * 17 <= 75, "สองบรรทัดจบก่อนบรรทัดราคา (top 75)");
});
