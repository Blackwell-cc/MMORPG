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

export function skillArt(id: string): string | undefined {
  const def = SKILL_BY_ID.get(id);
  return def && `${artRoot}v109/skill-${def.codexId}.png`;
}
