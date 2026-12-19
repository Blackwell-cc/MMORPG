import { FOREST_GEAR } from "@upclass/shared/data/forest-loot.generated.ts";
import { forestIcons } from "../ui/forest-icons.ts";
import { equipment } from "./meadow-hands.mjs";
import { MEADOW_HANDS, OUTFIT_03, TRACKER } from "../../logic/warrior-look.ts";
import { cutOutfit, oak } from "./outfit03.mjs";
import type { WorldImages } from "./assets.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

type Ctx = CanvasRenderingContext2D;

// (G7.59) Outfit 03 layers load on first use, not at boot. A player who never sees anyone
// wearing a piece never downloads or decodes its image. Files are downscaled to the largest
// size they are drawn at (the 388 x 524 portrait, 1 px per art unit); see coord/outfit03-size.md.
const LAYER_DIR = `${import.meta.env?.BASE_URL ?? "/"}art/outfit03/`;
const HAND_DIR = `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/`;
const LAYER_FILES = { bow: "acorn-bow.png", staff: "leaf-staff.png", book: "puffcap-book.png", trackerSword: "tracker-sword.png", trackerShield: "tracker-shield.png", oakBand: "oakBand.png", travelBody: "travelBody.png", travelLegs: "travelLegs.png", travelAtlas: "travelAtlas.png" } as const;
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
  const held = name === "bow" || name === "staff" || name === "book";
  image.src = held ? (import.meta.env?.BASE_URL ?? "/") + "art/meadow-hands/held/" + LAYER_FILES[name]
    : (name === "trackerSword" || name === "trackerShield" ? HAND_DIR : LAYER_DIR) + LAYER_FILES[name];
  return undefined;
}
const sheetsFor = () => {
  const body = layer("travelBody"), legs = layer("travelLegs"), atlas = layer("travelAtlas");
  return body && legs && atlas ? { body, legs, atlas } : undefined;
};
let cutParts: ReturnType<typeof cutOutfit> | undefined;

