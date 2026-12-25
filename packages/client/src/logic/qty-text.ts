// (G8.39 แชมป์ 26 ธ.ค. 2026) ตัวเลขที่พิมพ์ในช่องจำนวนของร้าน · ไม่แตะ DOM

/** เหลือเฉพาะตัวเลข (เลขไทยแปลงเป็นอารบิก) · ตัดเลขศูนย์นำหน้า ไม่เกิน 6 หลัก */
export function qtyDigits(raw: string): string {
  return raw.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50)).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 6);
}

/** จำนวนที่ใช้จริง: 1 ถึง max (ว่างหรือศูนย์ = 1) */
export function qtyOf(raw: string, max: number): number {
  return Math.max(1, Math.min(Math.max(1, Math.floor(max)), Number(qtyDigits(raw)) || 1));
}

/** ซื้อได้มากสุดกี่ชิ้น: ไม่เกิน room (ที่ร้านให้ต่อบรรทัด) และไม่เกินเงินที่เหลือหลังหักของอย่างอื่นในตะกร้า · ไม่รู้เงิน = ตาม room */
export function payable(room: number, price: number | undefined, funds: number | undefined): number {
  if (funds === undefined || !price) return room;
  return Math.max(1, Math.min(room, Math.floor(funds / price)));
}
