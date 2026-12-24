import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";

// G4.11 · V109 เฉพาะภาพที่อนุมัติและมีรหัสเกม (ตรวจคู่ gameId/codexId กับ manifest ใน test)
const artRoot = `${import.meta.env?.BASE_URL ?? "/"}art/`;
export const skillLock = `${artRoot}v95/lock.png`;
export const skillChrome = [
  "skill-node", "skill-node-ready", "skill-node-locked", "skill-points",
  "icon-skill-point", "icon-mp", "icon-cooldown", "icon-cast",
] as const;
export const combatIcons = ["stat-atk", "stat-def", "stat-matk", "stat-hit", "stat-crit", "stat-aspd", "stat-maxhp"] as const;
export const statChrome = ["stat-btn", "stat-btn-off", "btn-primary", "btn-secondary", ...combatIcons] as const;

export function v109Art(key: (typeof skillChrome)[number] | (typeof statChrome)[number]): string {
  return `${artRoot}v109/${key}.png`;
}

/**
 * (G5.82) ไอคอนสกิล Novice · จุดเดียวที่ต้องแก้เมื่อภาพใหม่ของ Codex มา (G5.83 · coord/art-request-2026-12-25.md)
 * ระหว่างรอใช้ไอคอน Warrior ตามตารางในคำขอภาพ · ภาพใหม่มาแล้ว: วางไฟล์ใน public/art/ แล้วเปลี่ยนค่าขวามือ เช่น "novice/novice-slash.png"
 */
export const NOVICE_ICONS: Readonly<Record<string, string>> = {
  "novice.slash": "v109/skill-sweep.png", // ระหว่างรอ: ดาบกวาด
  "novice.push": "v109/skill-bash.png", // ระหว่างรอ: กระแทกโล่
  "novice.breath": "v109/skill-breather.png", // ระหว่างรอ: พักหายใจ
  "novice.vigor": "v109/skill-edge.png", // ระหว่างรอ: คมสายฟ้า
  "novice.body": "v109/skill-heart.png", // ระหว่างรอ: หัวใจเหล็ก
  "novice.calm": "v109/skill-steadfast.png", // ระหว่างรอ: ตั้งหลัก
};

export function skillArt(id: string): string | undefined {
  const novice = NOVICE_ICONS[id];
  if (novice) return artRoot + novice;
  const def = SKILL_BY_ID.get(id);
  return def && `${artRoot}v109/skill-${def.codexId}.png`;
}