/** Every outfit 03 piece in these bits has its image ready. Starts loading the missing ones. */
// Forest items keep the existing class grips and cloth joints. Higher bits are local only.
const forestCache=new Map<string,HTMLImageElement>();
function forestParts(bits:number){
  const result:Record<string,HTMLImageElement>={};
  let ready=true;
  if((bits>>>13) && typeof Image!=="undefined") FOREST_GEAR.forEach((i,j)=>{
    if(!(bits & (1<<(13+j))))return;
    let img=forestCache.get(i.id);
    if(!img){img=new Image(); img.src=forestIcons[i.id]!;forestCache.set(i.id,img);}
    if(img.naturalWidth)result[i.kind??i.slot]=img;
    else ready=false;
  });
  return {parts:result,ready};
}
function forestSword(image:HTMLImageElement){
  return (c:Ctx,r:Rig)=>{
    const h=r.right.hand;
    c.save();c.translate(h.x,h.y);c.rotate((h.a+gripAngle)*Math.PI/180+.81);
    c.drawImage(image,-53,-167,220,220);
    c.restore();
  };
}
export function outfitReady(bits: number): boolean {
  if(!forestParts(bits).ready)return false;
  const head = !(bits & OUTFIT_03.head) || !!layer("oakBand");
  const cloth = !(bits & (OUTFIT_03.body | OUTFIT_03.legs)) || !!sheetsFor();
  const sword = !(bits & TRACKER.sword) || !!layer("trackerSword");
  const shield = !(bits & TRACKER.shield) || !!layer("trackerShield");
  const bow = !(bits & MEADOW_HANDS.bow) || !!layer("bow");
  const staff = !(bits & MEADOW_HANDS.staff) || !!layer("staff");
  const book = !(bits & MEADOW_HANDS.book) || !!layer("book");
  return head && cloth && sword && shield && bow && staff && book;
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

/** Images the caller still supplies (the shield is shared with other gear and preloaded). */
export type OutfitImages = Pick<WorldImages, "travelerShield">;
export function outfitLayers(images: Partial<OutfitImages>, bits: number) {
  const f=forestParts(bits).parts;
  const head = !!(bits & OUTFIT_03.head);
  const top = !!(bits & OUTFIT_03.body);
  const pants = !!(bits & OUTFIT_03.legs);
  const blade = bits & TRACKER.sword ? layer("trackerSword") : undefined;
  const guard = bits & TRACKER.shield ? layer("trackerShield") : undefined;
  const sword = f.sword ? forestSword(f.sword) : blade ? trackerSword(blade) : undefined;
  const shield = f.shield ? trackerShield(f.shield) : guard ? trackerShield(guard)
    : bits & OUTFIT_03.shield && images.travelerShield ? woodenShield(images.travelerShield) : undefined;
  // Draw each piece once its image is ready; until then that slot keeps the base look.
  const oakBand = head ? layer("oakBand") : undefined;
  const sheets = top || pants ? sheetsFor() : undefined;
  const bow = bits & MEADOW_HANDS.bow ? layer("bow") : undefined;
  const staff = bits & MEADOW_HANDS.staff ? layer("staff") : undefined;
  const book = bits & MEADOW_HANDS.book ? layer("book") : undefined;
  if (!oakBand && !sheets && !shield && !sword && !bow && !staff && !book) return;
  if (sheets) cutParts ??= cutOutfit(sheets);
  const parts = sheets ? cutParts : undefined;
  const { lower, pelvis, arm, chest } = parts ?? {};
  return {
    ...equipment({bow, staff, book:f.spellbook??book}),
    ...(f.staff && {staff:(c:Ctx)=>{c.save();c.rotate(-.71);c.drawImage(f.staff!,-126,-184,304,304);c.restore();}}),
    ...(f.bow && {bow:(c:Ctx,r:{string?:{x:number};shot:number})=>{
      const draw=Math.max(0,Math.min(1,(-(r.string?.x??-35)-35)/113));
      c.save();c.scale(-1,1-.12*draw);c.rotate(-.72);c.drawImage(f.bow!,-82,-144,228,228);c.restore();
      if(draw>0){c.beginPath();c.moveTo(-54,-113);c.lineTo(r.string?.x??-35,-24);c.lineTo(-54,113);c.strokeStyle="#482d19";c.lineWidth=2;c.stroke();}
    }}),
    sword, gripAngle, shield,
    head: f.head ? (c:Ctx)=>c.drawImage(f.head!,-108,-206,210,166) : oakBand ? (c: Ctx) => oak(c, oakBand) : undefined,
    legs: pants && lower && pelvis ? (c: Ctx, r: Rig) => {
      c.save();
      if(f.legs)c.filter=f.legs.src.includes("gear-05")?"hue-rotate(144deg) saturate(.65)":"hue-rotate(-19deg) saturate(1.27)";
      lower(c, r.far, 1, true);
      lower(c, r.near, 0, true);
      pelvis(c, r, true, top);
      c.restore();
      if(f.legs)for(const limb of [r.far,r.near]){
        c.save();c.translate(limb.hip.x,limb.hip.y);c.rotate((limb.hip.a-90)*Math.PI/180);
        c.drawImage(f.legs,0,f.legs.height*.3,f.legs.width*.49,f.legs.height*.7,-28,14,56,65);c.restore();
      }
    } : undefined,
    chest: top && chest ? (c:Ctx,r:Rig)=>{
      c.save();
      if(f.body)c.filter=f.body.src.includes("gear-03")?"hue-rotate(146deg)":"hue-rotate(-28deg) saturate(1.5)";
      chest(c,r);c.restore();
      if(f.body){
        c.save();c.translate(r.chest.x,r.chest.y);c.rotate(r.chest.a*Math.PI/180);
        c.drawImage(f.body,-81,-120,162,129);c.restore();
      }
    }:undefined,
    arm: top && arm ? (c: Ctx, r: Rig, side: "left" | "right") => arm(c, r[side], side === "left" ? 1 : 0, true) : undefined,
  };
}
