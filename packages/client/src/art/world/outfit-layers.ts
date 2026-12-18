import { OUTFIT_03 } from "../../logic/warrior-look.ts";
import { cutOutfit, oak } from "./outfit03.mjs";
import type { WorldImages } from "./assets.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

export type OutfitImages = Pick<WorldImages, "oakBand" | "travelBody" | "travelLegs" | "travelAtlas">;
const cache = new WeakMap<OutfitImages, ReturnType<typeof cutOutfit>>();
type Ctx = CanvasRenderingContext2D;

export function outfitLayers(images: Partial<OutfitImages>, bits: number) {
  const head = !!(bits & OUTFIT_03.head);
  const top = !!(bits & OUTFIT_03.body);
  const pants = !!(bits & OUTFIT_03.legs);
  if (!head && !top && !pants) return;
  const { oakBand, travelBody, travelLegs, travelAtlas } = images;
  if (!oakBand || !travelBody || !travelLegs || !travelAtlas) return;
  const key = images as OutfitImages;
  let parts = cache.get(key);
  if (!parts) {
    parts = cutOutfit({ body: travelBody, legs: travelLegs, atlas: travelAtlas });
    cache.set(key, parts);
  }
  const { lower, pelvis, arm, chest } = parts;
  return {
    head: head ? (c: Ctx) => oak(c, oakBand) : undefined,
    legs: pants ? (c: Ctx, r: Rig) => {
      lower(c, r.far, 1, true);
      lower(c, r.near, 0, true);
      pelvis(c, r, true, top);
    } : undefined,
    chest: top ? chest : undefined,
    arm: top ? (c: Ctx, r: Rig, side: "left" | "right") => arm(c, r[side], side === "left" ? 1 : 0, true) : undefined,
  };
}
