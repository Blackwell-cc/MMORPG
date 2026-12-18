import { MONSTER_TYPES, type MonsterTypeDef } from "@upclass/shared/data/slime.ts";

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

export function monsterCaption(typeId: string): string {
  const def = MONSTER_TYPES[typeId];
  if (!def) return "";
  const level = def.level ? `Lv. ${def.level}` : "";
  return [level, def.name].filter(Boolean).join("  ");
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
