import { KNIFE_MOVES } from "../data/assassin.ts";
// (G3.5 แชมป์ 25 ธ.ค.) ธาตุชนะทาง/แพ้ทาง ชุดแรก 6 ธาตุ ตาม docs/design/03-3-combat-elements.md
// และ data/Monster/standard/elements-v1.json (เทสต์ตรวจว่าตรงกัน) · เซิร์ฟเวอร์คูณครั้งเดียวต่อการโดน ไคลเอนต์อ่านตารางเดียวกันไว้บอกผู้เล่น
// ค่าทดลองตามที่เจ้าของอนุมัติขั้น 3.3: ได้เปรียบ ×1.5 · ปกติ ×1 · เสียเปรียบ ×0.75 · ไม่มี "ตีไม่เข้า"

/** ธาตุของมอนในชุดแรก (ตรงกับ MonsterTypeDef.element) */
export type Element = "normal" | "fire" | "water" | "plant" | "earth" | "wind";
/** ธาตุของการตี: ชุดแรก + ธาตุสกิล Mage ที่ยังไม่อยู่ในตาราง (ตีได้ ×1 ทุกตัว) */
export type AttackElement = Element | "ice" | "lightning" | "spirit" | "poison" | "dark";
export type ElementEdge = "strong" | "normal" | "weak";

export const ELEMENTS: readonly Element[] = ["normal", "fire", "water", "plant", "earth", "wind"];
export const ELEMENT_EDGE_MULTIPLIER: Readonly<Record<ElementEdge, number>> = { strong: 1.5, normal: 1, weak: 0.75 };

/** แถว = ธาตุที่ตี · คอลัมน์ = ธาตุของมอน · ลำดับตาม ELEMENTS */
export const ELEMENT_TABLE: Readonly<Record<Element, readonly number[]>> = {
  normal: [1, 1, 1, 1, 1, 1],
  fire: [1, 0.75, 0.75, 1.5, 1, 1],
  water: [1, 1.5, 0.75, 0.75, 1.5, 1],
  plant: [1, 0.75, 1.5, 0.75, 1.5, 0.75],
  earth: [1, 1.5, 1, 0.75, 0.75, 1.5],
  wind: [1, 1, 1, 1.5, 0.75, 0.75],
};

export const ELEMENT_NAME: Readonly<Record<AttackElement, string>> = {
  normal: "ธรรมดา", fire: "ไฟ", water: "น้ำ", plant: "พืช", earth: "ดิน", wind: "ลม",
  ice: "น้ำแข็ง", lightning: "สายฟ้า", spirit: "วิญญาณ", poison: "พิษ", dark: "ความมืด",
};

const isElement = (e: unknown): e is Element => typeof e === "string" && (ELEMENTS as readonly string[]).includes(e);

/** ตัวคูณดาเมจเมื่อตีด้วย attack ใส่มอนธาตุ defender · ธาตุที่ไม่อยู่ในตาราง = ×1 */
export function elementMultiplier(attack: AttackElement | undefined, defender: string | undefined): number {
  if (!isElement(attack) || !isElement(defender)) return 1;
  return ELEMENT_TABLE[attack][ELEMENTS.indexOf(defender)] ?? 1;
}

export function elementEdge(attack: AttackElement | undefined, defender: string | undefined): ElementEdge {
  const m = elementMultiplier(attack, defender);
  return m > 1 ? "strong" : m < 1 ? "weak" : "normal";
}

/** ธาตุที่ตีมอนธาตุนี้ได้แรง (×1.5) */
export function weakTo(defender: string | undefined): Element[] {
  return ELEMENTS.filter((a) => elementMultiplier(a, defender) > 1);
}

/** สาย Archer 3 สาย ตามกระดานสกิล (archer-skills.ts) · สกิลร่วม (sight mark quiver) และลูกธนูปกติ = ธรรมดา */
export const ARCHER_SKILL_ELEMENT: Readonly<Record<string, Element>> = {
  "archer.drakeFang": "wind", "archer.drakeSky": "wind", "archer.nightVolley": "wind", "archer.nightExecution": "wind", "archer.drakeFlare": "fire", "archer.drakeCataclysm": "fire", "archer.nightFlame": "fire", "archer.nightEclipse": "fire", "archer.drakeVine": "plant", "archer.drakeRoots": "plant", "archer.nightTrap": "plant", "archer.nightGarden": "plant",
  "archer.volley": "wind", "archer.pierce": "wind", "archer.wing": "wind", "archer.tempest": "wind",
  "archer.brand": "fire", "archer.rain": "fire", "archer.ember": "fire", "archer.burst": "fire",
  "archer.seed": "plant", "archer.thorns": "plant", "archer.dew": "plant", "archer.roots": "plant",
};

const MAGE_ELEMENT: Readonly<Record<string, AttackElement>> = {
  fire: "fire", ice: "ice", lightning: "lightning", earth: "earth", spirit: "spirit",
};

/**
 * ธาตุของการโดน 1 ครั้ง · Novice และ Warrior = ธรรมดาทุกท่า (ตัวเลขที่เจ้าของตกลงไว้ไม่ขยับ)
 * Archer = ธาตุสายของสกิล · Mage = ธาตุในรหัสสกิล mage541.<ธาตุ>.* · ตีปกติ = ธรรมดา
 * burst = ระเบิดเพลิงของ Archer ที่ติดมากับลูกธนูอื่น (ธาตุไฟเสมอ)
 */
export function attackElementOf(hit: { jobId: string | undefined; moveId: string; burst?: boolean }): AttackElement {
  const knife=KNIFE_MOVES.get(hit.moveId);
  if (knife) return knife.element;
  if (hit.jobId === "archer") return hit.burst ? "fire" : ARCHER_SKILL_ELEMENT[hit.moveId] ?? "normal";
  if (hit.jobId === "mage") {
    const m = /^mage541\.([a-z]+)\./.exec(hit.moveId);
    return (m && MAGE_ELEMENT[m[1]!]) ?? "normal";
  }
  return "normal";
}
