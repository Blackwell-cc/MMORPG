// (G14.17 แชมป์ 2 ม.ค. 2027 · เจ้าของแจ้งว่าเลือกจำนวนในตลาดไม่ได้) ตัวเลขที่พิมพ์ในตลาดโลก
// เดิมช่องถูกเขียนทับเป็น 1 ทันทีที่ลบเลขเดิม: พิมพ์ 5 กลายเป็น 15 · ตอนนี้ว่างระหว่างพิมพ์ได้ (0 = ยังไม่ครบ ปุ่มยืนยันยังกดไม่ได้)
// เซิร์ฟเวอร์ตรวจจำนวนและราคาซ้ำทุกครั้ง (server/persistence/market-ledger.ts)
import { marketTax } from "@upclass/shared/market.ts";

/** ข้อความในช่อง → จำนวนเต็ม 0 ถึง max · รับเลขไทยและตัวคั่นหลักพัน ตัดเศษทศนิยม */
export function typedNumber(raw: string, max: number): number {
  const whole = raw.replace(/[\u0e50-\u0e59]/g, (d) => String(d.charCodeAt(0) - 0x0e50)).split(".")[0]!;
  return Math.min(max, Number(whole.replace(/\D/g, "").slice(0, 15)) || 0);
}

export interface SaleSum { gross: number; tax: number; net: number; /** ยังลงขายไม่ได้เพราะอะไร */ why?: string }

/** สรุปยอดก่อนลงขาย (ยอดเดียวกับที่เซิร์ฟเวอร์คิดเมื่อขายหมด) */
export function saleSum(qty: number, unitPrice: number, slotsLeft: number): SaleSum {
  const gross = qty * unitPrice, tax = marketTax(gross);
  const why = slotsLeft <= 0 ? "ลงขายครบจำนวนแล้ว · ยกเลิกหรือรอขายก่อน" : !qty ? "ใส่จำนวนที่จะขาย" : !unitPrice ? "ใส่ราคาต่อชิ้น" : undefined;
  return { gross, tax, net: gross - tax, ...(why && { why }) };
}

/** ซื้อได้มากสุดกี่ชิ้นด้วยเหรียญที่มี */
export const affordable = (qty: number, unitPrice: number, wallet: number): number => Math.min(qty, Math.floor(wallet / unitPrice));
