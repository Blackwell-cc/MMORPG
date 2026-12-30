// (G11.81 เจ้าของสั่ง 31 ธ.ค. 2026) บรรทัด [ชื่อกิลด์] เหนือ "Lv. N ชื่อ" บนป้ายผู้เล่น · ชื่อมาจากเซิร์ฟเวอร์เท่านั้น (PlayerView.guild)
// ตัวเลขเป็นหน่วยป้าย (พิกเซลจอ 1920 ก่อนย่อ) · ไม่มีกิลด์ = ป้ายเท่าเดิมทุกหน่วย

/** ความสูงป้ายเดิม: ขอบล่าง −132 ถึงขอบบน −170 */
export const PLATE_HEIGHT = 38;

export const GUILD_TAG = {
  /** ตัวบาง: ต้องมีไฟล์ Prompt-Light (art/hud/assets.ts) ไม่งั้นเบราว์เซอร์ใช้ตัวหนากว่าแทน */
  weight: 300,
  size: 16,
  stroke: 3,
  /** ครีมขาว อ่อนกว่าสีชื่อ (#fffaf0) เล็กน้อย */
  colour: "#f1e6cb",
  /** ห่างจากกลางบรรทัดชื่อ: สระล่างของบรรทัดนี้ (9.6) และวรรณยุกต์ของชื่อ (8.6) รวมขอบเข้มแล้วไม่ชนกัน */
  rise: 22,
} as const;

export function guildTagText(guild: string): string {
  return guild ? `[${guild}]` : "";
}

/** ความสูงป้ายจากขอบล่าง (−132) ถึงขอบบน */
export function plateHeight(guild: string): number {
  return PLATE_HEIGHT + (guild ? GUILD_TAG.rise : 0);
}
