import {pollenLayers} from './pb40-fit.mjs';
import {solarLayers} from "./sun-fit.mjs";
import {jadecrag45} from "./jadecrag-fit.ts";
import * as quarry from "./ironwhorl-fit.ts";
import * as eclipse from "./eclipse-fit.ts";
import * as storm from "./storm-fit.ts";
import {ringFiles,sheet} from "./ring-sheets.ts";
import {pineQuiver} from "./pine-fit.ts";
import {plumQuiver} from "./plum-fit.ts";
import {windQuiver,windClericBack} from "./windward-fit.ts";
import { gripAngle, heldForestItem } from "./hollowwood-hands.ts";
import { clericOakCrown, clericSporeHat, clericOakCoat, forestCrown, forestHatBack, forestFitUrl, forestJacket, forestTrousers } from "./hollowwood-fit.ts";
import { FOREST_GEAR } from "@upclass/shared/data/field-catalog.ts";
import { forestIcons } from "../ui/forest-icons.ts";
import { equipment } from "./meadow-hands.mjs";
import { NEW_YEAR_ANTLERS, SOUL_CROWN } from "@upclass/shared/fashion.ts";
import { stockOn, antlersOn, soulCrownOn, trainingOn, meadowHatOn, quiverOn, trainingCapOn, TRAINING_CAP, fieldCodes, MEADOW_HANDS, OUTFIT_03, TRACKER } from "../../logic/warrior-look.ts";
import { cutOutfit, oak, skinPalette } from "./outfit03.mjs";
import { hasNovicePiece } from "./novice-equipment-flags.mjs";
import type { WorldImages } from "./assets.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

type Ctx = CanvasRenderingContext2D;

// (G7.59) Outfit 03 layers load on first use, not at boot. A player who never sees anyone
// wearing a piece never downloads or decodes its image. Files are downscaled to the largest
// size they are drawn at (the 388 x 524 portrait, 1 px per art unit); see coord/outfit03-size.md.
const LAYER_DIR = `${import.meta.env?.BASE_URL ?? "/"}art/outfit03/`;
const HAND_DIR = `${import.meta.env?.BASE_URL ?? "/"}art/v93-extra/`;
const LAYER_FILES = { antlers:"new-year-antlers.webp", soulCrown:"soul-crown.webp", trainingBody:"training-shirt.png", trainingLegs:"training-pants.png", "hat.oak-guard":"oak-guard.png", "hat.spore-sage":"spore-sage.png", "hat.ranger-leaf":"ranger-leaf.png", quiver:"oakwing-quiver.png", bow: "acorn-bow.png", staff: "leaf-staff.png", book: "puffcap-book.png", trackerSword: "tracker-sword.png", trackerShield: "tracker-shield.png", oakBand: "oakBand.png", travelBody: "travelBody.png", travelLegs: "travelLegs.png", travelAtlas: "travelAtlas.png" } as const;
type Layer = keyof typeof LAYER_FILES;
const loaded: Partial<Record<Layer, HTMLImageElement>> = {};
const loading = new Map<Layer, HTMLImageElement>();
const failedAt = new Map<Layer, number>();
const RETRY_MS = 5000;

