import * as eclipse from "./eclipse-fit.ts";
import * as storm from "./storm-fit.ts";
import {staffMount} from "./ring-anchors.mjs";
import {windBow} from "./windward-fit.ts";
// G6.39 · Use worn cuts when a grip is approved separately from its bag icon.
// Grip coordinates are in source pixels. Rig transforms are applied AFTER fitting.
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import { at, makeBook, makeBow } from "./meadow-hands.mjs";

type Ctx = CanvasRenderingContext2D;
type Image = HTMLImageElement;
type Point = readonly [number, number];
type HandFit =
  | { kind:"dagger" }
  | { kind:"sunStaff"|"forgeStaff" }
  | { kind:"sword"|"staff"; worn:true }
  | { kind:"sword"; hilt:Point; angle:number; scale:number }
  | { kind:"shield"; size:number }
  | { kind:"staff"; grip:Point; jewel:Point; angle:number; width:number; length:number }
  | { kind:"spellbook"; angle:number; width:number; height:number }
  | { kind:"bow"; grip:Point; top:Point; bottom:Point; clip:string; offset?:number };

export const FOREST_HAND_FITS: Record<string,HandFit> = {
  "pr-warrior-3":{kind:"sword",hilt:[55,181],angle:42,scale:.88},
  "pr-warrior-4":{kind:"shield",size:196},
  "pr-mage-3":{kind:"staff",grip:[86,158],jewel:[195,63],angle:-43,width:.91,length:1.24},
  "pr-mage-4":{kind:"spellbook",angle:-5,width:109,height:116},
  "pr-archer-3":{kind:"bow",grip:[107,143],top:[221,64],bottom:[95,204],offset:60,clip:"M0 0H256V56L221 64L94 202L94 256H0Z"},
  "pr-cleric-3":{kind:"staff",grip:[89,159],jewel:[181,91],angle:-46,width:.93,length:1.25},
  "pr-cleric-4":{kind:"spellbook",angle:-8,width:109,height:116},
  "bp-warrior-3":{kind:"sword",hilt:[60,197],angle:45,scale:.74},
  "bp-warrior-4":{kind:"shield",size:183},
  "bp-mage-4":{kind:"spellbook",angle:-7,width:103,height:111},
  "bp-cleric-4":{kind:"spellbook",angle:-6,width:103,height:111},
  "bp-mage-3":{kind:"staff",grip:[108,140],jewel:[207,29],angle:-40,width:.94,length:1.17},
  "bp-cleric-3":{kind:"staff",grip:[109,144],jewel:[183,59],angle:-44,width:.93,length:1.16},
  "bp-archer-3":{kind:"bow",grip:[155,151],top:[213,29],bottom:[41,222],offset:60,clip:"M0 0H256V256H0Z"},
  "wtfb-sword":{kind:"sword",hilt:[55,196],angle:46,scale:.77},
  "wtfb-shield":{kind:"shield",size:190},
  "wtfb-staff":{kind:"forgeStaff"},
  "wtfb-book":{kind:"spellbook",angle:-6,width:94,height:107},
  "wtfb-bow":{kind:"bow",grip:[94,115],top:[192,35],bottom:[92,226],offset:60,clip:"M0 0H256V43L190 40L136 131L84 219L111 222V256H0Z"},
  "fsq-sword":{kind:"sword",worn:true},
  "fsq-staff":{kind:"sunStaff"},
  "fsq-bow":{kind:"bow",grip:[94,114],top:[201,43],bottom:[82,216],offset:60,clip:"M0 0H256V51L200 49L85 214L110 240V256H0Z"},
  "guardian-dagger":{kind:"dagger"},
  "guardian-sword":{kind:"sword",worn:true},
  "guardian-staff":{kind:"staff",worn:true},
  "guardian-bow":{kind:"bow",grip:[87,124],top:[208,47],bottom:[88,212],offset:60,clip:"M0 0H256V52L199 55L84 211L103 231V256H0Z"},
  "oakheart-sword":{kind:"sword",hilt:[62,191],angle:46,scale:.82},
  "oakheart-staff":{kind:"staff",grip:[83,172],jewel:[177,66],angle:-41,width:.84,length:1.26},
  "oakheart-bow":{kind:"bow",grip:[101,108],top:[211,31],bottom:[53,225],offset:60,clip:"M0 0H256V31H207L52 221L30 255H0Z"},
  "cv-warden-sword":{kind:"sword",hilt:[75,189],angle:49,scale:.81},
  "cv-warden-shield":{kind:"shield",size:192},
  "cv-warden-book":{kind:"spellbook",angle:-7,width:109,height:120},
  "cv-warden-staff":{kind:"staff",grip:[91,171],jewel:[149,52],angle:-31,width:.80,length:1.32},
  "cv-warden-bow":{kind:"bow",grip:[151,138],top:[166,55],bottom:[66,190],offset:60,clip:"M0 0H256V256H0V190H72L171 58L150 42H0Z"},
  "mm-eclipse-warrior-3":{kind:"sword",hilt:[61,198],angle:45,scale:.74},
  "mm-eclipse-warrior-4":{kind:"shield",size:183},
  "mm-eclipse-mage-4":{kind:"spellbook",angle:-7,width:103,height:111},
  "mm-eclipse-cleric-4":{kind:"spellbook",angle:-6,width:103,height:111},
  "mm-eclipse-mage-3":{kind:"staff",grip:[98,167],jewel:[168,62],angle:-28,width:.90,length:1.31},
  "mm-eclipse-cleric-3":{kind:"staff",grip:[91,166],jewel:[190,61],angle:-45,width:.92,length:1.20},
  "mm-eclipse-archer-3":{kind:"bow",grip:[113,114],top:[211,38],bottom:[59,236],offset:60,clip:"M0 0H256V36L210 36L51 230L49 256H0Z"},
  "fg-warrior-3":{kind:"sword",hilt:[116,402],angle:47,scale:.36},
  "fg-warrior-4":{kind:"shield",size:166},
  "iq-warrior-3":{kind:"sword",hilt:[105,401],angle:44,scale:.36},
  "iq-warrior-4":{kind:"shield",size:166},
  "jc-seal45-4":{kind:"spellbook",angle:-6,width:103,height:111},
  "jc-seal45-3":{kind:"staff",grip:[121,286],jewel:[248,115],angle:-34,width:.92,length:1.2},
  "iq-cleric-4":{kind:"spellbook",angle:-6,width:103,height:111},
  "sw-mage-3":{kind:"staff",grip:[102,191],jewel:[211,77],angle:-42.6,width:.92,length:1.22},
  "sw-mage-4":{kind:"spellbook",angle:-7,width:103,height:111},
  "iq-cleric-3":{kind:"staff",grip:[187,324],jewel:[404,86],angle:-42.9,width:.92,length:1.20},
  "tp-stormseal-warrior-3":{kind:"sword",hilt:[59,198],angle:45,scale:.74},
  "tp-stormseal-warrior-4":{kind:"shield",size:166},
  "tp-stormseal-mage-4":{kind:"spellbook",angle:-7,width:103,height:111},
  "tp-stormseal-cleric-4":{kind:"spellbook",angle:-6,width:103,height:111},
  "tp-stormseal-mage-3":{kind:"staff",grip:[91,158],jewel:[189,54],angle:-43,width:.92,length:1.22},
  "tp-stormseal-cleric-3":{kind:"staff",grip:[91,166],jewel:[190,61],angle:-45,width:.92,length:1.20},
  "tp-stormseal-archer-3":{kind:"bow",grip:[113,114],top:[211,38],bottom:[59,236],offset:60,clip:"M0 0H256V36L210 36L51 230L49 256H0Z"},
  "wr-needle-sword":{kind:"sword",hilt:[53,203],angle:45,scale:.86},
  "wr-compass-shield":{kind:"shield",size:183},
  "wr-atlas":{kind:"spellbook",angle:-7,width:103,height:111},
  "wr-hymnal":{kind:"spellbook",angle:-6,width:103,height:111},
  "wr-fin-staff":{kind:"staff",grip:[91,158],jewel:[189,54],angle:-43,width:.92,length:1.22},
  "wr-bell-scepter":{kind:"staff",grip:[91,166],jewel:[190,61],angle:-45,width:.92,length:1.20},
  "wr-horn-bow":{kind:"bow",grip:[113,114],top:[211,38],bottom:[59,236],offset:60,clip:"M0 0H256V36L210 36L51 230L49 256H0Z"},
  "pb-petal-longsword":{kind:"sword",hilt:[55,199],angle:45,scale:.74},
  "pb-sunbell-shield":{kind:"shield",size:191},
  "pb-bloom-tome":{kind:"spellbook",angle:-7,width:101,height:109},
  "pb-bloom-staff":{kind:"staff",grip:[92,162],jewel:[195,50],angle:-44,width:.76,length:1.20},
  "pb-goldwind-bow":{kind:"bow",grip:[90,116],top:[213,49],bottom:[69,221],offset:60,clip:"M0 0H256V49H208L65 219L76 256H0Z"},
  // Crystal Explorer 256px normalized source icons. Grip and both bow nocks
  // are measured in source pixels, then transformed by the shared rig.
  "cv-crystal-longsword":{kind:"sword",hilt:[51,196],angle:46,scale:.78},
  "cv-geode-shield":{kind:"shield",size:186},
  "cv-crystal-tome":{kind:"spellbook",angle:-6,width:98,height:112},
  "cv-prism-staff":{kind:"staff",grip:[92,159],jewel:[190,46],angle:-43,width:.95,length:1.39},
  "cv-crystal-bow":{kind:"bow",grip:[98,118],top:[205,30],bottom:[52,226],offset:60,clip:"M0 0H256V41H208L72 221L83 244V256H0Z"},
  "ag-saber":{kind:"sword",hilt:[73,326],angle:46,scale:.45},
  "ag-wall":{kind:"shield",size:210},
  "ag-book":{kind:"spellbook",angle:-6,width:98,height:115},
  "ag-staff":{kind:"staff",grip:[136,252],jewel:[315,76],angle:-46,width:.74,length:.89},
  "ag-bow":{kind:"bow",grip:[187,172],top:[357,40],bottom:[57,363],offset:60,clip:"M0 0H400V54H343L289 85L101 291L75 341L85 371V411H0Z"},
  "wb-saber":{kind:"sword",hilt:[93,345],angle:46,scale:.425},
  "wb-wall":{kind:"shield",size:201},
  "wb-book":{kind:"spellbook",angle:-6,width:98,height:113},
  "wb-staff":{kind:"staff",grip:[158,264],jewel:[318,84],angle:-39,width:.72,length:.85},
  "wb-bow":{kind:"bow",grip:[171,225],top:[295,55],bottom:[295,396],offset:60,clip:"M0 0 H460 V62 H288 V389 H460 V461 H0Z"},
  "cc-saber":{kind:"sword",hilt:[76,287],angle:46,scale:.48},
  "cc-wall":{kind:"shield",size:186},
  "cc-book":{kind:"spellbook",angle:-6,width:94,height:106},
  "cc-staff":{kind:"staff",grip:[125,245],jewel:[260,87],angle:-40,width:.66,length:.88},
  "cc-bow":{kind:"bow",grip:[165,173],top:[309,52],bottom:[225,333],offset:60,clip:"M0 0H385 V60 H301 L214 320 L251 323 V386 H0Z"},
  "wt-saber":{kind:"sword",hilt:[101,322],angle:47,scale:.45},
  "wt-wall":{kind:"shield",size:183},
  "wt-book":{kind:"spellbook",angle:-5,width:94,height:105},
  "wt-staff":{kind:"staff",grip:[164,277],jewel:[277,108],angle:-34,width:.63,length:.88},
  "wt-bow":{kind:"bow",grip:[179,205],top:[349,90],bottom:[180,388],offset:60,clip:"M0 0H420 V90 H345 L272 208 L173 378 L184 415 H0Z"},
  "fs-ember-blade": {kind:"sword",hilt:[73,252],angle:44,scale:.56},
  "fs-solar-blade": {kind:"sword",hilt:[74,250],angle:45,scale:.57},
  "fs-tide-wall": {kind:"shield",size:183},
  "fs-tide-book": {kind:"spellbook",angle:-5,width:94,height:105},
  "fs-ember-staff": {kind:"staff",grip:[134,199],jewel:[242,64],angle:-38,width:.71,length:1.04},
  "fs-solar-staff": {kind:"staff",grip:[122,185],jewel:[208,65],angle:-35,width:.74,length:1.11},
  "fs-ember-bow": {kind:"bow",grip:[128,150],top:[286,65],bottom:[102,292],
    offset:60,clip:"M0 0 H324 V65 H278 L124 232 L94 282 L116 324 H0Z"},
  "fs-solar-bow": {kind:"bow",grip:[111,147],top:[260,69],bottom:[93,286],
    offset:60,clip:"M0 0 H324 V66 H250 L138 180 L71 260 L110 303 V345 H0Z"},
  "hw-maple-wall": {kind:"shield",size:188},
  "hw-maple-book": {kind:"spellbook",angle:-4,width:98,height:105},
  "hw-slate-saber": {kind:"sword",hilt:[107,316],angle:46,scale:.52},
  "hw-slate-staff": {kind:"staff",grip:[148,275],jewel:[323,76],angle:-41,width:.53,length:.78},
  "hw-slate-bow": {kind:"bow",grip:[258,213],top:[159,48],bottom:[159,370],offset:60,
    clip:"M0 0H418V418H0V368H172V51H0Z"},
  "hw-wasp-foil": {kind:"sword",hilt:[96,280],angle:47,scale:.544},
  "hw-maple-saber": {kind:"sword",hilt:[84,275],angle:44,scale:.553},
  "hw-log-buckler": {kind:"shield",size:183},
  "hw-shale-wall": {kind:"shield",size:171},
  "hw-fin-staff": {kind:"staff",grip:[466,795],jewel:[862,353],angle:-40,width:.161,length:.272},
  "hw-maple-staff": {kind:"staff",grip:[479,808],jewel:[895,333],angle:-41,width:.171,length:.262},
  "hw-gate-lantern": {kind:"staff",grip:[141,196],jewel:[270,119],angle:-38,width:.67,length:.91},
  "hw-mossring-book": {kind:"spellbook",angle:-12,width:80,height:90},
  "hw-slate-book": {kind:"spellbook",angle:-4,width:81,height:87},
  "hw-amberwing-bow": {kind:"bow",grip:[358,612],top:[1023,161],bottom:[414,1129],
    clip:"M0 0 H1254 V166 H1051 L1028 190 L989 172 L694 340 L381 1059 L426 1095 L452 1103 V1254 H0 Z"},
  "hw-maple-bow": {kind:"bow",offset:60,grip:[394,596],top:[1062,184],bottom:[262,1161],
    clip:"M0 0 H1254 V200 H1065 L1037 191 L864 282 L391 974 L260 1110 L306 1157 V1254 H0 Z"},
};
const rad=Math.PI/180;
export const gripAngle=-7;
type CastPose = Pick<Rig,"right"> & {projection?:number};
type Painters = {
  paintedGrip?:boolean;
  clericStaff?:Pick<Painters,"staff"|"focus">;
  guardianKnife?:(c:Ctx,near:boolean)=>void;
  sword?:(c:Ctx,r:Rig)=>void;
  shield?:(c:Ctx,r:Rig)=>void;
  staff?:(c:Ctx)=>void;
  focus?:(r:CastPose)=>{x:number;y:number};
  book?:ReturnType<typeof makeBook>;
  bow?:ReturnType<typeof makeBow>;
};

