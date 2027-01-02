// (G4.62 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) ข้อความของไอคอนบัฟ "พักในเมือง" · ตัวเลขจาก shared/rules/town-rest.ts ชุดเดียวกับเซิร์ฟเวอร์
import { restPerSecond, TOWN_REST } from "@upclass/shared/rules/town-rest.ts";

const fmt = (n: number): string => n.toLocaleString("en-US");

/** ไม่ได้อยู่ในเมืองหรือยังไม่รู้ค่า = ไม่มีไอคอน */
export function townRestTip(maxHp: number, maxMp: number): string | undefined {
  if (!(maxHp > 0) || !(maxMp > 0)) return undefined;
  const pct = TOWN_REST.pctPerSecond;
  return [
    "พักในเมือง",
    `ฟื้นเลือด +${pct}% ต่อวินาที (+${fmt(restPerSecond(maxHp))})`,
    `ฟื้นมานา +${pct}% ต่อวินาที (+${fmt(restPerSecond(maxMp))})`,
    "มีผลเฉพาะตอนอยู่ในเมือง",
  ].join("\n");
}
/** ตัวเลขมุมไอคอน */
export const townRestBadge = `${TOWN_REST.pctPerSecond}%`;