// Neck-local units. Seat the band on the near temple and the far hairline.
// Short cuts expose more temple than braids. Dye, skin and camera zoom do not change the fit.
const crownSeats: Record<string, readonly [left: number, width: number, bottom: number]> = {
  M01: [-79, 160, -57], M02: [-77, 160, -57], M03: [-76, 156, -58],
  M04: [-80, 160, -57], M05: [-79, 160, -57], M06: [-77, 160, -57],
  M07: [-80, 160, -57], M08: [-79, 160, -57], M09: [-64, 144, -60],
  F01: [-78, 160, -57], F02: [-72, 153, -59], F03: [-78, 160, -57],
  F04: [-69, 150, -59], F05: [-80, 160, -57], F06: [-68, 150, -60],
  F07: [-73, 157, -58], F08: [-79, 160, -57], F09: [-77, 160, -57],
  sb: [-86, 172, -62],
};
function paintSoulCrown(c:Ctx, image:HTMLImageElement, appearance?:string):void {
  const phase = performance.now() / 1000;
  const [left,width,bottom] = crownSeats[appearance?.slice(0,3) ?? ""] ?? crownSeats.M01!;
  const height = 222 * image.height / image.width;
  c.save();
  c.translate(left + width / 2, bottom);
  c.scale(width / 222, width / 222);
  c.translate(0, -height * 0.54);
  c.save();
  c.globalAlpha *= 0.42;
  c.strokeStyle = "#c3acf9";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 0, 108, 32, -0.2, phase * 0.65, phase * 0.65 + 1.65);
  c.stroke();
  c.restore();
  c.drawImage(image,-111,-height*0.46,222,height);
  c.save();
  for (let i=0;i<3;i++) {
    const angle=phase*1.05+i*2.1;
    const x=106*Math.cos(angle), y=30*Math.sin(angle)-0.2*x;
    const radius=2.4+1.2*Math.sin(angle*1.3);
    c.fillStyle=i%2?"#e2c7ff":"#b7ffe6";
    c.globalAlpha=0.5+0.3*Math.sin(angle);
    c.beginPath();c.moveTo(x,y-radius*1.6);c.lineTo(x+radius,y);c.lineTo(x,y+radius*1.6);c.lineTo(x-radius,y);c.closePath();c.fill();
  }
  c.restore();
  c.restore();
}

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
  image.src = name==="antlers" || name==="soulCrown" ? (import.meta.env?.BASE_URL??"/")+"art/fashion/"+LAYER_FILES[name] : name.startsWith("training") ? (import.meta.env?.BASE_URL ?? "/")+"art/bron/"+LAYER_FILES[name] : name.startsWith("hat.") || name === "quiver" ? (import.meta.env?.BASE_URL ?? "/") + "art/meadow-kit/" + LAYER_FILES[name] : held ? (import.meta.env?.BASE_URL ?? "/") + "art/meadow-hands/held/" + LAYER_FILES[name]
    : (name === "trackerSword" || name === "trackerShield" ? HAND_DIR : LAYER_DIR) + LAYER_FILES[name];
  return undefined;
}
/** For a class-specific rig using the shared neck/head coordinate system. */
export function drawSoulCrown(c:Ctx):boolean {
  const image=layer("soulCrown");
  if (!image) return false;
  paintSoulCrown(c,image,"sb");
  return true;
}
const sheetsFor = () => {
  const body = layer("travelBody"), legs = layer("travelLegs"), atlas = layer("travelAtlas");
  return body && legs && atlas ? { body, legs, atlas } : undefined;
};
let cutParts: ReturnType<typeof cutOutfit> | undefined;

