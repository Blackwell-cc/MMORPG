// (G8.39 แชมป์ 26 ธ.ค. 2026) ช่องจำนวนที่คลิกแล้วพิมพ์ได้ ใช้ร่วมกันทุกร้าน (ซื้อยา สูตรยา ตะกร้าซื้อ ขาย ซื้อคืน)
// พิมพ์แล้วยอดเงินเปลี่ยนทันที · รับเฉพาะตัวเลข · ออกจากช่องหรือกด Enter = แก้ให้อยู่ใน 1 ถึงจำนวนที่ทำได้
// ปุ่มเกมไม่ทำงานระหว่างพิมพ์: หน้าต่างร้านกันไว้แล้ว (keepInside ใน shop-d2.ts)
import { qtyDigits, qtyOf } from "../logic/qty-text.ts";

export interface QtyInputOptions {
  /** ชื่อช่องในหน้าต่างเดียวกัน (วาดใหม่แล้วหาช่องเดิมเจอ) */
  key: string;
  className?: string;
  value: number;
  max: number;
  label: string;
  disabled?: boolean;
  /** จำนวนใหม่ (อยู่ใน 1..max แล้ว) · เรียกทุกครั้งที่พิมพ์ */
  set(n: number): void;
}

export function qtyInput(parent: HTMLElement, o: QtyInputOptions): HTMLInputElement {
  const input = document.createElement("input");
  input.className = o.className ?? "";
  input.type = "text";
  input.inputMode = "numeric";
  input.autocomplete = "off";
  input.maxLength = 8;
  input.value = String(o.value);
  input.disabled = o.disabled === true;
  input.dataset.qty = o.key;
  input.setAttribute("aria-label", o.label);
  let fresh = false;
  input.addEventListener("focus", () => (fresh = true));
  // คลิกครั้งแรก = เลือกเลขทั้งหมด พิมพ์ทับได้เลย
  input.addEventListener("click", () => {
    if (fresh) input.select();
    fresh = false;
  });
  input.addEventListener("input", () => {
    const text = qtyDigits(input.value);
    if (text !== input.value) input.value = text;
    o.set(qtyOf(text, o.max));
  });
  input.addEventListener("blur", () => (input.value = String(qtyOf(input.value, o.max))));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      input.blur();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const n = qtyOf(String(qtyOf(input.value, o.max) + (e.key === "ArrowUp" ? 1 : -1)), o.max);
      input.value = String(n);
      o.set(n);
    }
  });
  parent.append(input);
  return input;
}

/** วาดส่วนที่มีช่องจำนวนใหม่ โดยคนที่กำลังพิมพ์อยู่ยังพิมพ์ต่อได้ (เลขที่ค้างและตำแหน่งเคอร์เซอร์เดิม) */
export function keepTyping(root: HTMLElement, draw: () => void): void {
  const at = document.activeElement;
  const key = at instanceof HTMLInputElement && root.contains(at) ? at.dataset.qty : undefined;
  if (key === undefined) return draw();
  const { value, selectionStart, selectionEnd } = at as HTMLInputElement;
  draw();
  const next = [...root.querySelectorAll<HTMLInputElement>("input[data-qty]")].find((i) => i.dataset.qty === key);
  if (!next || next.disabled || next === document.activeElement) return;
  next.value = value;
  next.focus({ preventScroll: true });
  next.setSelectionRange(selectionStart, selectionEnd);
}
