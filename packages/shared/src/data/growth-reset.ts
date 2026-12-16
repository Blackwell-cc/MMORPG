// (G4.8 แชมป์ 17 ธ.ค. 2026) กติการีเซ็ตแต้มสเตตัสและสกิล · ตัดสินที่ rules/growth.ts decideReset · เซิร์ฟเวอร์บันทึกใน growth_resets
//
// ที่เจ้าของรับแล้ว (docs/design/03-2-growth-path.md "รีเซ็ตแต้ม"):
//   - มี "ตั๋วรีเซ็ต" ขายในร้านเติมเงิน และได้จากภารกิจหรืออีเวนต์ · ใช้ได้ทั้งแต้มสเตตัสและแต้มสกิล
// ที่ยังเป็นข้อเสนอ (ค่าเป็น null หรือว่าง ห้ามเดา · enabled = false จนเจ้าของรับ):
//   - รีเซ็ตฟรีถึงเลเวลไหน (เอกสาร 3.2 เสนอ 50 · เดโม V50 ของ Codex ใช้ 30) → freeBelowLevel
//   - รหัสตั๋วในเกม (ยังไม่มีในตารางไอเทม) → ticketItemId
//   - ตั๋ว 1 ใบรีเซ็ตทั้งสองอย่างพร้อมกัน หรือเลือกทีละอย่าง → scopes
//   - ค่าบริการช่วงฟรี ชื่อ NPC และฟรีครั้งเดียวตอนขึ้นคลาส 3 / หลังจุติ → ยังไม่มีในกลไกนี้ (ต้องเพิ่มเมื่อเจ้าของรับ)
// รีเซ็ตคืนเฉพาะแต้มที่ผู้เล่นลงเอง: สเตตัสกลับเป็นค่าเริ่มต้นในตาราง · สกิลกลับเป็นระดับเริ่มต้น (startRank ฟรี) ไม่ใช่ 0

/** สเตตัสอย่างเดียว · สกิลอย่างเดียว · ทั้งสองอย่างในคำขอเดียว */
export type GrowthResetScope = "stats" | "skills" | "all";
export const GROWTH_RESET_SCOPES: readonly GrowthResetScope[] = ["stats", "skills", "all"];

export interface GrowthResetRules {
  /** false = ห้องตอบ "disabled" ทุกคำขอ ไม่แตะเซฟ */
  enabled: boolean;
  /** เลเวลตัวละครต่ำกว่านี้รีเซ็ตฟรี · null = ไม่มีช่วงฟรี (ยังรอเจ้าของ) */
  freeBelowLevel: number | null;
  /** ไอเทมที่ใช้ 1 ชิ้นต่อการรีเซ็ตนอกช่วงฟรี · null = ยังไม่มีตั๋ว (ยังรอเจ้าของ) */
  ticketItemId: string | null;
  /** ขอบเขตที่เปิดให้ขอ · ว่าง = ยังไม่เปิดสักแบบ */
  scopes: readonly GrowthResetScope[];
}

/** ค่าจริงในเกม: ปิดไว้จนเจ้าของรับกติกา (คำถามอยู่ในรายงาน G4.8 บนกระดาน) */
export const GROWTH_RESET: GrowthResetRules = {
  enabled: false,
  freeBelowLevel: null,
  ticketItemId: null,
  scopes: [],
};
