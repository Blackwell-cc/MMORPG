import { OUTFIT_03 } from "../../logic/warrior-look.ts";
import { cutOutfit, oak } from "./outfit03.mjs";
import type { WorldImages } from "./assets.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

type Ctx = CanvasRenderingContext2D;

// (G7.59) Outfit 03 layers load on first use, not at boot. A player who never sees anyone
// wearing a piece never downloads or decodes its image. Files are downscaled to the largest
// size they are drawn at (the 388 x 524 portrait, 1 px per art unit); see coord/outfit03-size.md.
const LAYER_DIR = `${import.meta.env?.BASE_URL ?? "/"}art/outfit03/`;
const LAYER_FILES = { oakBand: "oakBand.png", travelBody: "travelBody.png", travelLegs: "travelLegs.png", travelAtlas: "travelAtlas.png" } as const;
type Layer = keyof typeof LAYER_FILES;
const loaded: Partial<Record<Layer, HTMLImageElement>> = {};
const loading = new Map<Layer, HTMLImageElement>();
const failedAt = new Map<Layer, number>();
const RETRY_MS = 5000;

function layer(name: Layer): HTMLImageElement | undefined {
  const done = loaded[name];
  if (done) return done;
  if (loading.has(name) || typeof Image === "undefined") return undefined;
  const failed = failedAt.get(name);
  if (failed !== undefined && performance.now() - failed < RETRY_MS) return undefined;
  const image = new Image();
  image.decoding = "async";
  image.onload = () => { loading.delete(name); failedAt.delete(name); loaded[name] = image; };
  image.onerror = () => { loading.delete(name); failedAt.set(name, performance.now()); };
  loading.set(name, image);
  image.src = LAYER_DIR + LAYER_FILES[name];
  return undefined;
}
const sheetsFor = () => {
  const body = layer("travelBody"), legs = layer("travelLegs"), atlas = layer("travelAtlas");
  return body && legs && atlas ? { body, legs, atlas } : undefined;
};
let cutParts: ReturnType<typeof cutOutfit> | undefined;

/** Every outfit 03 piece in these bits has its image ready. Starts loading the missing ones. */
export function outfitReady(bits: number): boolean {
  const head = !(bits & OUTFIT_03.head) || !!layer("oakBand");
  const cloth = !(bits & (OUTFIT_03.body | OUTFIT_03.legs)) || !!sheetsFor();
  return head && cloth;
}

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

/** Images the caller still supplies (the shield is shared with other gear and preloaded). */
export type OutfitImages = Pick<WorldImages, "travelerShield">;
export function outfitLayers(images: Partial<OutfitImages>, bits: number) {
  const head = !!(bits & OUTFIT_03.head);
  const top = !!(bits & OUTFIT_03.body);
  const pants = !!(bits & OUTFIT_03.legs);
  const shield = bits & OUTFIT_03.shield && images.travelerShield ? woodenShield(images.travelerShield) : undefined;
  // Draw each piece once its image is ready; until then that slot keeps the base look.
  const oakBand = head ? layer("oakBand") : undefined;
  const sheets = top || pants ? sheetsFor() : undefined;
  if (!oakBand && !sheets && !shield) return;
  if (sheets) cutParts ??= cutOutfit(sheets);
  const parts = sheets ? cutParts : undefined;
  const { lower, pelvis, arm, chest } = parts ?? {};
  return {
    shield,
    head: oakBand ? (c: Ctx) => oak(c, oakBand) : undefined,
    legs: pants && lower && pelvis ? (c: Ctx, r: Rig) => {
      lower(c, r.far, 1, true);
      lower(c, r.near, 0, true);
      pelvis(c, r, true, top);
    } : undefined,
    chest: top && chest ? chest : undefined,
    arm: top && arm ? (c: Ctx, r: Rig, side: "left" | "right") => arm(c, r[side], side === "left" ? 1 : 0, true) : undefined,
  };
}
