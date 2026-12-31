// (G4.50 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) มานาในหน้าสกิลทุกอาชีพ: ตอนนี้ → ระดับถัดไป · เลขจาก skillMpCost ตัวเดียวกับที่เซิร์ฟเวอร์หัก
import { skillOf } from "@upclass/shared/data/class-books.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";

/** "16 → 17 MP" · ระดับถัดไปเท่าเดิม ยังไม่เรียน หรือเต็มแล้ว = "16 MP" · ไม่ใช้มานา = "" */
export function skillManaText(id: string, rank: number): string {
  const now = skillMpCost(id, rank);
  if (!now) return "";
  const next = rank >= 1 && rank < (skillOf(id)?.maxRank ?? 0) ? skillMpCost(id, rank + 1) : now;
  return next === now ? `${now} MP` : `${now} → ${next} MP`;
}
