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
 * (G5.82 · G5.83) ไอคอนสกิล Novice ของตัวเอง 256×256 ไม่ใช้ร่วมกับ Warrior · สร้างด้วย tools/novice-fx/icons.mjs
 * จุดเดียวที่ต้องแก้เมื่อเปลี่ยนภาพ (หน้าต่างสกิล ออโต้ แถบลัด อ่านจาก skillArt): วางไฟล์ใน public/art/ แล้วเปลี่ยนค่าขวามือ
 */
export const NOVICE_ICONS: Readonly<Record<string, string>> = {
  "novice.slash": "novice-skills/slash.webp", // ดาบสั้นกับเสี้ยวใบไม้
  "novice.push": "novice-skills/push.webp", // โล่ไม้ดันไปข้างหน้า
  "novice.breath": "novice-skills/breath.webp", // ลมหายใจเขียว
  "novice.vigor": "novice-skills/vigor.webp", // กำปั้นกับประกายอุ่น
  "novice.body": "novice-skills/body.webp", // หัวใจบนวงปีไม้
  "novice.calm": "novice-skills/calm.webp", // หยดมานานิ่ง
};

export function skillArt(id: string): string | undefined {
  const novice = NOVICE_ICONS[id];
  if (novice) return artRoot + novice;
  const def = SKILL_BY_ID.get(id);
  return def && `${artRoot}v109/skill-${def.codexId}.png`;
}
