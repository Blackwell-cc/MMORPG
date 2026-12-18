import { MONSTER_TYPES, type MonsterTypeDef } from "@upclass/shared/data/slime.ts";

type Element = NonNullable<MonsterTypeDef["element"]>;
const art = {
  water: { name: "น้ำ", url: new URL("../../../../../data/Monster/meadow-levels/elements/water.svg", import.meta.url).href },
  plant: { name: "พืช", url: new URL("../../../../../data/Monster/meadow-levels/elements/plant.svg", import.meta.url).href },
  earth: { name: "ดิน", url: new URL("../../../../../data/Monster/meadow-levels/elements/earth.svg", import.meta.url).href },
  wind: { name: "ลม", url: new URL("../../../../../data/Monster/meadow-levels/elements/wind.svg", import.meta.url).href },
  normal: { name: "ปกติ", url: new URL("../../../../../data/Monster/meadow-levels/elements/normal.svg", import.meta.url).href },
  fire: { name: "ไฟ", url: new URL("../../../../../data/Monster/meadow-levels/elements/fire.svg", import.meta.url).href },
} satisfies Record<Element, { name: string; url: string }>;
const images = new Map<Element, HTMLImageElement>();

export function monsterCaption(typeId: string, selected: boolean): string {
  const def = MONSTER_TYPES[typeId];
  if (!def) return "";
  const level = def.level ? `Lv. ${def.level}` : "";
  const element = art[def.element ?? "normal"].name;
  return [level, selected ? def.name : "", element].filter(Boolean).join("  ");
}

/** Shared with the classic minimap. Decode each approved medal only once. */
export function drawElement(ctx: CanvasRenderingContext2D, typeId: string, x: number, y: number, diameter: number): boolean {
  const kind = MONSTER_TYPES[typeId]?.element ?? "normal";
  let image = images.get(kind);
  if (!image) {
    image = new Image();
    image.src = art[kind].url;
    images.set(kind, image);
  }
  if (!image.complete || !image.naturalWidth) return false;
  ctx.drawImage(image, x - diameter / 2, y - diameter / 2, diameter, diameter);
  return true;
}