function buckler(image:Image,size:number) {
  const sheet=document.createElement("canvas");
  sheet.width=(size+12)*2;
  sheet.height=size*2;
  const ctx=sheet.getContext("2d")!;
  ctx.scale(2,2);
  ctx.imageSmoothingQuality="high";
  ctx.filter="brightness(.45)";
  for(let x=-10;x<0;x+=2)ctx.drawImage(image,x+12,0,size,size);
  ctx.filter="none";
  ctx.drawImage(image,12,0,size,size);
  return (c:Ctx,r:Rig)=>{
    const h=r.left.hand;
    c.save();
    c.translate(h.x,h.y);
    c.rotate(h.a*rad);
    c.translate(22,-5);
    c.scale(.81,1);
    c.drawImage(sheet,-size/2-12,-size/2,size+12,size);
    c.restore();
  };
}

// Map both string nocks and the leather grip to the same local points used
// by the original archer. Keep the painted string out of the flexing sprite.
function bowFrame(image:Image,fit:Extract<HandFit,{kind:"bow"}>) {
  const [x,y]=fit.grip;
  const ax=fit.top[0]-x, ay=fit.top[1]-y;
  const bx=fit.bottom[0]-x, by=fit.bottom[1]-y;
  const det=ax*by-ay*bx;
  const sprite=document.createElement("canvas");
  sprite.width=480; sprite.height=984;
  const ctx=sprite.getContext("2d")!;
  ctx.scale(3,3);
  // makeBow offsets its flex buffer by 36 art units. Keep the string attached to the nocks.
  ctx.translate(fit.offset??96,164);
  ctx.transform(-34.7*(by-ay)/det,-116*(by+ay)/det,
    -34.7*(ax-bx)/det,116*(ax+bx)/det,0,0);
  ctx.translate(-x,-y);
  ctx.clip(new Path2D(fit.clip));
  ctx.drawImage(image,0,0);
  return makeBow({bow:sprite},true);
}

