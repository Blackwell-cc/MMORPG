import { MONSTER_TYPES, type MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { TOWN_DUMMY } from "@upclass/shared/data/town-dummy.ts";
import { levelGapColor } from "../../logic/level-color.ts";

type Element = NonNullable<MonsterTypeDef["element"]>;
export const elementArt = {
  water: new URL("../../../../../data/Monster/meadow-levels/elements/water.svg", import.meta.url).href,
  plant: new URL("../../../../../data/Monster/meadow-levels/elements/plant.svg", import.meta.url).href,
  earth: new URL("../../../../../data/Monster/meadow-levels/elements/earth.svg", import.meta.url).href,
  wind: new URL("../../../../../data/Monster/meadow-levels/elements/wind.svg", import.meta.url).href,
  normal: new URL("../../../../../data/Monster/meadow-levels/elements/normal.svg", import.meta.url).href,
  fire: new URL("../../../../../data/Monster/meadow-levels/elements/fire.svg", import.meta.url).href,
} satisfies Record<Element, string>;
const images = new Map<Element, HTMLImageElement>();

/** (G6.77) level = เลเวลจริงของตัวนั้นจากเซิร์ฟเวอร์ (จุดเควสหลักตั้งต่างจากเลเวลของชนิด) · ไม่มี = เลเวลของชนิด */
export function monsterCaption(typeId: string, actual?: number): string {
  const def = MONSTER_TYPES[typeId];
  if (!def) return typeId === TOWN_DUMMY.typeId ? TOWN_DUMMY.name : "";
  const lv = actual || def.level;
  const level = lv ? `Lv. ${lv}` : "";
  return [level, def.name].filter(Boolean).join("  ");
}

/** (G15.40) ป้ายสั้นของมอนในฝูงที่ป้ายเต็มจะทับตัวอื่น: "Lv. N" · ไม่มีเลเวล = "" (ใช้ป้ายเต็มแทน) */
export function monsterLevelCaption(typeId: string, actual?: number): string {
  const lv = actual || MONSTER_TYPES[typeId]?.level;
  return lv ? `Lv. ${lv}` : "";
}

/** (G15.38) เลเวลตัวเรา · ฉากตั้งทุกเฟรมจากสถานะห้อง (เลเวลอัป = ป้ายเปลี่ยนสีเฟรมถัดไป) */
let selfLevel: number | undefined;
export function setMonsterLabelLevel(level: number | undefined): void {
  selfLevel = level;
}

/** (G15.38 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) สีชื่อบนป้ายมอนตามเลเวลที่ห่างจากเรา (logic/level-color.ts ที่เดียวกับกรอบมอน) */
export function monsterNameColor(typeId: string, actual?: number): string {
  return levelGapColor(actual || MONSTER_TYPES[typeId]?.level, selfLevel);
}

/** Shared with the classic minimap. Decode each approved medal only once. */
export function drawElement(ctx: CanvasRenderingContext2D, typeId: string, x: number, y: number, diameter: number): boolean {
  const kind = MONSTER_TYPES[typeId]?.element ?? "normal";
  let image = images.get(kind);
  if (!image) {
    image = new Image();
    image.src = elementArt[kind];
    images.set(kind, image);
  }
  if (!image.complete || !image.naturalWidth) return false;
  ctx.drawImage(image, x - diameter / 2, y - diameter / 2, diameter, diameter);
  return true;
}
