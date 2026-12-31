// (G5.86 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) คำอธิบายสกิลมือใหม่แบบเกม MMORPG: เล่าว่าเป็นท่าอะไร แล้วบอกรายละเอียดจริง
// ไฟล์นี้เขียนเฉพาะคำ · ตัวเลขทุกตัว (ดาเมจ เปอร์เซ็นต์ มานา คูลดาวน์ ระยะ) อ่านจากตารางและฟังก์ชันที่เซิร์ฟเวอร์ใช้ตัดสิน ห้ามพิมพ์ซ้ำที่นี่
// หน้าต่างสกิล (K) ใช้ noviceLore / noviceFacts / noviceLevelText · ชี้ช่องบนแถบลัดใช้ noviceTip

import { getMove } from "@upclass/shared/data/moves.ts";
import { moveForClass, NOVICE_SKILL_BOOK, noviceSkillDamage } from "@upclass/shared/data/novice-skills.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { noviceEffectText } from "./novice-tree.ts";

const FRONT = "ศัตรูที่อยู่ใกล้กันด้านหน้า";
const WORDS: Readonly<Record<string, { lore: string; type: string; target: string; extra?: string }>> = {
  "novice.slash": {
    lore: "เหวี่ยงดาบสั้นสุดแรงเป็นวงกว้าง ฟันกวาดศัตรูที่รวมกันอยู่ตรงหน้า ท่าแรกที่นักผจญภัยทุกคนฝึกจนคล่องมือ",
    type: "กดใช้ · โจมตีกายภาพ", target: FRONT,
  },
  "novice.push": {
    lore: "ก้าวพุ่งเข้าไปดันโล่กระแทกศัตรูตรงหน้าจนถอยและยืนชะงัก สร้างจังหวะให้ตั้งหลักหรือฟันซ้ำ",
    type: "กดใช้ · โจมตีกายภาพ", target: FRONT, extra: "ผลักถอย ชะงัก",
  },
  "novice.breath": {
    lore: "สูดลมหายใจลึก รับพลังสดชื่นของผืนป่ามาสมานแผล ฟื้นเลือดให้ตัวเองทันทีโดยไม่ต้องหยุดท่าที่ทำอยู่",
    type: "กดใช้ · ฟื้นฟู", target: "ตัวเอง",
  },
  "novice.vigor": {
    lore: "ไฟในใจของนักผจญภัยหน้าใหม่ส่งแรงลงทุกคมดาบ การโจมตีธรรมดาจึงแรงขึ้นตลอดเวลา",
    type: "ติดตัว · ทำงานเอง", target: "ตัวเอง · เฉพาะการโจมตีธรรมดา",
  },
  "novice.body": {
    lore: "ร่างกายที่ฝึกมาอย่างหนักทนทานกว่าใคร HP สูงสุดเพิ่มขึ้น ยืนสู้กับมอนสเตอร์ได้นานขึ้น",
    type: "ติดตัว · ทำงานเอง", target: "ตัวเอง",
  },
  "novice.calm": {
    lore: "ใจที่สงบนิ่งเหมือนผิวน้ำยามเช้า ช่วยให้มานาไหลกลับคืนมาไวขึ้น ทั้งตอนสู้และตอนพัก",
    type: "ติดตัว · ทำงานเอง", target: "ตัวเอง",
  },
};

/** เล่าว่าเป็นท่าอะไร (หนึ่งถึงสองประโยค ไม่มีตัวเลข) */
export function noviceLore(id: string): string {
  return WORDS[id]?.lore ?? "";
}

/** ประเภท และเป้าหมายกับระยะ (ระยะจากตารางท่าที่เซิร์ฟเวอร์ใช้ตรวจโดน) */
export function noviceFacts(id: string): { type: string; target: string } | undefined {
  const w = WORDS[id];
  if (!w) return undefined;
  const move = NOVICE_SKILL_BOOK.get(id)?.move;
  const reach = move ? moveForClass(getMove(move), true)?.beats[0]?.reach : undefined;
  return { type: w.type, target: reach ? `${w.target} · ระยะ ${reach}` : w.target };
}

/** สิ่งที่ได้ที่ระดับนี้ (รายการ "โบนัสตามระดับ") */
export function noviceLevelText(id: string, level: number): string {
  const damage = noviceSkillDamage(id, level);
  if (damage === undefined) return noviceEffectText(id, level);
  const gain = level > 1 ? damage - (noviceSkillDamage(id, level - 1) ?? 0) : 0;
  const extra = WORDS[id]?.extra;
  return `ดาเมจพื้นฐาน ${damage}${gain ? ` (+${gain})` : ""}${extra ? ` · ${extra}` : ""}`;
}

/** ป้ายตอนชี้สกิลบนแถบลัด: ชื่อกับระดับ สรุปหนึ่งบรรทัด และดาเมจ มานา คูลดาวน์ · ไม่ใช่สกิลมือใหม่ = undefined */
export function noviceTip(id: string, rank: number): { name: string; lines: string[] } | undefined {
  const s = NOVICE_SKILL_BOOK.get(id);
  if (!s) return undefined;
  const damage = noviceSkillDamage(id, Math.max(1, rank));
  const numbers = [
    ...(damage === undefined ? [] : [`ดาเมจพื้นฐาน ${damage}`]),
    ...(s.mpCost ? [`${skillMpCost(id, rank)} MP`] : []),
    ...(s.cooldownMs ? [`คูลดาวน์ ${Number((s.cooldownMs / 1000).toFixed(2))} วินาที`] : []),
  ];
  return { name: `${s.name} · ${rank > 0 ? `Lv. ${rank}` : "ยังไม่เรียน"}`, lines: [noviceEffectText(id, rank), numbers.join(" · ")].filter(Boolean) };
}