// The V2 grips are part of the weapon cut. Rotate with the existing game hand,
// subtracting only the rest angle, so a swing and an idle frame share the pivot.
function guardianKnife(c:Ctx,near:boolean,image:Image){
  c.save();
  c.scale(near?1:-1,1);
  c.rotate((near?47:54)*rad);
  c.lineJoin="round";
  const blade=new Path2D("M19 -11 L49 -10 L82 0 L49 10 L19 11Z");
  const sheen=c.createLinearGradient(0,-10,0,11);
  ["#743d34","#f7d9a7","#fff8da","#b49089","#534456"].forEach((v,i)=>sheen.addColorStop(i/4,v));
  c.fillStyle=sheen;c.fill(blade);c.strokeStyle="#32191b";c.lineWidth=2.4;c.stroke(blade);
  c.fillStyle="#f18b13";c.fill(new Path2D("M21 -4 L70 0 L21 4Z"));
  c.fillStyle="#ffe573";c.fill(new Path2D("M22 -3 L65 0 L22 0Z"));
  c.restore();
  // Keep the approved 03 knuckles and palm in front of a single mirrored hilt.
  c.save();c.scale(near?1:-1,1);
  c.rotate(near?0:7*rad);
  c.drawImage(image,0,0,115,100,-30,-26,64,56);
  c.restore();
}
function guardianWeapon(kind:"sword"|"staff",image:Image):Painters{
  if(kind==="sword")return {
    paintedGrip:true,
    sword(c,r){
      const h=r.right.hand;
      c.save();c.translate(h.x,h.y);c.rotate((h.a-34)*rad);
      c.drawImage(image,-35,-29,204,image.naturalHeight===202?125:117);
      c.restore();
    }
  };
  {
    const tilt=6*rad, k=.65;
    const x=(517-545)*k,y=(151-356)*k;
    const fx=x*Math.cos(tilt)-y*Math.sin(tilt),fy=x*Math.sin(tilt)+y*Math.cos(tilt);
    return {
      paintedGrip:true,
      staff(c){
        c.save();c.rotate(tilt);c.scale(k,k);
        c.drawImage(image,0,0,176,576,-120,-292,176,576);
        c.drawImage(image,176,0,88,82,-39,-40,88,82);
        c.restore();
      },
      focus(r){return at(r.right.hand,fx,fy*(r.projection??1));},
    };
  }
}

