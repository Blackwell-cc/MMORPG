import { OUTFIT_03 } from "../../logic/warrior-look.ts";
import { cutOutfit, oak } from "./outfit03.mjs";
import type { WorldImages } from "./assets.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

export type OutfitImages = Pick<WorldImages, "oakBand" | "travelBody" | "travelLegs" | "travelAtlas" | "travelerShield">;
const cache = new WeakMap<OutfitImages, ReturnType<typeof cutOutfit>>();
type Ctx = CanvasRenderingContext2D;

// G7.57 accepted face. Bake the foreshortened edge once, then follow the left wrist.
const shields = new WeakMap<WorldImages["travelerShield"], HTMLCanvasElement>();
function woodenShield(image: WorldImages["travelerShield"]) {
  let sheet = shields.get(image);
  if (!sheet) {
    sheet = document.createElement("canvas");
    sheet.width = 352;
    sheet.height = 320;
    const c = sheet.getContext("2d")!;
    c.scale(2, 2);
    c.imageSmoothingQuality = "high";
    c.filter = "brightness(0.49)";
    for (let x = -9; x < 0; x += 2) c.drawImage(image,32,30,194,194,13+x,5,150,150);
    c.filter = "none";
    c.drawImage(image,32,30,194,194,13,5,150,150);
    shields.set(image,sheet);
  }
  return (c: Ctx, r: Rig) => {
    const hand = r.left.hand;
    c.save();
    c.translate(hand.x,hand.y);
    c.rotate(hand.a * Math.PI / 180);
    c.translate(26,0);
    c.scale(.76,1);
    c.drawImage(sheet,-88,-80,176,160);
    c.restore();
  };
}

export function outfitLayers(images: Partial<OutfitImages>, bits: number) {
  const head = !!(bits & OUTFIT_03.head);
  const top = !!(bits & OUTFIT_03.body);
  const pants = !!(bits & OUTFIT_03.legs);
  const shield = bits & OUTFIT_03.shield && images.travelerShield ? woodenShield(images.travelerShield) : undefined;
  if (!head && !top && !pants && !shield) return;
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
    shield,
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
