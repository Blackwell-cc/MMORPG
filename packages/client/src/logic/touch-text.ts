// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) คำแนะนำบนจอสัมผัส: คีย์บอร์ดและเมาส์ -> นิ้วแตะ
// จอคอมไม่ถูกแตะ: ค่าใน TH เปลี่ยนเฉพาะเมื่อ initTouchUi() เรียก applyTouchText()
import { TH } from "./text-th.ts";
import { touchMode } from "./touch-mode.ts";

const WORDS: ReadonlyArray<readonly [RegExp, string]> = [
  [/กด E คุยกับครู/g, "แตะครูเพื่อคุย: "],
  [/กด E คุยกับ(\S+?)เพื่อ/g, "แตะ$1เพื่อคุยและ"],
  [/กด E คุยกับ/g, "แตะเพื่อคุยกับ"],
  [/กด C เปิดหน้าตัวละคร/g, "แตะ เมนู แล้วเปิดหน้าตัวละคร"],
  [/กด C แล้ว/g, "แตะ เมนู แล้วเปิดตัวละคร จากนั้น"],
  [/กด K เปิดหน้าต่างสกิล/g, "แตะ เมนู แล้วเปิดหน้าสกิล"],
  [/กด K ลากกลับมาได้/g, "เปิดหน้าสกิลแล้วแตะวางกลับได้"],
  // (G15.53) วางสกิลด้วยนิ้ว: แตะไอคอน แล้วแตะช่อง (ui/touch-slots.ts)
  [/ลากไอคอนที่เรียนแล้วไปวางช่องด้านล่างได้/g, "แตะไอคอน แล้วแตะช่องที่ต้องการ"],
  [/ลากไอคอนไปช่องด้านล่าง แล้วกดเลขช่อง/g, "แตะไอคอน แล้วแตะช่องที่ต้องการ"],
  [/ลากไอคอนไปช่องด้านล่างได้/g, "แตะไอคอน แล้วแตะช่องที่ต้องการ"],
  [/^พุ่งหลบด้วย Shift$/g, "พุ่งหลบด้วยปุ่มพุ่ง"],
  [/^Shift$/g, "ปุ่มพุ่ง"],
  [/^Ctrl\+Enter ส่ง · Esc ปิด$/g, ""],
  [/แล้วคลิกซ้ายที่/g, "แล้วแตะที่"],
  [/คลิกซ้ายที่/g, "แตะที่"],
  [/คลิกขวาที่/g, "แตะที่"],
  [/คลิก/g, "แตะ"],
];

/** ข้อความเดียวกันในคำของนิ้วแตะ (แยกไว้ให้ทดสอบได้) */
export function tapWordsOf(text: string): string {
  return WORDS.reduce((t, [from, to]) => t.replace(from, to), text);
}

/** จอคอม = ข้อความเดิม */
export function tapWords(text: string): string {
  return touchMode() ? tapWordsOf(text) : text;
}

type Loose = Record<string, unknown>;

/** เปลี่ยนคำคงที่ก่อนสร้างหน้าจอ */
export function applyTouchText(): void {
  const set = (group: object, values: Loose): void => void Object.assign(group as Loose, values);
  set(TH.town, { boardCloseHint: "แตะ × เพื่อปิด", escClose: "" });
  Object.assign(TH.d2.cartHint, { sell: "แตะของในกระเป๋าเพื่อเลือกขาย" });
  Object.assign(TH.d2.bagTip, { sell: "แตะของในกระเป๋าเพื่อเลือกขาย" });
  set(TH.d2, { menuTip: "กด ล็อกไอเทม แล้วแตะช่องเพื่อล็อกหรือปลดล็อก" });
  set(TH.v88, { escClose: "", equipTip: "แตะของเพื่อดู · แตะสองครั้งเพื่อสวมหรือถอด" });
  set(TH.storage, { tip: "แตะของเพื่อย้าย" });
  set(TH.storage.amount, { click: "แตะ =", halfKey: "", askKey: "" });
}