// The source pose already contains a sloping shaft and part of the fist.
// Reuse just the sun, finial and separate glove. Bake a continuous handle
// behind the fingers once so the whole staff has one wrist transform.
function sunStaff(image:Image,forge=false):Painters {
  const sheet=document.createElement("canvas");
  sheet.width=192; sheet.height=576;
  const c=sheet.getContext("2d")!;
  const axis=96, grip=292, orb=81, scale=.65;
  c.translate(axis,0);
  const shade=(half:number,colors:string[])=>{
    const g=c.createLinearGradient(-half,0,half,0);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  const wood=shade(10,["#281217","#804540","#f1b689","#98584c","#623436","#442129","#28131c"]);
  const gold=shade(13,["#71300d","#e4800f","#ffda52","#fff5b2","#ffb117","#bc5609","#63240b"]);
  c.strokeStyle="#291114"; c.lineWidth=3;
  c.fillStyle=wood; c.fillRect(-10,forge?140:169,20,forge?384:355); c.strokeRect(-10,forge?140:169,20,forge?384:355);
  if(forge){
    // Centre the opal and ferrule on the same shaft.
    c.save();c.translate(0,orb);c.scale(.91,.91);c.rotate(-.67);c.translate(-177,-57);
    c.clip(new Path2D("M0 0H256V256H118L116 166L126 149L101 126L0 65Z"));
    c.drawImage(image,0,0);c.restore();
    c.fillStyle=gold;c.beginPath();c.roundRect(-14,509,28,30,8);c.fill();c.stroke();
    c.fillStyle="#ee6131";c.beginPath();c.arc(0,523,6,0,Math.PI*2);c.fill();
  }else{
    // In the still, the orb is at (102,81) and the diamond at (91,154).
    // Align both to x=0 above the grip without shearing the glove.
    c.save(); c.translate(0,orb); c.transform(1,0,11/(154-orb),1,0,0);
    c.drawImage(image,0,0,176,169,-102,-orb,176,169); c.restore();
    c.drawImage(image,110,518,42,49,-21,518,42,49);
  }
  for(const y of [174,259,382,474,515]){
    c.beginPath(); c.roundRect(-13,y-8,26,16,4);
    c.fillStyle=gold; c.fill(); c.stroke();
    c.fillStyle="#fff1a2"; c.fillRect(-8,y-6,14,1.5);
  }
  if(forge){
    // Leather gauntlet wraps around the shaft, aligned to the shared grip.
    c.save();c.translate(0,grip);c.rotate(-.12);
    c.fillStyle=shade(31,["#402023","#7b4031","#5d2b25","#2f1720"]);
    c.beginPath();c.roundRect(-29,-28,61,58,16);c.fill();c.stroke();
    for(let j=0;j<4;j++){
      c.fillStyle=shade(26,["#482321","#ad6341","#864330","#341921"]);
      c.beginPath();c.roundRect(-32+Math.abs(j-1.5)*2,-29+j*14,42,16,7);c.fill();c.stroke();
    }
    c.fillStyle=shade(25,["#9f5334","#be7350","#562a25"]);
    c.beginPath();c.roundRect(5,-29,23,32,10);c.fill();c.stroke();c.restore();
  }else c.drawImage(image,176,0,88,82,-39,grip-40,88,82);

  // Cancel each rig's neutral wrist angle only. Its animated swing stays intact.
  function bind(rest:number):Pick<Painters,"staff"|"focus"> {
    const angle=-rest*rad, reach=(grip-orb)*scale;
    const x=reach*Math.sin(angle), y=-reach*Math.cos(angle);
    return {
      staff(ctx){
        ctx.save(); ctx.rotate(angle); ctx.scale(scale,scale);
        ctx.drawImage(sheet,-axis,-grip); ctx.restore();
      },
      focus(r){return at(r.right.hand,x,y*(r.projection??1));},
    };
  }
  return {paintedGrip:true,...bind(-9.5),clericStaff:bind(-6)};
}

function fitHand(image:Image,fit:HandFit):Painters {
  if("worn" in fit)return guardianWeapon(fit.kind,image);
  switch(fit.kind) {
    case "forgeStaff": return sunStaff(image,true);
    case "sunStaff": return sunStaff(image);
    case "dagger": return {guardianKnife:(c,near)=>guardianKnife(c,near,image)};
    case "sword":
      return {sword(c,r) {
        const h=r.right.hand;
        c.save();
        c.translate(h.x,h.y);
        c.rotate((h.a+gripAngle)*rad);
        if(fit===FOREST_HAND_FITS["fg-warrior-3"]||fit===FOREST_HAND_FITS["iq-warrior-3"]||fit===FOREST_HAND_FITS["tp-stormseal-warrior-3"])c.scale(1.12,.84);
        c.rotate(fit.angle*rad);
        c.scale(fit.scale,fit.scale);
        c.drawImage(image,-fit.hilt[0],-fit.hilt[1]);
        c.restore();
      }};
    case "shield": return {shield:buckler(image,fit.size)};
    case "spellbook":
      return {book:makeBook({book:image},c=>{
        c.rotate(fit.angle*rad);
        c.drawImage(image,-fit.width/2,-fit.height/2,fit.width,fit.height);
      })};
    case "bow": return {bow:fit===FOREST_HAND_FITS["mm-eclipse-archer-3"]?makeBow(eclipse.windBow(2),true):fit===FOREST_HAND_FITS["tp-stormseal-archer-3"]?makeBow(storm.windBow(),true):fit===FOREST_HAND_FITS["wr-horn-bow"]?makeBow(windBow(),true):bowFrame(image,fit)};
    case "staff": {
      if(fit===FOREST_HAND_FITS["mm-eclipse-cleric-3"])return {
        staff(c){c.save();c.imageSmoothingQuality="high";c.drawImage(image,748,0,372,1254,-55.8,-194.4,111.6,376.2);c.restore()},
        focus(r){return at(r.right.hand,0,-123*(r.projection??1))}
      };
      if(fit===FOREST_HAND_FITS["tp-stormseal-mage-3"])return staffMount(image,{
        angle:-38.65,origin:[80,177],scale:.69,split:10,top:-68,bottom:98,
        colors:["#221b47","#6668b8","#302353","#151331"],jewel:[166,77]},at);
      if(fit===FOREST_HAND_FITS["sw-mage-3"])return staffMount(image,{
        angle:-42.6,origin:[102,191],scale:.68,split:10,top:-52,bottom:86,
        colors:["#231720","#985643","#4c2e38","#1e161e"],jewel:[211,77]},at);
      if(fit===FOREST_HAND_FITS["jc-seal45-3"])return staffMount(image,{angle:-34,origin:[121,286],scale:.48,split:8,top:-31,bottom:83,colors:["#352029","#99705a","#57402e","#1d191c"],jewel:[248,115]},at);
      if(fit===FOREST_HAND_FITS["iq-cleric-3"])return staffMount(image,{
        angle:-42.9,origin:[187,324],scale:.414,split:9,top:-42,bottom:74,
        colors:["#291729","#87716b","#40313a","#231818"],jewel:[404,86]},at);
      if(fit===FOREST_HAND_FITS["tp-stormseal-cleric-3"])return staffMount(image,{
        angle:-38,origin:[79,177],scale:.69,split:10,top:-55,bottom:98,
        colors:["#935e41","#fff1d6","#fff6e6","#b79294"],jewel:[162,77]},at);

      const [x,y]=fit.grip, angle=fit.angle*rad;
      const dx=fit.jewel[0]-x, dy=fit.jewel[1]-y;
      const fx=fit.width*(dx*Math.cos(angle)-dy*Math.sin(angle));
      const fy=fit.length*(dy*Math.cos(angle)+dx*Math.sin(angle));
      return {
        staff(c) {
          c.save();
          c.scale(fit.width,fit.length);
          c.rotate(angle);
          c.drawImage(image,-x,-y);
          c.restore();
        },
        focus(r) {return at(r.right.hand,fx,fy*(r.projection??1));},
      };
    }
  }
}

const cache=new WeakMap<Image,Painters>();
export function heldForestItem(id:string,image:Image):Painters {
  let painter=cache.get(image);
  if(!painter){
    const fit=FOREST_HAND_FITS[id];
    if(!fit)throw Error("Missing held art for "+id);
    painter=fitHand(image,fit);
    cache.set(image,painter);
  }
  return painter;
}
