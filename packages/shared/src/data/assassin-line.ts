import { CLASS_PROFILES, type ClassProfile } from "./novice.ts";

/**
 * (G4.40 เจ้าของสั่ง 30 ธ.ค. 2026) ค่าพลังคลาส 2 และ 3 ของ Assassin เตรียมไว้ล่วงหน้า · ยังไม่เปิดให้เล่น ไม่มีจุดไหนในเกมใช้ตอนนี้
 * ชื่อและสายจากหน้าเส้นทางนักฆ่าของ Codex (client/src/ui/assassin-career.ts) · เลเวลที่เปลี่ยนคลาส 2 และ 3 รอเจ้าของตัดสิน (G5.11)
 * ทุกคลาสใช้สูตรเดียวกับคลาส 1: AGI +1 = พลังโจมตี +1 · เลขในตารางเป็นยอดรวมของคลาสนั้น (แทนของคลาส 1 ไม่บวกซ้อน)
 *   สายวายุ (Gale Dancer → Tempest Reaper): ตีไวสุด คริสูง หลบเก่ง เลือดน้อย
 *   สายพิษ (Shadow Fang → Venom Sovereign): เจาะเกราะด้วย DEX เลือดและป้องกันมากกว่า ความแรงรวมเท่ากัน
 */
export interface AssassinStep extends ClassProfile { from: string; tier: 2 | 3; open: false }
const base = CLASS_PROFILES.assassin;
const step = (from: string, tier: 2 | 3, own: Omit<ClassProfile, "main" | "masteryAtk" | "masteryDef" | "mpRegenPct">): AssassinStep => ({
  main: base.main, mpRegenPct: base.mpRegenPct, ...(base.masteryAtk ? { masteryAtk: base.masteryAtk } : {}),
  ...(base.masteryDef ? { masteryDef: base.masteryDef } : {}), ...own, from, tier, open: false,
});
export const ASSASSIN_LINE = {
  "gale-dancer": step("assassin", 2, { name: "Gale Dancer", bonus: { agi: 10, luk: 7 }, hp: 60, mp: 30, attackSpeed: 111, crit: 13, dodge: 11, dodgeCap: 35 }),
  "tempest-reaper": step("gale-dancer", 3, { name: "Tempest Reaper", bonus: { agi: 17, luk: 12 }, hp: 120, mp: 60, attackSpeed: 117, crit: 16, dodge: 13, dodgeCap: 40 }),
  "shadow-fang": step("assassin", 2, { name: "Shadow Fang", bonus: { agi: 10, dex: 8, vit: 4 }, hp: 110, mp: 40, attackSpeed: 107, crit: 13, dodge: 9, dodgeCap: 30 }),
  "venom-sovereign": step("shadow-fang", 3, { name: "Venom Sovereign", bonus: { agi: 18, dex: 14, vit: 8 }, hp: 220, mp: 80, attackSpeed: 110, crit: 15, dodge: 10, dodgeCap: 33 }),
} as const satisfies Record<string, AssassinStep>;
export type AssassinNext = keyof typeof ASSASSIN_LINE;
