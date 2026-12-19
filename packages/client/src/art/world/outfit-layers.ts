import { OUTFIT_03, TRACKER } from "../../logic/warrior-look.ts";
import { cutOutfit, oak } from "./outfit03.mjs";
import type { WorldImages } from "./assets.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

export type OutfitImages = Pick<WorldImages, "oakBand" | "travelBody" | "travelLegs" | "travelAtlas" | "travelerShield" | "trackerSword" | "trackerShield">;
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

// G7.71 approved grip. Keep the back and front cuts hidden inside the glove.
// The hand pose stays immutable for the other painters and for skill sampling.
const gripAngle = -7;
function trackerSword(image: HTMLImageElement) {
  return (c: Ctx, r: Rig) => {
    const h = r.right.hand;
    c.save();
    c.translate(h.x,h.y);
    c.rotate((h.a + gripAngle) * Math.PI / 180);
    const half = (x: number, width: number, offset: number) => {
      c.save();
      c.beginPath();
      c.rect(x,-60,width,120);
      c.clip();
      c.translate(offset,0);
      c.rotate(Math.atan2(195,176));
      c.scale(.815,.815);
      c.drawImage(image,-70,-192);
      c.restore();
    };
    half(-85,85,-11);
    half(0,250,8);
    c.restore();
  };
}

// Keep the shaded rim on the back face. Bake once at 2x instead of filtering every frame.
function trackerShield(image: HTMLImageElement) {
  let sheet = shields.get(image);
  if (!sheet) {
    sheet = document.createElement("canvas");
    sheet.width = 448;
    sheet.height = 400;
    const c = sheet.getContext("2d")!;
    c.scale(2,2);
    c.imageSmoothingQuality = "high";
    c.filter = "brightness(.49)";
    for (let i = -9; i < 0; i += 2) c.drawImage(image,12+i,0,200,200);
    c.filter = "none";
    c.drawImage(image,12,0,200,200);
    shields.set(image,sheet);
  }
  return (c: Ctx, r: Rig) => {
    const h = r.left.hand;
    c.save();
    c.translate(h.x,h.y);
    c.rotate(h.a * Math.PI / 180);
    c.translate(30,0);
    c.scale(.805,1);
    c.drawImage(sheet,-112,-100,224,200);
    c.restore();
  };
}

export function outfitLayers(images: Partial<OutfitImages>, bits: number) {
  const head = !!(bits & OUTFIT_03.head);
  const top = !!(bits & OUTFIT_03.body);
  const pants = !!(bits & OUTFIT_03.legs);
  const sword = bits & TRACKER.sword && images.trackerSword ? trackerSword(images.trackerSword) : undefined;
  const shield = bits & TRACKER.shield && images.trackerShield ? trackerShield(images.trackerShield)
    : bits & OUTFIT_03.shield && images.travelerShield ? woodenShield(images.travelerShield) : undefined;
  const hands = sword || shield ? { sword, gripAngle, shield } : undefined;
  if (!head && !top && !pants) return hands;
  const { oakBand, travelBody, travelLegs, travelAtlas } = images;
  if (!oakBand || !travelBody || !travelLegs || !travelAtlas) return hands;
  const key = images as OutfitImages;
  let parts = cache.get(key);
  if (!parts) {
    parts = cutOutfit({ body: travelBody, legs: travelLegs, atlas: travelAtlas });
    cache.set(key, parts);
  }
  const { lower, pelvis, arm, chest } = parts;
  return {
    ...hands,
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
