// (G5.129 เจ้าของสั่ง 30 ธ.ค. 2026) สเตตัสของ Cleric: INT = แสงและฮีล · VIT = โล่ที่สร้าง (และเลือด เกราะ) · DEX = ร่ายไวและคูลดาวน์สั้น
// ตารางเหตุผลและตัวเลขก่อน/หลัง: coord/cleric-stats.md
export const CLERIC_STATS = {
  /** ดาเมจของ "100% MATK" ในสกิลแสง น้ำ ดิน ก่อนคูณพลังโจมตีเวท ÷ 10 (ตีธรรมดาของสายเวท = 93) */
  spellPower: 42,
  /** โล่รับได้ไม่เกินกี่ % ของ HP สูงสุดของผู้รับ: ฐาน + VIT ของผู้ร่ายที่เกิน 5 แต้มละเท่านี้ */
  wardCap: 20, wardCapPerVit: 1, wardCapMax: 40,
};

/** เพดานโล่ (% ของ HP สูงสุดของผู้รับ) · vit = ค่ารวมของผู้ร่าย (ฐาน อาชีพ แต้ม อุปกรณ์) */
export function wardCapPct(vit: number): number {
  const { wardCap, wardCapPerVit, wardCapMax } = CLERIC_STATS;
  return Math.min(wardCapMax, wardCap + Math.max(0, Math.floor(vit) - 5) * wardCapPerVit);
}