/** Every outfit 03 piece in these bits has its image ready. Starts loading the missing ones. */
// Forest items keep the existing class grips and cloth joints. Higher bits are local only.
const forestCache=new Map<string,HTMLImageElement>();
const forestFailedAt=new Map<string,number>();
function forestParts(bits:number){
  const result:ReturnType<typeof heldForestItem>={};
  const selected=new Set<string>();
  const worn:Record<string,{image:HTMLImageElement;id:string}>={};
  let ready=true;
  if(bits>=8192 && typeof Image!=="undefined") FOREST_GEAR.forEach((i,j)=>{
    const code=fieldCodes[j]!;
    if(!code.matches(bits))return;
    if(i.kind)selected.add(i.kind);
    // One decoded sheet for the 14 fitted Wind Rise pieces. Held items still have separate painters.
    const cacheKey=i.id.startsWith("wr-") || i.id.startsWith("bp-") ? (forestFitUrl(i.id) ?? i.id) : i.id;
    const files=ringFiles(i.id);
    const atlases=files?.map(sheet);
    if(atlases?.some(img=>!img.complete || !img.naturalWidth)){ready=false;return;}
    let img=atlases?.[0]??forestCache.get(cacheKey);
    if(!img){
      const failed=forestFailedAt.get(cacheKey);
      if(failed!==undefined && performance.now()-failed<RETRY_MS){ready=false;return;}
      img=new Image();
      img.onload=()=>{forestFailedAt.delete(cacheKey);};
      img.onerror=()=>{forestCache.delete(cacheKey);forestFailedAt.set(cacheKey,performance.now());};
      img.src=forestFitUrl(i.id) ?? forestIcons[i.id]!;
      forestCache.set(cacheKey,img);
    }
    if(img.complete && img.naturalWidth){
      if(/^(sr|pb40)-/.test(i.id)){ worn[i.slot]={image:img,id:i.id};return; }
      if(i.kind==="staff")worn["right-hand"]=worn.rod={image:img,id:i.id};
      if(i.kind==="spellbook")worn.grimoire={image:img,id:i.id};
      if(i.id==="guardian-dagger") Object.assign(result,heldForestItem(i.id,img));
      else if(i.kind==="dagger" || i.kind==="offDagger") worn[i.kind]={image:img,id:i.id};
      else if(i.kind==="quiver") worn.quiver={image:img,id:i.id};
      else if(i.kind) Object.assign(result,heldForestItem(i.id,img));
      else worn[i.slot]={image:img,id:i.id};
    }
    else ready=false;
  });
  for(const slot of ["body","legs"] as const){
    if(!trainingOn(bits,slot))continue;
    const image=layer(slot==="body"?"trainingBody":"trainingLegs");
    if(!image)ready=false;
    else worn[slot]={id:slot==="body"?"top.training-shirt":"bottom.training-pants",image};
  }
  return {parts:result,worn,ready,selected};
}
export function outfitReady(bits: number): boolean {
  const forest=forestParts(bits);
  const head = soulCrownOn(bits) ? !!layer("soulCrown") : antlersOn(bits) ? !!layer("antlers") : !(bits & OUTFIT_03.head) || trainingCapOn(bits) || !!forest.worn.head || !!layer("oakBand");
  const cloth = !(bits & (OUTFIT_03.body | OUTFIT_03.legs)) || !!sheetsFor();
  const sword = forest.selected.has("sword") || !(bits & TRACKER.sword) || !!layer("trackerSword");
  const shield = forest.selected.has("shield") || !(bits & TRACKER.shield) || !!layer("trackerShield");
  const bow = forest.selected.has("bow") || !(bits & MEADOW_HANDS.bow) || !!layer("bow");
  const staff = forest.selected.has("staff") || !(bits & MEADOW_HANDS.staff) || !!layer("staff");
  const book = forest.selected.has("spellbook") || !(bits & MEADOW_HANDS.book) || !!layer("book");
  const hat = meadowHatOn(bits);
  return (!hat || !!layer(hat)) && (!quiverOn(bits) || !!layer("quiver")) && forest.ready && head && cloth && sword && shield && bow && staff && book;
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
export function outfitLayers(images: Partial<OutfitImages>, bits: number, appearance?: string, fit?: "cleric") {
  const {parts:f,worn,selected,ready}=forestParts(bits);
  const head = !!(bits & OUTFIT_03.head);
  const top = !!(bits & OUTFIT_03.body);
  const shirtCoversWaist = !(bits & 1) || top || hasNovicePiece(bits,"body");
  const pants = !!(bits & OUTFIT_03.legs);
  const blade = !selected.has("sword") && bits & TRACKER.sword ? layer("trackerSword") : undefined;
  const guard = !selected.has("shield") && bits & TRACKER.shield ? layer("trackerShield") : undefined;
  const sword = f.sword ?? (blade ? trackerSword(blade) : undefined);
  const shield = f.shield ?? (guard ? trackerShield(guard)
    : bits & OUTFIT_03.shield && images.travelerShield ? woodenShield(images.travelerShield) : undefined);
  // Draw each piece once its image is ready; until then that slot keeps the base look.
  const training = trainingCapOn(bits);
  const antlers = antlersOn(bits) ? layer("antlers") : undefined;
  const crown = soulCrownOn(bits) ? layer("soulCrown") : undefined;
  const oakBand = head && !training && !antlersOn(bits) && !soulCrownOn(bits) && ready && !worn.head ? layer("oakBand") : undefined;
  const sheets = top || pants ? sheetsFor() : undefined;
  const bow = !selected.has("bow") && bits & MEADOW_HANDS.bow ? layer("bow") : undefined;
  const staff = !selected.has("staff") && bits & MEADOW_HANDS.staff ? layer("staff") : undefined;
  const book = !selected.has("spellbook") && bits & MEADOW_HANDS.book ? layer("book") : undefined;
  const hat = meadowHatOn(bits);
  const hatArt = hat && layer(hat);
  const quiver = worn.quiver?.image ?? (quiverOn(bits) ? layer("quiver") : undefined);
  if ((!appearance || (bits&1)) && !hasNovicePiece(bits,"body") && !hatArt && !antlersOn(bits) && !soulCrownOn(bits) && !quiver && !training && !selected.size && !oakBand && !worn.head && !sheets && !shield && !sword && !bow && !staff && !book) return;
  if (sheets) cutParts ??= cutOutfit(sheets);
  const parts = sheets ? cutParts : undefined;
  const { lower, pelvis, arm, chest } = parts ?? {};
  const held = equipment({bow,staff,book});
  const bookPainter=f.book??held.book;
  const tone=Number(appearance?.slice(-1)??0);
  const queenCoat = worn.body?.id === "fsq-cuirass";
  const furnace=worn.body?.id==="wtfb-cuirass";
  const bookSleeve = worn.body?.id==="sw-mage-1"?["#613b34","#ffedcf","#c59772"]:worn.body?.id==="tp-stormseal-mage-1"?["#111436","#4e55a3","#292455"]:worn.body?.id==="mm-eclipse-mage-1"?["#402351","#925cb5","#381348"]: furnace?["#22151a","#794031","#452021"]:queenCoat ? ["#271829","#76444b","#321921"] : worn.body?.id==="pr-mage-1"?["#203e30","#52805a","#2e4935"]:worn.body?.id==="pr-cleric-1"?["#8e704d","#efe0bc","#bb9c70"]:worn.body?.id==="bp-mage-1"?["#462028","#903f62","#5c2739"]:worn.body?.id === "wr-jacket-mage" ? ["#714017","#f8e6be","#c2905e"] : worn.body?.id === "guardian-cuirass" ? ["#36191a","#b07549","#391a18"] : worn.body?.id === "wt-coat" ? ["#252f32","#526364","#343b3c"] : undefined;
  const coat = parts && worn.body && !/^(sr|pb40)-/.test(worn.body.id)
    ? fit==="cleric" && worn.body.id==="oakheart-cuirass"
      ? clericOakCoat(worn.body,parts,tone)
      : forestJacket(worn.body,parts,tone)
    : undefined;
  const clericHat = fit==="cleric" && hat==="hat.spore-sage" && hatArt
    ? (c:Ctx,back=false)=>clericSporeHat(c,hatArt,back)
    : fit==="cleric" && worn.head?.id==="oakheart-crown"
      ? (c:Ctx,back=false)=>clericOakCrown(c,worn.head!.image,back)
      : undefined;
  const layers={
    tone,
    grimoire:worn.grimoire?.image ?? book,
    pineCleric:worn.body?.id==="bp-cleric-1",
    wideStaff:selected.has("staff") && FOREST_GEAR.some((item,i)=>(item.id==="hw-maple-staff" || (item.id.startsWith("bp-")||item.id.startsWith("pr-")) && item.kind==="staff") && fieldCodes[i]!.matches(bits)),
    eclipseBow:selected.has("bow") && FOREST_GEAR.some((i,j)=>i.id==="mm-eclipse-archer-3" && fieldCodes[j]!.matches(bits)),
    stormBow:selected.has("bow") && FOREST_GEAR.some((i,j)=>i.id==="tp-stormseal-archer-3" && fieldCodes[j]!.matches(bits)),
    eclipseStaff:worn.rod?.id==="mm-eclipse-cleric-3",
    stormStaff:worn.rod?.id==='jc-seal45-3'||worn.rod?.id==='iq-cleric-3'||worn.rod?.id==="tp-stormseal-cleric-3",
    stormRod:worn.rod?.id==="jc-seal45-3"||worn.rod?.id==="sw-mage-3"||worn.rod?.id==='iq-cleric-3'||worn.rod?.id.startsWith("tp-stormseal-"),
    eclipseMantle:worn.body?.id==="mm-eclipse-cleric-1",
    quarryMantle:worn.body?.id==="jc-seal45-1"?jadecrag45:worn.body?.id==="iq-cleric-1"?quarry:undefined,
    stormMantle:worn.body?.id==="tp-stormseal-cleric-1",
    eclipseCape:worn.body?.id==="mm-eclipse-archer-1"?eclipse.eclipseCape:undefined,
    stormCape:worn.body?.id==="tp-stormseal-archer-1"?storm.stormCape:undefined,
    pineMage:worn.body?.id==="bp-mage-1",
    plumMain:worn.dagger?.id==="pr-assassin-3",
    plumOff:worn.offDagger?.id==="pr-assassin-4",
    pineMain:worn.dagger?.id==="bp-assassin-3",
    pineOff:worn.offDagger?.id==="bp-assassin-4",
    windClericBack:coat && (worn.body?.id==="wr-jacket-cleric"||worn.body?.id==="bp-cleric-1")?windClericBack:undefined,
    hookedMain:worn.dagger?.id==="fsq-dagger",hookedOff:worn.offDagger?.id==="fsq-dagger-off",
    furnaceMain:worn.dagger?.id==="wtfb-dagger",furnaceOff:worn.offDagger?.id==="wtfb-dagger-off",
    guardianCoat:furnace || queenCoat || worn.body?.id==="guardian-cuirass",
    ...held,
    ...f,
    // (G6.135) เคียวสุริยันของ Cleric ใช้มุมข้อมือของโครง Cleric เอง
    ...(fit==="cleric" ? f.clericStaff : undefined),
    // (G7.120) The class costume brings its own sleeve and glove, so the book keeps its standard cuff.
    book: shirtCoversWaist && !stockOn(bits,"body") && bookPainter ? (c:Ctx,b:Parameters<typeof bookPainter>[1])=>bookPainter(c,b,false,bookSleeve,skinPalette[tone],queenCoat || worn.body?.id==="guardian-cuirass"?worn.body?.image:undefined) : bookPainter,
    dagger: worn.dagger?.image, offDagger: worn.offDagger?.image,
    sword, gripAngle, shield,
    headId: soulCrownOn(bits) ? SOUL_CROWN : antlersOn(bits) ? NEW_YEAR_ANTLERS : hatArt ? hat : training ? TRAINING_CAP : worn.head?.id,
    quiver,
    windQuiver:worn.quiver?.id==="mm-eclipse-archer-4"?eclipse.windQuiver:worn.quiver?.id==="tp-stormseal-archer-4"?storm.windQuiver:worn.quiver?.id==="pr-archer-4"?(c:Ctx)=>plumQuiver(c,worn.quiver!.image):worn.quiver?.id==="bp-archer-4"?(c:Ctx)=>pineQuiver(c,worn.quiver!.image):worn.quiver?.id==="wr-oat-quiver"?windQuiver:undefined,
    windOffhand:!!ringFiles(worn.offDagger?.id??"")||worn.offDagger?.id==="pr-assassin-4"||worn.offDagger?.id==="bp-assassin-4"||worn.offDagger?.id==="wind-compass-dagger-off",
    wardenQuiver: worn.quiver?.id === "cv-warden-quiver",
    stairsQuiver: worn.quiver?.id==="wtfb-quiver" || worn.quiver?.id.startsWith("fs-") || worn.quiver?.id === "wt-guard-quiver" || worn.quiver?.id === "cc-guard-quiver" || worn.quiver?.id === "cv-orewing-quiver" || worn.quiver?.id === "pb-goldwind-quiver",
    headBack: clericHat ? (c:Ctx)=>clericHat(c,true) : !hatArt && worn.head && !/^(sr|pb40)-/.test(worn.head.id) ? forestHatBack(worn.head) : undefined,
    head: crown ? (c:Ctx)=>paintSoulCrown(c,crown,appearance) : antlers ? (c:Ctx)=>c.drawImage(antlers,-128,-263,256,256) : clericHat ?? (hatArt ? (c:Ctx) => {
      if (hat === "hat.oak-guard") c.drawImage(hatArt,-127,-194,269,215);
      else if (hat === "hat.ranger-leaf") c.drawImage(hatArt,-142,-242,301,212);
      else c.drawImage(hatArt,-154,-242,326,202);
    } : worn.head ? (c:Ctx)=>forestCrown(c,worn.head!) : oakBand ? (c:Ctx)=>oak(c,oakBand) : undefined),
    legs: worn.legs && parts && !/^(sr|pb40)-/.test(worn.legs.id) ? forestTrousers(worn.legs,parts,shirtCoversWaist) :
      pants && lower && pelvis ? (c:Ctx,r:Rig) => {
        lower(c,r.far,1,true);
        lower(c,r.near,0,true);
        pelvis(c,r,true,shirtCoversWaist);
      } : undefined,
    chest: coat?.chest ?? (top && chest ? (c:Ctx,r:Rig)=>chest(c,r,tone) : undefined),
    arm: coat?.arm ?? (top && arm ? (c:Ctx,r:Rig,side:"left"|"right")=>arm(c,r[side],side==="left"?1:0,true,false,tone) : undefined),
  };
  return pollenLayers(solarLayers(layers,tone,bookPainter,skinPalette[tone],worn,fit==="cleric"),tone,bookPainter,skinPalette[tone],worn,fit==="cleric") as typeof layers & {solarLion?:boolean};
}
