// หลอด MP เหนือหัวตัวเรา (ข้อเสนอ U8 รอเจ้าของยืนยัน) · ฟังก์ชันล้วน ทดสอบด้วย node ได้
// แสดงเฉพาะตัวเรา เพราะ S2C.growth ส่งมานาให้เจ้าของคนเดียว · ยังไม่ได้ growth = ไม่มีหลอด (ไม่ใช่หลอดเต็มปลอม)

export interface OwnMp {
  mp: number;
  maxMp: number;
}

/** สัดส่วนหลอด MP 0..1 หรือ undefined เมื่อไม่ควรวาด (ยังไม่รู้ / maxMp <= 0 / ค่าไม่ใช่ตัวเลข) */
export function overheadMpFraction(own: OwnMp | undefined): number | undefined {
  if (!own || !Number.isFinite(own.mp) || !Number.isFinite(own.maxMp) || own.maxMp <= 0) return undefined;
  return Math.min(1, Math.max(0, own.mp / own.maxMp));
}
