// (G15.57 แชมป์ 29 ธ.ค. 2026) แถบซื้อขายล่างจอของร้านบนมือถือ: เลือกบรรทัดไหน จำนวนถัดไป · ไม่แตะ DOM
// ตะกร้าเดิม (logic/shop-cart.ts) ยังเป็นตัวจริง คำขอที่ส่งจึงเหมือนเดิมทุกอย่าง
import { remove, type Cart } from "./shop-cart.ts";

/** ปุ่ม +10: จาก 1 ไป 10 แล้ว 20 30 … (ซื้อทีละ 50–100 กดไม่กี่ครั้งได้เลขกลม) ไม่เกินที่ทำได้ */
export function plusTen(qty: number, max: number): number {
  return Math.max(1, Math.min(max, qty <= 1 ? 10 : qty + 10));
}

/** บรรทัดที่แถบแสดง: ชิ้นที่แตะล่าสุดถ้ายังอยู่ในตะกร้า ไม่งั้นบรรทัดท้ายสุด · ตะกร้าว่าง = ไม่มี */
export function barLine(cart: Cart, selected: string | undefined): string | undefined {
  if (selected !== undefined && cart.has(selected)) return selected;
  return [...cart.keys()].at(-1);
}

/** แท็บซื้อ: แตะสินค้าใหม่ = แทนชิ้นที่เลือกค้างไว้ (loose) · ชิ้นที่กดเก็บลงตะกร้าแล้วยังอยู่ */
export function dropLoose(cart: Cart, loose: string | undefined, picked: string): Map<string, number> {
  return loose === undefined || loose === picked ? new Map(cart) : remove(cart, loose);
}
