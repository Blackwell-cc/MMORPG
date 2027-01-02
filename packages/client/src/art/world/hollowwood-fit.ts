import * as veil from "./shadowveil-fit.ts";
import {jadecrag45} from "./jadecrag-fit.ts";
import * as frost from "./frostglass-fit.ts";
import * as wreck from "./spirit-wreck-fit.ts";
import * as quarry from "./ironwhorl-fit.ts";
import * as eclipse from "./eclipse-fit.ts";
import * as storm from "./storm-fit.ts";
import {ringFiles,ringUrl} from "./ring-sheets.ts";
import {plumHead,plumLegs,plumJacket} from "./plum-fit.ts";
import {pineHead,pineLegs,pineJacket} from "./pine-fit.ts";
import {windHead,windJacket,windLegs} from "./windward-fit.ts";
import { fittedShell } from "./head-fit-799.ts";
import { towerCuff } from "./meadow-hands.mjs";
import type { Rig, Joint } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import { insetNeck, skinPalette, type cutOutfit } from "./outfit03.mjs";

type Ctx = CanvasRenderingContext2D;
type Base = ReturnType<typeof cutOutfit>;
type Sprite = { image: HTMLImageElement; id: string };
const deg = Math.PI / 180;

// G6.39. Anchors in the five equipment sheets packed by tools/hollowwood-fit.mjs.
// The waist buckle belongs to the jacket. Trousers end at the existing boot cuff.
const jacket = {
  "hw-fin-collar": { color:"#16444a", torso:[144,244], arms:[[99,50,115],[62,51,67]], pads:[[82,69],[51,66]] },
  "hw-scarlet-mantle": { color:"#6c2520", torso:[130,218], arms:[[86,36,115],[51,41,67]], pads:[[86,63],[81,58]] },
} as const;
const pants = {
  "hw-burr-knees": { color:"#633721", hip:[[109,1,101],[46,6,73]] },
  "hw-silk-knot": { color:"#dab893", hip:[[113,0,99],[47,0,75]] },
} as const;

export function forestFitUrl(id:string) {
  if(/^pr-(warrior|mage|archer|assassin|cleric)-[12]$/.test(id))return (import.meta.env?.BASE_URL ?? "/")+"art/plum-ridge/worn/"+id+".png";
  const atlas=ringFiles(id)?.[0];if(atlas)return ringUrl(atlas);
  if(id.startsWith("bp-")){
    const root=(import.meta.env?.BASE_URL ?? "/")+"art/pine-watch/";
    if(id.endsWith("-0"))return root+"heads.webp";
    if(id.endsWith("-1") || id.endsWith("-2"))return root+"clothes.webp";
    return root+"held/"+id+".png";
  }
  if(/^wr-(jacket-|trousers-|oat-hat|kite-hood|wind-mask|choral-cap)/.test(id))return (import.meta.env?.BASE_URL ?? "/")+"art/wind-rise/worn.png";
  if(id.startsWith("fsq-"))return (import.meta.env?.BASE_URL ?? "/")+"art/queen-fit/"+id+".png";
  if(/^guardian-(crown|cuirass|sword|staff|dagger)$/.test(id))return (import.meta.env?.BASE_URL ?? "/")+"art/guardian/worn/"+id+".png";
  // The loose carrying loop belongs to the bag icon. The worn quiver sits against the back.
  if(id==="pb-goldwind-quiver")return (import.meta.env?.BASE_URL ?? "/")+"art/pollen-bells/fitting/pb-goldwind-quiver.png";
  if(id==="fs-maple-band")return new URL("../../../../../data/Monster/loot/forest-stairs-01/fitting/fs-maple-band.png",import.meta.url).href;
  if(id==="fs-slate-helm")return new URL("../../../../../data/Monster/loot/forest-stairs-01/fitting/fs-slate-helm.png",import.meta.url).href;
  if (Object.hasOwn(jacket,id) || Object.hasOwn(pants,id) || id==="hw-moss-crown") {
    return (import.meta.env?.BASE_URL ?? "/")+"art/hollowwood-fit-v2/"+id+".png";
  }
}

function pivot(c:Ctx, joint:Joint, offset=0) {
  c.save();
  c.translate(joint.x,joint.y);
  c.rotate((joint.a-offset)*deg);
}
function fill(c:Ctx, shape:string, color:string, outline=true) {
  const p=new Path2D(shape);
  c.fillStyle=color;
  c.fill(p);
  if(outline){
    c.strokeStyle="#331b12";
    c.lineWidth=3;
    c.stroke(p);
  }
}
// Build one transparent wearable per source image, not four clips per actor and frame.
const crestCache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
function crimsonCrest(img: HTMLImageElement) {
  const cached = crestCache.get(img);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 480;
  const c = canvas.getContext("2d")!;
  c.scale(2, 2);
  c.translate(120, 220);
  // Share the steel helm's brow line. Mirror the item art to face the rig.
  // Each section overlaps under the metal trim, never across the open face.
  c.save();
  c.scale(-1,1);
  c.save();
  c.translate(-107,-217);
  c.scale(.52,.37);
  c.clip(new Path2D("M0 0H420V183L228 154H174L0 183Z"));
  c.drawImage(img,0,0);
  c.restore();
  // The cheek plates taper towards the jaw, leaving the collar free.
  c.save();
  c.translate(-158,-214);
  c.scale(.78,.55);
  c.clip(new Path2D("M34 244H99Q97 285 111 308L113 410H30Z"));
  c.drawImage(img,0,0);
  c.restore();
  c.save();
  c.translate(-89,-216);
  c.scale(.57,.56);
  c.clip(new Path2D("M232 237L276 253L300 291L328 362V410H173L198 308Q230 288 232 258Z"));
  c.drawImage(img,0,0);
  c.restore();
  // Follow the underside of the gold band and the outline of its mount.
  c.translate(-158,-285);
  c.scale(.78,.82);
  c.clip(new Path2D("M55 236Q92 172 174 152L183 133L223 134L232 151Q312 179 331 260L342 318L266 290L258 264Q224 246 180 237L147 250L124 237Q88 247 84 279H48Z"));
  c.drawImage(img,0,0);
  c.restore();
  crestCache.set(img, canvas);
  return canvas;
}

// Each opening is traced in the inventory sprite's own pixel coordinates.
// Cut out only the void; the actor's fitted hair, eyes and expression stay on the rig.
const covers:Record<string,[number,number,number,number,string?]>={
  "cc-guard-helm":[-130,-176,260,193,"M174 245 Q173 208 225 189 Q263 173 309 205 Q369 170 386 212 Q400 263 348 306 L338 445 H243 L236 320 Q169 292 174 245Z"],
  "cc-guard-hood":[146,-213,-306,263,"M100 149 Q136 148 214 161 Q223 202 266 242 L295 282 Q295 330 229 353 Q193 378 179 412 L149 423 Q122 363 86 324 Q45 297 66 254Z"],
  "wt-guard-helm":[-137,-177,254,193,"M195 229 Q184 199 222 185 Q273 167 341 213 Q387 165 408 197 Q417 251 376 285 L378 443 H255 L246 298 Q187 283 195 229Z"],
  "wt-guard-hood":[135,-217,-297,273,"M36 205 Q72 166 130 154 L192 184 Q204 225 258 269 L237 303 Q210 324 179 369 L144 431 L126 409 Q125 349 54 325 L65 276 Q32 236 36 205Z"],
  "fs-ember-helm":[-194,-199,328,227,"M243 260 Q280 224 359 268 Q399 217 408 260 Q393 295 368 305 L360 433 H278 L277 311 Q233 302 243 260Z"],
  "fs-solar-helm":[-149,-194,307,227,"M197 249 Q221 195 312 245 Q351 197 359 244 Q354 270 331 285 L326 423 H236 L236 289 Q199 277 197 249Z"],
  // The ranger and mage icons face left. Mirror in local space so the cutout and lining stay registered.
  "fs-ember-hood":[122,-219,-304,275,"M60 282 Q83 229 124 200 Q137 196 218 244 Q258 268 258 300 Q258 318 222 345 Q191 379 141 410 L128 381 Q137 344 94 317 Q64 302 60 282Z"],
  "fs-solar-hood":[145,-214,-310,273,"M77 300 Q142 235 221 177 L236 199 L249 181 Q355 274 318 310 Q312 319 265 331 Q226 351 178 409 L148 397 Q173 350 121 325 Q86 312 77 300Z"],
  "hw-maple-helm":[-197,-212,325,256,"M235 331 Q250 254 358 285 L388 308 Q430 247 443 329 L413 359 L411 494 H306 V358Z"],
  "hw-slate-hood":[-158,-207,300,265,"M131 309 Q159 247 223 198 Q307 124 326 149 L362 205 Q321 281 329 318 L251 368 Q228 350 177 342 Q136 332 131 309Z"],
  "hw-maple-hood":[-172,-216,332,285,"M158 327 Q185 257 245 226 Q364 170 413 202 Q333 242 362 312 L361 341 Q326 359 292 387 L218 377 Q164 348 158 327Z"],
};
// The gold edge is the near lip. The upturned underside belongs behind the hair.
const wheatLip = "M0 0 H424 V228 L380 265 C360 223 308 264 266 277 Q211 296 160 322 Q66 363 12 343 L0 358Z";
// The inner edge of each gold brim in native sprite pixels. Keep the lining
// behind the head, including the high, upturned tip on the far side.
const mageBrims:Record<string,[number,number,number,number,string]>={
  "cc-guard-hat":[164,-249,-330,233,"M0 0H464V328L444 329 Q419 356 366 365 L346 365 L342 329 Q299 352 250 334 C147 289 103 254 49 276 L29 293H0Z"],
  "wt-guard-hat":[164,-242,-330,220,"M0 0H464V315L443 316 Q435 330 409 340 L398 375 L370 401 L356 357 Q286 392 211 349 C144 310 93 261 44 281 L30 299H0Z"],
  "fs-ember-hat":[162,-234,-327,191,"M0 0H464V346L443 345 Q437 333 409 348 C283 414 198 255 99 267 Q47 270 29 315 H0Z"],
  "fs-solar-hat":[158,-235,-320,190,"M0 0H464V356L455 356 C289 422 215 238 44 306 Q26 313 18 336 H0Z"],
  "hw-maple-hat":[-151,-234,315,211,"M0 0H512V291L481 290 C466 222 397 274 336 324 S231 408 139 395 Q66 385 42 403 H0Z"],
  "hw-slate-hat":[-152,-239,318,218,"M0 0H418V235L389 233 C381 165 329 214 281 265 Q202 332 55 329 L37 332H0Z"],
};
// G7.128 · The gold lip sits above the fringe. The lining and far side sit
// behind it. Trace the opening in the original 256px space before mirroring.
const fittedCaps:Record<string,{x:number;y:number;w:number;h:number;rim?:string;opening?:string}>={
  "cv-warden-helm":{x:-163,y:-204,w:298,h:231,opening:"M122 147 L139 131 L185 150 L204 132 L206 182 L195 198 L194 256 H135 L134 194 L121 186Z"},
  "cv-warden-hat":{x:-159,y:-254,w:330,h:237,rim:"M0 0H256V159L235 150 Q212 135 174 155 Q60 219 17 205 H0Z"},
  "cv-warden-hood":{x:-147,y:-188,w:307,h:271,opening:"M91 176 Q116 141 127 114 Q145 92 182 83 Q208 95 206 116 L201 144 L212 184 Q210 196 168 204 L146 219 Q122 206 103 202Z"},
  "cv-explorer-helm":{x:137,y:-200,w:-267,h:219,opening:"M39 139 Q61 116 86 136 Q116 113 144 129 L145 158 L126 178 L118 256 H55 L63 174 L51 156 L50 139Z"},
  "wr-ram-helm":{x:143,y:-192,w:-285,h:218,opening:"M59 125 Q80 127 94 155 Q114 124 162 128 Q159 159 135 173 L119 250 H73 L71 174 Q60 165 59 125Z"},
  "pb-sunbell-helm":{x:128,y:-204,w:-263,h:223,opening:"M41 135 Q52 130 79 153 Q129 118 154 133 Q161 168 125 181 L106 250 H60 L60 184 L50 171 L50 144Z"},
  "cv-prism-witch-hat":{x:-162,y:-246,w:326,h:231,rim:"M0 0H256V181L235 169 C212 150 164 183 132 203 Q80 233 23 203 L0 212Z"},
  "pb-pollen-witch-hat":{x:-146,y:-250,w:314,h:226,rim:"M0 0H256V232H151 Q112 201 69 185 Q36 173 21 191 H0Z"},
  "cv-cave-ranger-hood":{x:161,y:-181,w:-309,h:281,opening:"M55 94 Q74 77 86 76 Q123 92 131 113 L153 140 Q156 159 143 160 Q105 164 95 182 Q80 163 49 154 Q43 148 54 129 Q61 117 55 94Z"},
  "pb-pollen-hood":{x:153,y:-187,w:-292,h:270,opening:"M36 105 Q51 84 70 75 L118 98 Q146 133 158 157 Q155 177 131 179 Q104 181 94 200 Q87 181 57 179 Q38 178 36 164 Q59 131 36 105Z"},
};
function drawFittedCap(c:Ctx,crown:Sprite,back:boolean){
  const f=fittedCaps[crown.id]!;
  c.save();c.translate(f.x,f.y);c.scale(f.w/256,f.h/256);
  if(!back)c.clip(new Path2D(f.opening ? "M0 0H256V256H0Z "+f.opening : f.rim!),"evenodd");
  c.drawImage(crown.image,0,0,256,256);c.restore();
}
export function forestHatBack(crown:Sprite){
  if(crown.id.startsWith("pr-"))return (c:Ctx)=>plumHead(c,crown,true);
  if(crown.id.startsWith("mm-eclipse-"))return (c:Ctx)=>eclipse.windHead(c,crown,true);
  if(crown.id.startsWith("sw-"))return (c:Ctx)=>wreck.windHead(c,crown,true);
  if(crown.id.startsWith("fg-"))return (c:Ctx)=>frost.windHead(c,crown,true);
  if(crown.id.startsWith("jc-seal45-"))return (c:Ctx)=>jadecrag45.windHead(c,crown,true);
  if(crown.id.startsWith("iq-"))return (c:Ctx)=>quarry.windHead(c,crown,true);
  if(crown.id.startsWith("sv-assassin-"))return (c:Ctx)=>veil.windHead(c,crown,true);
  if(crown.id.startsWith("tp-stormseal-"))return (c:Ctx)=>storm.windHead(c,crown,true);
  if(crown.id.startsWith("bp-"))return (c:Ctx)=>pineHead(c,crown,true);
  if(crown.id.startsWith("wr-") && crown.id!=="wr-ram-helm")return (c:Ctx)=>windHead(c,crown,true);
  if(fittedCaps[crown.id])return (c:Ctx)=>drawFittedCap(c,crown,true);
  // The open ends must curl behind short hair at the temples.
  if(crown.id==="fs-sun-band")return (c:Ctx)=>project(c,crown.image,profiles["fs-sun-band"]!,true);
  if(crown.id==="wb-crest")return (c:Ctx)=>c.drawImage(crown.image,18,60,388,303,-147,-218,284,173);
  if(crown.id==="ag-crest")return (c:Ctx)=>fittedShell(c,crown.image,crown.id,"back");
  if(crown.id==="cc-guard-helm" || crown.id==="wt-guard-helm")return (c:Ctx)=>
    fill(c,"M-85 -82 Q11 -144 88 -91 L79 -20 L73 -6 L44 -10 L-39 -9Z","#321f1c",false);
  if(covers[crown.id] && crown.id.endsWith("-helm") && crown.id!=="hw-maple-helm")return (c:Ctx)=>
    fill(c,"M-99 -90 Q-5 -158 100 -100 L90 -17 L56 3 L-46 -8Z","#321f1c",false);
  const brim=mageBrims[crown.id];
  if(crown.id==="hw-slate-helm")return (c:Ctx)=>fill(c,"M-65 -77 Q0 -117 92 -94 L89 -33 L74 -15 L-34 -47Z","#291915",false);
  if(!brim)return;
  const [x,y,w,h]=brim;
  return (c:Ctx)=>{
    // Only the underside needs the rear pass. Overlap beneath the solid trim.
    const cut = Math.floor(crown.image.naturalHeight * .43);
    const hBack = h * (1 - cut / crown.image.naturalHeight);
    c.save();
    c.translate(x,y+h-hBack);
    if(w<0)c.scale(-1,1);
    c.drawImage(crown.image,0,cut,crown.image.naturalWidth,crown.image.naturalHeight-cut,0,0,Math.abs(w),hBack);
    c.restore();
  };
}
// Seat the brow on the rig, then fit each cheek plate at its own hinge.
// Uniform scaling of the inventory drawing would cover the near eye.
function slateHelm(c:Ctx, image:HTMLImageElement){
  function plate(x:number,sx:number,d:string){
    c.save();
    c.translate(x,-202);
    c.scale(sx,.46);
    c.clip(new Path2D(d));
    c.drawImage(image,0,0);
    c.restore();
  }
  plate(-164,.548,"M0 140 H144 L186 202 L196 270 L286 313 L282 365 L287 460 H0Z");
  plate(-178,.687,"M0 0 H480 V460 H347 L358 310 L391 283 L396 253 L357 269 L355 311 L345 324 L321 310 L318 270 L197 244 L128 251 Q88 266 59 298 H0Z");
}
// A three-quarter face has a longer near temple and a foreshortened far
// temple. Project the metal onto that curve once per sprite. The native
// pixel clips remove only the band that would run behind the skull.
const profiles:Record<string,[number,number,number,number,number,number,number,string]>={
  // source centre, brow X, Y, near scale, far scale, height scale, slope
  "fs-sun-band":[158,40,-185,.955,.289,.563,.058,"M0 0H324V199L305 211 Q273 171 197 171 L158 215 L122 171 Q42 172 18 214 L10 211 L2 191Z"],
  "cc-diadem":[192,38,-184,.88,.376,.48,.05,"M12 147L54 139L64 121L111 137L135 108L192 98L239 107L260 141L308 122L326 146L361 142V324H12Z"],
  "wt-diadem":[190,40,-193,.884,.395,.55,.058,"M0 0H378V236L336 228 Q294 195 193 196 Q86 189 39 234L0 242Z"],
};
const projection=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
const rearProjection=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
function project(c:Ctx, image:HTMLImageElement, fit:typeof profiles[string],back=false){
  const cache=back?rearProjection:projection;
  let tex=cache.get(image);
  if(!tex){
    tex=document.createElement("canvas");tex.width=640;tex.height=600;
    const cc=tex.getContext("2d")!;
    const [centre,x,y,near,far,scale,slope,clip]=fit;
    cc.scale(2,2);cc.translate(180,250);
    const source=document.createElement("canvas");
    source.width=image.naturalWidth;source.height=image.naturalHeight;
    const sc=source.getContext("2d")!;
    sc.clip(new Path2D(back?"M0 185 H324 V290 H0Z":clip));
    sc.drawImage(image,0,0);
    // A smooth change in scale through the jewel avoids a seam at the nose.
    const map=(u:number)=>x+u*(near+far)/2-(near-far)/2*(Math.hypot(u,30)-30);
    const left=Math.ceil(map(-centre)*2),right=Math.floor(map(source.width-centre)*2);
    let u=-centre;
    for(let px=left;px<right;px++){
      while(map(u)<(px+.25)/2)u+=.25;
      const z=u/centre;
      const rise=slope*(px/2-x)+12*z*z;
      cc.drawImage(source,centre+u,0,.5/(u>0?far:near),source.height,px/2,y+rise,.5,source.height*scale);
    }
    cache.set(image,tex);
  }
  c.drawImage(tex,-180,-250,320,300);
}
// Oakheart is an open circlet. Only the engraved brow belongs in front
// of the fringe. Tuck the two open ends behind the head at the temples.
const oakProfile:typeof profiles[string]=[121,39,-209,1.29,.435,.76,.055,
  "M0 0H256V184L226 178Q219 144 155 151L121 168L94 150Q44 146 26 177L0 187Z"];
export function clericOakCrown(c:Ctx,image:HTMLImageElement,back=false){
  project(c,image,oakProfile,back);
}

// The 480px mushroom gills face down, behind the hair. Follow the curved
// lip with the front pass, keeping the entire underside in the rear pass.
let mushroomBrim:Path2D|undefined;
export function clericSporeHat(c:Ctx,image:HTMLImageElement,back=false){
  c.save();
  c.translate(-157,-248);
  c.scale(318/480,211/480);
  if(!back)c.clip(mushroomBrim??=new Path2D("M0 0H480V334L448 323C423 246 343 316 280 347Q171 443 45 419L0 432Z"));
  c.drawImage(image,0,0);
  c.restore();
}
export function forestCrown(c:Ctx, crown:Sprite) {
  if(crown.id.startsWith("pr-"))return plumHead(c,crown);
  if(crown.id.startsWith("mm-eclipse-"))return eclipse.windHead(c,crown);
  if(crown.id.startsWith("sw-"))return wreck.windHead(c,crown);
  if(crown.id.startsWith("fg-"))return frost.windHead(c,crown);
  if(crown.id.startsWith("jc-seal45-"))return jadecrag45.windHead(c,crown);
  if(crown.id.startsWith("iq-"))return quarry.windHead(c,crown);
  if(crown.id.startsWith("sv-assassin-"))return veil.windHead(c,crown);
  if(crown.id.startsWith("tp-stormseal-"))return storm.windHead(c,crown);
  if(crown.id.startsWith("bp-"))return pineHead(c,crown);
  if(crown.id.startsWith("wr-") && crown.id!=="wr-ram-helm")return windHead(c,crown);
  if(crown.id==="wtfb-crown"){
    // Hide the far half of the circlet behind the hair. Only the front brow and tusks show.
    c.save();c.translate(-84,-151);c.rotate(-.024);c.scale(.82,.57);c.translate(0,-40);
    c.clip(new Path2D("M0 32 H54 L46 70 Q45 90 62 99 L108 108 L128 91 L148 108 L193 100 Q212 91 210 69 L201 32 H256 V218 H0Z"));
    c.drawImage(crown.image,0,0);c.restore();return;
  }
  if(crown.id==="fsq-crown"){c.drawImage(crown.image,-74,-160,204,85);return;}
  if(crown.id==="guardian-crown"){
    c.save();
    c.translate(6,3);
    c.rotate(-.036);
    c.drawImage(crown.image,-107,-162,199,80);
    c.restore();return;
  }
  if(crown.id==="oakheart-crown"){
    c.drawImage(crown.image,0,35,256,187,-130,-175,260,141);
    return;
  }
  if(fittedCaps[crown.id])return drawFittedCap(c,crown,false);
  if(crown.id==="ag-crest" || crown.id==="ag-diadem" || crown.id==="wb-diadem")return fittedShell(c,crown.image,crown.id);
  const profile=profiles[crown.id];
  if(profile)return project(c,crown.image,profile);
  if(crown.id==="hw-slate-helm"){c.save();c.translate(4,-10);c.scale(.914,.91);slateHelm(c,crown.image);c.restore();return;}
  const brim=mageBrims[crown.id];
  if(brim){
    const [x,y,w,h,edge]=brim;
    c.save();
    c.translate(x,y);
    c.scale(w/crown.image.naturalWidth,h/crown.image.naturalHeight);
    c.clip(new Path2D(edge));
    c.drawImage(crown.image,0,0);
    c.restore();
    return;
  }
  const cover=covers[crown.id];
  if(cover){
    const [x,y,w,h,opening]=cover;
    c.save();
    c.translate(x,y);
    c.scale(w/crown.image.naturalWidth,h/crown.image.naturalHeight);
    if(opening)c.clip(new Path2D("M0 0H520V520H0Z "+opening),"evenodd");
    c.drawImage(crown.image,0,0);
    c.restore();
    return;
  }
  if(crown.id==="wb-crest"){
    c.save();c.translate(-147,-218);c.scale(284/388,173/303);c.translate(-18,-60);
    c.clip(new Path2D(wheatLip));c.drawImage(crown.image,0,0);c.restore();return;
  }
  if(crown.id==="cc-crest"){
    // Place the knot behind the fringe, keeping both tails clear of the eyes.
    c.save();c.scale(-1,1);c.drawImage(crown.image,11,46,326,255,-119,-154,237,118);c.restore();return;
  }
  if(crown.id==="wt-crest"){
    c.drawImage(crimsonCrest(crown.image),-120,-220,240,240);
    return;
  }
  if(crown.id==="fs-slate-helm"){
    // This sprite includes a painted face. Use only the horns, metal and visor.
    c.save();
    c.translate(-125,-165);
    c.clip(new Path2D("M31 100 C11 96 4 55 27 31 C46 10 77 8 102 36 Q132 21 158 38 C188 -2 231 28 229 77 L237 77 Q235 96 215 99 Q204 84 183 83 L166 100 L142 87 Q112 91 94 111 Q84 123 73 124 L66 152 L56 174 L38 160 L31 163 L38 111Z"));
    c.drawImage(crown.image,0,0);
    c.restore();
    return;
  }
  if(crown.id==="fs-maple-band"){
    c.save();
    c.translate(-259,-172);
    const mask=new Path2D("M139 106 L157 100 L148 88 L187 91 L175 71 L199 79 L201 53 L217 78 L235 67 L235 84 Q300 66 354 116 L359 138 Q327 100 233 118 L214 142 L199 119 L169 131 L177 114Z");
    c.clip(mask);
    c.drawImage(crown.image,134,45);
    c.restore();
    return;
  }
  c.drawImage(crown.image,-112,-143,214,69);
}


// The collar has the same anchor for every coat. Its opening is painted behind
// the chin, inside the garment; a dark inventory cavity is never a skin layer.
function neckBridge(c:Ctx,r:Rig,tone:number){
  const colors=skinPalette[tone]??skinPalette[0]!;
  pivot(c,r.chest);
  const g=c.createLinearGradient(-23,-122,22,-101);
  colors.forEach((color,i)=>g.addColorStop(i/2,color));
  // Upper edge is hidden behind the head. Lower edge overlaps the collar.
  const shape="M-23 -139 Q0 -145 25 -137 L27 -92 Q2 -84 -25 -92Z";
  c.fillStyle=g;c.fill(new Path2D(shape));c.restore();
}
// Rounded continuous forearm and covered upper sleeve. Only the actual
// sleeve cuff is outlined, rather than drawing a second disconnected arm.
function coatSleeve(c:Ctx,r:Rig,side:"left"|"right",base:Base,colors:readonly [string,string,string],cuff?:string,long=false,reach=.76) {
  const b=r[side];
  if(!long)base.arm(c,b,side==="left"?1:0,false,false);
  if(long){
    // The tower coat's sleeve reaches the wrist. Stroke the bent arm as
    // one shape, so the elbow does not acquire an artificial seam.
    c.save();
    const coversBook="cover" in b && !!b.cover;
    const path=new Path2D(`M${b.shoulder.x} ${b.shoulder.y}L${b.elbow.x} ${b.elbow.y}`+(coversBook?"":`L${b.hand.x} ${b.hand.y}`));
    const g=c.createLinearGradient(b.elbow.x-14,b.elbow.y-12,b.elbow.x+14,b.elbow.y+12);
    colors.forEach((color,i)=>g.addColorStop(i/2,color));
    c.lineCap="round";c.lineJoin="round";c.strokeStyle="#382824";c.lineWidth=35;c.stroke(path);
    c.strokeStyle=g;c.lineWidth=29;c.stroke(path);c.restore();
    if(!coversBook && cuff){
      c.save();c.translate(b.hand.x,b.hand.y);c.rotate(Math.atan2(b.elbow.y-b.hand.y,b.elbow.x-b.hand.x));
      towerCuff(c);
      c.restore();
    }
    return;
  }
  pivot(c,b.shoulder);
  const length=Math.hypot(b.elbow.x-b.shoulder.x,b.elbow.y-b.shoulder.y);
  const end=Math.max(18,length*reach);
  const g=c.createLinearGradient(0,-18,0,18);
  colors.forEach((color,i)=>g.addColorStop(i/2,color));
  const shape=new Path2D(`M-8 -16 Q-19 0 -8 16 L4 18 L${end} 14 Q${end+4} 0 ${end} -14 L8 -17Z`);
  c.fillStyle=g;c.fill(shape);c.lineWidth=2.2;c.strokeStyle="#3b251c";c.stroke(shape);
  if(cuff){
    const band=new Path2D(reach>.8
      ? `M${end-8} -15 Q${end-3} -17 ${end+3} -14 Q${end+7} 0 ${end+3} 14 Q${end-3} 17 ${end-8} 15 Q${end-4} 0 ${end-8} -15Z`
      : `M${end-8} -15 Q${end-3} -17 ${end+3} -14 L${end+3} 14 Q${end-3} 17 ${end-8} 15Z`);
    c.fillStyle=cuff;c.fill(band);c.stroke(band);
    if(reach>.8){
      c.translate(end,0);
      fill(c,"M-6 -12 Q-3 -4 -4 6 L3 4 L2 -8Z","#ffe9ba",false);
    }
  }
  c.restore();
}

function withNeck<T extends {chest(c:Ctx,r:Rig):void}>(coat:T,tone:number):T {
  return {...coat,chest(c:Ctx,r:Rig){neckBridge(c,r,tone);coat.chest(c,r);}};
}
// Front rim follows the V in the original armour. Vary its height with
// the cut, without changing the face socket or the shoulder offsets.
function standingCollar(c:Ctx, base:string, trim:string){
  fill(c,"M-29 -116 Q-14 -106 4 -105 L10 -90 L16 -104 L26 -108 L27 -92 L11 -83 Q-16 -85 -28 -96Z",base);
  const lip=new Path2D("M-27 -114 Q-13 -106 3 -104 L10 -88 L17 -103 L26 -107");
  c.strokeStyle=trim;c.lineWidth=3;c.stroke(lip);
  fill(c,"M-25 -108 Q-14 -102 1 -101 L3 -96 L-19 -101Z","#ffffff38",false);
}
export function forestJacket(top:Sprite, base:Base,tone=0) {
  const source=base;
  if(tone)base={...source,arm:(c,b,j,on,wrap)=>source.arm(c,b,j,on,wrap,tone)};
  if(top.id.startsWith("pr-"))return withNeck(plumJacket(top,base),tone);
  if(top.id.startsWith("mm-eclipse-"))return withNeck(eclipse.windJacket(top,base,tone),tone);
  if(top.id.startsWith("sw-"))return wreck.windJacket(top,base,tone);
  if(top.id.startsWith("fg-"))return frost.windJacket(top,tone);
  if(top.id.startsWith("jc-seal45-"))return jadecrag45.windJacket(top,tone);
  if(top.id.startsWith("iq-"))return quarry.windJacket(top,tone);
  if(top.id.startsWith("sv-assassin-"))return veil.windJacket(top,base,tone);
  if(top.id.startsWith("tp-stormseal-"))return storm.windJacket(top,base,tone);
  if(top.id.startsWith("bp-"))return withNeck(pineJacket(top,base),tone);
  if(top.id.startsWith("wr-jacket-"))return withNeck(windJacket(top,base),tone);
  if(top.id==="wtfb-cuirass")return guardianCoat(top.image,base,tone,true,true);
  if(top.id==="fsq-cuirass")return guardianCoat(top.image,base,tone,true);
  if(top.id==="guardian-cuirass")return guardianCoat(top.image,base,tone);
  if(top.id==="top.training-shirt")return withNeck(trainingCoat(top.image,base,tone),tone);
  if(top.id==="oakheart-cuirass" || top.id==="cv-warden-coat" || top.id==="cv-explorer-jacket" || top.id==="pb-meadow-coat")return withNeck(fieldCoat(top,base,tone),tone);
  if(top.id==="hw-slate-body")return withNeck(cliffCoat(top.image,base,tone),tone);
  if(top.id==="ag-coat")return withNeck(rootwatchCoat(top.image,base,tone),tone);
  if(top.id==="wb-coat")return withNeck(wardenCoat(top.image,base,tone),tone);
  if(top.id==="cc-coat")return withNeck(caravanCoat(top.image,base,tone),tone);
  if(top.id==="wt-coat")return withNeck(towerCoat(top.image,base,tone),tone);
  if(top.id==="fs-slate-vest")return withNeck(slateTorso(top.image,base,tone),tone);
  const fit=jacket[top.id as keyof typeof jacket];
  const image=top.image;
  function pad(c:Ctx,r:Rig,j:0|1) {
    const shoulder=j ? r.left.shoulder : r.right.shoulder;
    const [x,y]=fit.pads[j];
    const roll=shoulder.a-r.chest.a-fit.arms[j][2];
    c.save();
    c.translate(shoulder.x,shoulder.y);
    c.rotate(r.chest.a*deg + .32*Math.sin(roll*deg));
    c.scale(.51,.51);
    c.drawImage(image,j*160,464,160,128,-x,-y,160,128);
    c.restore();
  }
  return {
    chest(c:Ctx,r:Rig) {
      neckBridge(c,r,tone);
      pivot(c,r.chest);
      fill(c,"M-52 -88 Q-36 -121 1 -109 Q43 -117 50 -77 L32 -36 L34 -14 H-35Z",fit.color);
      c.scale(.54,.57);
      c.translate(-fit.torso[0],-fit.torso[1]);
      c.drawImage(image,0,0,256,304,0,0,256,304);
      if(top.id==="hw-fin-collar"){
        insetNeck(c,tone,"M103 2 H187 L184 57 L165 69 L158 83 L148 64 L104 45Z",103,187,42);
      }else{
        insetNeck(c,tone,"M86 -33 H170 L167 28 L148 37 L144 55 L135 33 L86 19Z",86,170,19);
      }
      c.restore();
      if(top.id==="hw-fin-collar"){pivot(c,r.chest);standingCollar(c,"#164747","#ffce72");c.restore();}
      pad(c,r,1);
    },
    arm(c:Ctx,r:Rig,side:"left"|"right") {
      const j=side==="left" ? 1 : 0;
      const b=r[side];
      const [x,y,angle]=fit.arms[j];
      base.arm(c,b,j,false,false);
      pivot(c,b.shoulder);
      c.scale(Math.max(.52,Math.hypot(b.elbow.x-b.shoulder.x,b.elbow.y-b.shoulder.y)/50),1);
      fill(c,"M-7 -17 Q-22 1 -7 17 L31 17 Q38 0 32 -17Z",fit.color);
      c.rotate(-angle*deg);
      c.scale(.51,.51);
      c.drawImage(image,128*j,304,128,160,-x,-y,128,160);
      c.restore();
      if(!j) pad(c,r,j);
    }
  };
}

export function forestTrousers(legs:Sprite,base:Base,top:boolean) {
  if(legs.id.startsWith("pr-"))return plumLegs(legs,top);
  if(legs.id.startsWith("mm-eclipse-"))return eclipse.windLegs(legs,base,top);
  if(legs.id.startsWith("sw-"))return wreck.windLegs(legs,base,top);
  if(legs.id.startsWith("fg-"))return frost.windLegs(legs,top);
  if(legs.id.startsWith("jc-seal45-"))return jadecrag45.windLegs(legs,top);
  if(legs.id.startsWith("iq-"))return quarry.windLegs(legs,top);
  if(legs.id.startsWith("sv-assassin-"))return veil.windLegs(legs,base,top);
  if(legs.id.startsWith("tp-stormseal-"))return storm.windLegs(legs,base,top);
  if(legs.id.startsWith("bp-"))return pineLegs(legs,base,top);
  if(legs.id.startsWith("wr-trousers-"))return windLegs(legs,base,top);
  if(legs.id==="wtfb-legs"||legs.id==="fsq-legs")return fieldLegs(legs,base,top);
  if(legs.id==="guardian-legs")return fieldLegs(legs,base,top);
  if(legs.id==="oakheart-breeches" || legs.id==="cv-warden-legs" || legs.id==="cv-explorer-trousers" || legs.id==="pb-meadow-trousers")return fieldLegs(legs,base,top);
  if(legs.id==="bottom.training-pants")return trainingLegs(legs.image,base,top);
  if(legs.id==="hw-maple-legs"||legs.id==="hw-slate-legs")return hollowLegs(legs,base,top);
  if(legs.id==="ag-legs"||legs.id==="wb-legs"||legs.id==="cc-legs"||legs.id.startsWith("fs-")||legs.id==="wt-legs")return stairsLegs(legs,base,top);
  const fit=pants[legs.id as keyof typeof pants];
  return (c:Ctx,r:Rig) => {
    for (const j of [1,0] as const) {
      const b=j ? r.far : r.near;
      // Retain the shared ankle, boot and cuff, with no color filters.
      base.lower(c,b,j,false);
      pivot(c,b.hip,90);
      fill(c,"M-22 3 Q-19 -15 0 -15 Q20 -15 22 4 L24 60 Q20 74 1 75 Q-21 74 -24 59Z",fit.color);
      const [x,y,angle]=fit.hip[j];
      c.rotate((90-angle)*deg);
      c.scale(.44,.50);
      c.drawImage(legs.image,160*j,0,160,176,-x,-y,160,176);
      c.restore();
    }
    pivot(c,r.root);
    fill(c,"M-43 -10 Q0 -24 43 -11 L47 22 Q2 33 -47 20Z",fit.color,false);
    if(!top) fill(c,"M-48 -3 Q0 5 48 -4 L50 13 Q0 22 -50 13Z",fit.color);
    c.restore();
  };
}

// Independent cuts for the two shoulder sockets, front panel and trouser legs.
// The boots and forearms come from the common rig, including when only one piece is worn.
function slateTorso(image:HTMLImageElement,base:Base,tone:number){
  function pad(c:Ctx,r:Rig,far:boolean){
    const b=far?r.left:r.right;
    c.save();
    c.translate(b.shoulder.x,b.shoulder.y);
    c.rotate(r.chest.a*deg);
    c.scale(far?-.57:.62,.58);
    c.translate(-72,-73);
    c.clip(new Path2D("M3 2 H107 L137 92 L86 128 L14 161Z"));
    c.drawImage(image,0,0);c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      pad(c,r,true);
      pivot(c,r.chest);
      fill(c,"M-37 -68 L-29 -106 H31 L40 -68 L38 15 H-36Z","#383446");
      c.scale(.55,.56);c.translate(-158,-222);
      c.save();c.clip(new Path2D("M84 11 H236 L246 168 L280 302 H42 L77 173Z"));
      c.drawImage(image,0,0);c.restore();
      insetNeck(c,tone,"M119 -27 H199 L202 34 Q195 54 175 63 Q144 58 127 32Z",119,199,18);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      coatSleeve(c,r,side,base,["#332b34","#776362","#473940"],"#a18151");
      if(side==="right")pad(c,r,false);
    }
  };
}
function stairsLegs(piece:Sprite,base:Base,top:boolean){
  const amber=piece.id==="ag-legs";
  const mill=piece.id==="wb-legs";
  const camp=piece.id==="cc-legs";
  const tower=piece.id==="wt-legs";
  const slate=amber||mill||camp||tower||piece.id==="fs-slate-legs";
  return (c:Ctx,r:Rig)=>{
    for(const j of [1,0] as const){
      const leg=j?r.far:r.near;
      base.lower(c,leg,j,false);
      pivot(c,leg.hip,90);
      fill(c,"M-21 2 Q-9 -15 21 3 L25 54 Q20 70 0 71 Q-22 70 -25 54Z",slate?"#51362d":"#702a23");
      if(amber)c.drawImage(piece.image,j?204:59,70,143,310,-33,-6,66,94);
      else if(mill)c.drawImage(piece.image,j?214:73,56,140,344,-34,-7,68,90);
      else if(camp)c.drawImage(piece.image,j?186:43,80,j?135:143,259,-34,-7,68,93);
      else if(tower)c.drawImage(piece.image,j?199:41,80,157,290,-34,-7,68,93);
      else c.drawImage(piece.image,j*162,54,162,slate?244:257,-32,-6,64,91);
      c.restore();
    }
    pivot(c,r.root);
    fill(c,"M-44 0 Q0 -24 44 0 L44 15 H-44Z",slate?"#51362d":"#702a23",false);
    if(!top&&amber)c.drawImage(piece.image,125,19,153,56,-46,-12,92,28);
    else if(!top&&mill)c.drawImage(piece.image,114,16,196,67,-46,-12,92,30);
    else if(!top&&camp)c.drawImage(piece.image,92,16,196,65,-46,-12,92,30);
    else if(!top&&tower)c.drawImage(piece.image,108,18,180,61,-46,-12,92,30);
    else if(!top)c.drawImage(piece.image,65,10,195,66,-49,-15,98,34);
    c.restore();
  };
}

// Separate moving shoulder plates from the belted chest. The shared base supplies forearms.
function towerCoat(image:HTMLImageElement,base:Base,tone:number){
  function pad(c:Ctx,r:Rig,far:boolean){
    const joint=far?r.left.shoulder:r.right.shoulder;
    c.save();c.translate(joint.x,joint.y);c.rotate(r.chest.a*deg);
    c.scale(far?-.43:.475,.42);c.translate(-99,-123);
    c.clip(new Path2D("M10 55 L109 48 L182 108 L134 176 L94 205 L20 219Z"));
    c.drawImage(image,0,0);c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      pad(c,r,true);pivot(c,r.chest);
      fill(c,"M-53 -75 L-30 -104 H31 L47 -76 L37 -34 L39 15 H-38 L-41 -42Z","#302326");
      // Flared sides sit over the hip seams of wide trousers.
      fill(c,"M-39 -19 Q-60 -8 -66 32 L-22 38 H26 L67 33 Q61 -7 37 -20Z","#4c352d");
      fill(c,"M-38 -15 L-61 30 L-41 29 L-27 2 M35 -14 L61 33 L41 32 L29 7Z","#253037",false);
      c.scale(.555,.47);c.translate(-207,-266);
      c.save();c.clip(new Path2D("M117 17 H276 L298 99 L274 173 L277 256 L321 367 H69 L129 249 L135 189 L121 162 L147 110 L111 72Z"));
      c.drawImage(image,0,0);
      c.restore();
      insetNeck(c,tone,"M162 -41 H250 V53 L235 78 L215 86 L159 51Z",157,250,27);
      // High collar on top of the throat, behind the pauldron. The upper
      // front edge rises at the sides while the V reveals the dark lining.
      fill(c,"M144 25 Q180 46 242 44 L256 35 L249 82 L223 101 L177 81Z","#402422",false);
      const trim=c.createLinearGradient(146,26,247,93);
      ["#c07a37","#ffe4a3","#d5913d","#ffdb8b"].forEach((v,i)=>trim.addColorStop(i/3,v));
      const rim=new Path2D("M142 17 Q164 33 206 41 L223 87 L237 49 L259 33 L254 76 L228 98 Q172 88 142 61Z");
      c.fillStyle=trim;c.fill(rim);c.lineWidth=4.4;c.strokeStyle="#3b1d18";c.stroke(rim);
      fill(c,"M148 29 Q174 44 201 48 L215 87 Q167 76 147 59Z","#702c23",false);
      fill(c,"M149 31 L176 43 L199 49 L203 63 L173 55Z","#b35031",false);
      fill(c,"M242 53 L254 45 L250 72 L233 86Z","#8d3928",false);
      fill(c,"M152 25 L194 39 L170 34Z","#fff4cc",false);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      coatSleeve(c,r,side,base,["#252f32","#526364","#343b3c"],"#b99352",true);
      if(side==="right")pad(c,r,false);
    }
  };
}

// G6.59 · scarf and wheel buckle travel with the torso. Sleeves pivot at their own shoulder.
function caravanCoat(image:HTMLImageElement,base:Base,tone:number){
  const shoulder=new Path2D("M8 207 L29 120 L49 67 L124 48 L150 119 L107 149 L109 202 L73 252 L7 226Z");
  const chest=new Path2D("M76 78 L139 10 H255 L287 81 L257 135 L269 223 L315 319 L194 351 L60 320 L120 226 L110 155 L147 122Z");
  function pad(c:Ctx,r:Rig,far:boolean){
    const joint=far?r.left.shoulder:r.right.shoulder;
    c.save();c.translate(joint.x,joint.y);c.rotate(r.chest.a*deg);
    c.scale(far?-.44:.50,.44);c.translate(-93,-116);
    // The cream cuff belongs to the moving upper arm on long reaches.
    const reach=Math.abs(joint.a-r.chest.a-(far?81:111));
    c.beginPath();c.rect(0,0,180,Math.max(153,252-Math.max(0,reach-12)*3.5));c.clip();
    c.clip(shoulder);c.drawImage(image,0,0);c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      pad(c,r,true);pivot(c,r.chest);
      fill(c,"M-40 -68 L-31 -100 H32 L41 -69 L39 15 H-38Z","#522e21");
      // Rear fold tucks beneath the hair and connects the two shoulders.
      fill(c,"M-38 -95 Q-36 -121 -20 -119 L19 -114 Q33 -110 34 -94 L19 -80 L-27 -82Z","#104641");
      c.scale(.53,.48);c.translate(-194,-250);
      c.save();c.clip(chest);c.drawImage(image,0,0);c.restore();
      insetNeck(c,tone,"M150 -35 H236 L232 35 Q230 55 216 64 Q186 62 149 36Z",150,233,20);
      fill(c,"M137 21 Q170 45 208 50 Q228 49 239 30 Q237 59 216 70 Q166 60 137 37Z","#107b74");
      fill(c,"M147 32 Q169 46 202 54 Q179 55 155 43Z","#62d6bd",false);
      fill(c,"M155 37 L169 44 L158 41Z","#c6ffe1",false);
      fill(c,"M178 56 Q224 73 235 43 L218 68Z","#07544c",false);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      coatSleeve(c,r,side,base,["#49291b","#9a5d3c","#5a3022"], "#d9bb89");
      if(side==="right")pad(c,r,false);
    }
  };
}
function wardenCoat(image:HTMLImageElement,base:Base,tone:number){
  const cape=new Path2D("M33 221 L43 138 L90 81 L139 57 L202 116 L129 181 L121 230 L83 213Z");
  const plate=new Path2D("M260 118 L309 62 L407 104 L410 218 L389 211 L396 275 L302 284 L302 183Z");
  const chest=new Path2D("M120 11 H305 L311 79 L262 125 L306 179 L299 272 L363 290 L355 417 H61 L60 289 L120 278 L114 237 L125 105 L110 107 L117 76Z");
  function pad(c:Ctx,r:Rig,far:boolean){
    const joint=far?r.left.shoulder:r.right.shoulder;
    c.save();c.translate(joint.x,joint.y);c.rotate(r.chest.a*deg);
    c.scale(far?.43:.465,.39);c.translate(far?-340:-115,-140);
    if(far)c.clip(new Path2D("M250 0 H440 V212 H250Z"));
    c.clip(far?plate:cape);c.drawImage(image,0,0);c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      pad(c,r,true);pivot(c,r.chest);
      fill(c,"M-40 -68 L-31 -100 H32 L41 -69 L39 15 H-38Z","#522e21");
      c.scale(.49,.405);c.translate(-217,-309);
      c.save();c.clip(chest);c.drawImage(image,0,0);c.restore();
      insetNeck(c,tone,"M166 -46 H270 L266 54 Q245 61 232 74 Q218 86 211 101 Q200 79 188 73 L168 62Z",166,270,40);
      // The front tufts overlap the base of the neck, keeping their texture.
      c.translate(0,-12);
      c.clip(new Path2D("M131 52 L151 42 Q164 50 178 57 Q197 62 212 93 Q232 59 262 54 L294 37 L303 66 L222 128 L188 113 L130 82Z"));
      c.drawImage(image,0,0);c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      coatSleeve(c,r,side,base,["#956b3d","#ffdfa1","#a46b41"], "#d7b889",false,.92);
      if(side==="right")pad(c,r,false);
    }
  };
}

// G6.74. Separate the birch pauldrons from the belted torso and leave the hands on the class rig.
function rootwatchCoat(image:HTMLImageElement,base:Base,tone:number){
  const padClip=new Path2D("M22 34H138L180 91L114 149L103 209L23 188Z");
  const front=new Path2D("M150 10H254V52L286 116L263 153L272 248L326 347L238 393L201 316L159 393L79 350L128 240L134 151L113 127L149 66Z");
  function pad(c:Ctx,r:Rig,far:boolean){
    const joint=far?r.left.shoulder:r.right.shoulder;
    c.save();c.translate(joint.x,joint.y);c.rotate(r.chest.a*deg);
    c.scale(far?-.47:.52,.42);c.translate(-111,-112);
    c.clip(new Path2D("M0 0 H220 V146 H0Z"));
    c.clip(padClip);c.drawImage(image,0,0);c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      pad(c,r,true);pivot(c,r.chest);
      fill(c,"M-41 -64 L-30 -98 H31 L41 -64 L36 12 H-38Z","#10483e");
      fill(c,"M-37 -16 L-61 32 L-25 39 L0 26 L32 38 L60 33 L37 -16Z","#163c34");
      c.scale(.49,.412);c.translate(-201,-286);
      c.save();c.clip(front);c.drawImage(image,0,0);c.restore();
      insetNeck(c,tone,"M156 -50 H248 L247 34 Q240 42 214 49 L201 67 L194 51 Q163 40 157 33Z",156,248,8);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      coatSleeve(c,r,side,base,["#123c36","#397a64","#205047"], "#b68c48");
      if(side==="right")pad(c,r,false);
    }
  };
}

// G6.4. The scarf wraps the neck, as on the approved Novice collar.
// Work in chest coordinates. Only the two upper anchors follow head motion.
function guardianCollar(c:Ctx, r:Rig, tone:number,solar=false){
  const a = r.chest.a * deg, tilt = (r.neck.a-r.chest.a) * deg;
  const dx=r.neck.x-r.chest.x,dy=r.neck.y-r.chest.y;
  const x=dx*Math.cos(a)+dy*Math.sin(a), y=dy*Math.cos(a)-dx*Math.sin(a);
  const edge=(u:number,v:number)=>
    [x+u*Math.cos(tilt)-v*Math.sin(tilt),y+u*Math.sin(tilt)+v*Math.cos(tilt)].join(" ");
  const line=(d:string,stops:string[],top:number,bottom:number)=>{
    const g=c.createLinearGradient(0,top,0,bottom);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    const p=new Path2D(d);
    c.fillStyle=g;c.fill(p);c.strokeStyle="#2c1912";c.lineJoin="round";c.lineWidth=2.2;c.stroke(p);
  };
  c.save();
  // Raised back fold and dark lining sit behind the throat.
  line("M-38 -96 Q-42 -112 -32 -119 Q-23 -125 -12 -121 L16 -117 Q33 -113 36 -102 L36 -94Z",
    solar?["#ec9e3f","#49252c","#251726"]:["#889d49","#4b5f25","#252615"],-123,-106);
  insetNeck(c,tone,`M${edge(-22,-14)} L${edge(13,-10)} Q11 -116 15 -102 L-1 -99 Q-16 -99 -23 -107Z`,-22,14,-118,2.25);
  // The lower seam disappears behind the front panel of the woven scarf.
  line("M-38 -106 Q-39 -117 -28 -120 C-34 -113 -17 -111 -5 -108 Q13 -101 22 -109 Q26 -111 22 -114 Q38 -113 37 -98 L29 -90 L-27 -93Z",
    solar?["#e7aa54","#633b35","#321c24","#1d1523"]:["#34491f","#799541","#4b6829","#1b2b10"],-120,-98);
  c.restore();
}

// Both coats use the same waist and neck sockets. The near pauldron follows
// the shoulder, leaving the elbow and wrist to the active class.
// V2. Chest, both mushroom caps and both sleeves follow independent sockets.
// The dark green sash and circular knee guards stay on the trouser layer.
// Shoulder caps sit above the torso on both sides. The far sleeve is behind it.
// The cuff follows the wrist-to-elbow vector, even when the elbow folds across a book.
function guardianCoat(image:HTMLImageElement,base:Base,tone:number,solar=false,furnace=false){
  function shoulder(c:Ctx,r:Rig,far:boolean){
    const b=far?r.left:r.right;
    c.save();c.translate(b.shoulder.x,b.shoulder.y);c.rotate(r.chest.a*deg);
    c.scale(far?-.88:1,1);
    if(furnace){
      c.translate(-50,-32);c.scale(.95,.92);c.translate(-13,-34);
      c.clip(new Path2D("M14 95 Q20 55 71 36 L94 79 L81 113 Q45 121 14 95Z"));c.drawImage(image,0,0);
    }else if(solar)c.drawImage(image,0,225,112,88,-55,-30,91,67);
    else c.drawImage(image,0,225,112,88,-48,-27,78,60);
    c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      pivot(c,r.chest);
      guardianCollar(c,r,tone,solar);
      fill(c,"M-49 -92 Q-30 -104 -12 -97 Q13 -88 40 -99 L50 -77 L39 -13 L52 5 Q22 24 -50 9 L-39 -15Z","#442419");
      if(furnace){
        c.save();c.translate(1,-130);c.scale(.88,.77);c.translate(-128,0);
        c.clip(new Path2D("M86 31 Q126 41 169 30 L179 47 L165 79 L186 110 L196 139 L184 163 L192 189 L214 220 Q127 250 42 221 L67 187 L71 165 L60 136 L70 106 L91 80Z"));
        c.drawImage(image,0,0);c.restore();
      }else c.drawImage(image,0,0,208,225,-75,-118,152,164);
      c.restore();
      shoulder(c,r,true);
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      const b=r[side];
      coatSleeve(c,r,side,base,solar?["#241929","#75484f","#321927"]:["#301619","#995e36","#40231c"],undefined,true);
      if(!("cover" in b && b.cover)){
        c.save();c.translate(b.hand.x,b.hand.y);
        c.rotate(Math.atan2(b.elbow.y-b.hand.y,b.elbow.x-b.hand.x)+Math.PI*.36);
        if(furnace){c.rotate(-Math.PI*.36);towerCuff(c);}
        else c.drawImage(image,112,225,88,80,-15,-47,54,50);
        c.restore();
      }
      if(side==="right")shoulder(c,r,false);
    }
  };
}
export function clericOakCoat(piece:Sprite,base:Base,tone:number){
  return withNeck(fieldCoat(piece,base,tone,true),tone);
}
function fieldCoat(piece:Sprite,base:Base,tone:number,oakSleeve=false){
  const pollen=piece.id==="pb-meadow-coat";
  const warden=piece.id==="cv-warden-coat";
  const panel=new Path2D(warden ? "M66 58 L99 48 V17 H165 V47 L196 58 L183 97 L175 148 L209 207 L159 240 H98 L51 210 L83 150Z" : pollen
    ? "M56 53 L77 44 L76 10 H176 L179 43 L198 54 L184 80 L176 113 L167 147 L174 174 L213 218 L154 248 L82 247 L32 217 L79 165 L70 124 L62 75Z"
    : "M68 53 L95 44 V9 H174 L166 49 L193 60 L170 100 L163 158 L205 219 L132 246 L44 218 L86 159 L77 104Z");
  const padShape=new Path2D(oakSleeve
    ? "M36 66Q46 42 75 38L95 39Q97 65 105 76L83 101L70 112Q58 80 36 70Z" : warden ? "M30 79 L62 41 H94 L116 63 L83 96 L56 97Z" : pollen
    ? "M47 53 L83 43 L90 82 L72 91 L57 86Z"
    : "M35 97 L58 54 L101 42 L112 71 L74 110 L43 102Z");
  function pad(c:Ctx,r:Rig,far:boolean){
    const joint=far?r.left.shoulder:r.right.shoulder;
    c.save();c.translate(joint.x,joint.y);c.rotate(r.chest.a*deg);
    c.scale(far?-.78:.91,.82);c.translate(-72,warden?-68:pollen?-65:-81);
    c.clip(padShape);c.drawImage(piece.image,0,0);c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      pad(c,r,true);pivot(c,r.chest);
      const baseColor=warden?"#332649":pollen?"#4d4a2b":"#173c42";
      const trim=warden?"#ded5e3":pollen?"#eeb465":"#c78e4d";
      fill(c,"M-59 -78 Q-55 -106 -24 -108 H27 Q52 -107 57 -78 L38 -47 L36 -14 L57 24 L29 34 L0 27 L-29 34 L-56 23 L-36 -14 L-40 -49Z",baseColor);
      c.save();c.scale(warden?.76:pollen?.81:.87,warden?.74:pollen?.70:.76);c.translate(warden?-122:pollen?-119:-122,warden?-182:pollen?-182:-193);
      c.clip(panel);c.drawImage(piece.image,0,0);c.restore();
      insetNeck(c,tone,"M-23 -134 H26 L24 -105 L10 -93 L-19 -102Z",-23,26,-122,3);
      standingCollar(c,warden?"#362952":pollen?"#464223":"#244951",trim);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      if(oakSleeve){
        coatSleeve(c,r,side,base,["#102932","#388285","#14343b"],"#c8944e",true);
        const {hand,elbow,shoulder}=r[side];
        c.save();
        c.translate(hand.x,hand.y);
        c.rotate(Math.atan2(elbow.y-hand.y,elbow.x-hand.x));
        // Attach the fold to the forearm and the piping to the upper sleeve.
        fill(c,"M35 -10 Q46 1 42 13 L49 12 Q48 -3 35 -10Z","#12262b8c",false);
        fill(c,"M43 -14 Q53 -5 51 9 Q57 -5 47 -14Z","#62a5a1",false);
        c.restore();
        pivot(c,shoulder);
        fill(c,"M32 -14 Q29 0 32 14 L37 14 Q34 0 37 -14Z","#c7914c");
        fill(c,"M33 -10 Q31 0 33 8 L35 8 Q33 0 35 -10Z","#ffe29a",false);
        c.restore();
      }
      else if(warden)coatSleeve(c,r,side,base,["#241937","#59457b","#291e43"],"#c9c0d4",false,.86);
      else if(pollen)coatSleeve(c,r,side,base,["#955b38","#ffebc4","#c49062"],"#78472d",false,.88);
      else coatSleeve(c,r,side,base,["#163d47","#3f7578","#254d58"],"#bb8849",false,.87);
      if(side==="right")pad(c,r,false);
    }
  };
}
function fieldLegs(piece:Sprite,base:Base,top:boolean){
  const solar=piece.id==="wtfb-legs"||piece.id==="fsq-legs";
  const guardian=solar||piece.id==="guardian-legs";
  const pollen=piece.id==="pb-meadow-trousers";
  const warden=piece.id==="cv-warden-legs";
  const cloth=solar?"#30202f":warden?"#433342":"#664633";
  const width=warden?106:pollen?86:101;
  return (c:Ctx,r:Rig)=>{
    for(const j of [1,0] as const){
      const leg=j?r.far:r.near;
      base.lower(c,leg,j,false);pivot(c,leg.hip,90);
      fill(c,"M-21 2 Q-9 -15 21 3 L25 54 Q20 70 0 71 Q-22 70 -25 54Z",cloth);
      c.drawImage(piece.image,j?128:128-width,guardian?42:warden?56:pollen?53:68,width,guardian?190:warden?168:pollen?161:162,-32,guardian?2:-7,64,86);
      c.restore();
    }
    pivot(c,r.root);fill(c,"M-44 0 Q0 -24 44 0 L44 15 H-44Z",cloth,false);
    if(!top)c.drawImage(piece.image,43,18,168,48,-46,-12,92,28);
    c.restore();
  };
}

// Preserve the base boot and wrist joints. Waist and shoulder armor follow the torso.
function hollowLegs(piece:Sprite,base:Base,top:boolean){
  const slate=piece.id==="hw-slate-legs";
  const [split,waist,h]=slate?[209,105,268] as const:[246,103,343] as const;
  const cloth=slate?"#bc906f":"#f7dcba";
  return (c:Ctx,r:Rig)=>{
    for(const j of [1,0] as const){
      const leg=j?r.far:r.near;
      base.lower(c,leg,j,false);
      pivot(c,leg.hip,90);
      fill(c,"M-21 2 Q-9 -15 21 3 L25 54 Q20 70 0 71 Q-22 70 -25 54Z",cloth);
      c.drawImage(piece.image,j?split:0,waist,split,h,-33,slate?-9:-2,66,slate?92:91);
      c.restore();
    }
    pivot(c,r.root);
    fill(c,"M-44 0 Q0 -24 44 0 L44 15 H-44Z",cloth,false);
    if(!top)c.drawImage(piece.image,split*.42,waist*.4,split*1.16,waist*.72,-48,-12,96,32);
    c.restore();
  };
}

function cliffCoat(image:HTMLImageElement,base:Base,tone:number){
  const cap=new Path2D("M17 155 L83 61 L143 63 L182 98 L153 121 L166 151 L105 210 L33 201Z");
  const vest=new Path2D("M130 30 H285 L294 73 L267 106 L311 168 L302 267 L368 335 L268 395 H138 L70 334 L137 268 L129 184 L117 151 L148 96 L121 77Z");
  function shoulder(c:Ctx,r:Rig,far:boolean){
    const joint=far?r.left.shoulder:r.right.shoulder;
    c.save();c.translate(joint.x,joint.y);c.rotate(r.chest.a*deg);
    c.scale(far?-.43:.5,.45);c.translate(-110,-115);
    c.clip(cap);c.drawImage(image,0,0);c.restore();
  }
  return {
    chest(c:Ctx,r:Rig){
      shoulder(c,r,true);pivot(c,r.chest);

      fill(c,"M-40 -69 L-28 -105 H29 L42 -67 L37 12 H-38Z","#302b47");
      c.scale(.50,.435);c.translate(-215,-274);
      c.save();c.clip(vest);c.drawImage(image,0,0);c.restore();
      insetNeck(c,tone,"M163 -55 H260 L258 50 L242 64 L235 85 H218 L207 66 Q177 62 161 50Z",163,260,23);
      c.restore();
      pivot(c,r.chest);standingCollar(c,"#302842","#f3b351");c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      coatSleeve(c,r,side,base,["#29263b","#655773","#3a314a"], "#b49c68");
      if(side==="right")shoulder(c,r,false);
    }
  };
}

// Bron's shop artwork includes its own background. Use garment contours
// in its native 512px space, leaving wrists and boots on the class rig.
function trainingCoat(image:HTMLImageElement,base:Base,tone:number){
  const panel=new Path2D("M135 78 L194 44 H312 L376 74 L354 191 L366 278 L350 304 L408 412 L317 461 L221 455 L103 420 L151 303 L148 269 L158 186Z");
  return {
    chest(c:Ctx,r:Rig){
      pivot(c,r.chest);
      fill(c,"M-63 -80 Q-57 -107 -18 -113 H22 Q55 -107 62 -77 L39 -38 H-39Z","#515064");
      c.scale(.43,.415);c.translate(-254,-306);
      c.save();c.clip(panel);c.drawImage(image,0,0);c.restore();
      c.strokeStyle="#381f18";c.lineWidth=7;c.stroke(panel);
      insetNeck(c,tone,"M199 -58 H310 L306 73 L273 90 L264 103 L240 87 L202 68Z",199,315,40);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      coatSleeve(c,r,side,base,["#35303a","#85899a","#424154"],"#efb661",false,.84);
      pivot(c,r[side].shoulder);
      fill(c,"M-4 -16 Q-20 -13 -16 6 Q-12 19 1 17 L15 16 Q19 1 14 -16Z","#585a70",false);
      fill(c,"M-11 -7 Q-12 11 3 13 L6 9Z","#8d90a3",false);
      c.restore();
    }
  };
}
function trainingLegs(image:HTMLImageElement,base:Base,top:boolean){
  const cut=new Path2D("M128 103 L243 118 L245 253 L213 381 L199 449 Q141 471 63 425 L77 382 L68 318 L99 201Z");
  return (c:Ctx,r:Rig)=>{
    for(const j of [1,0] as const){
      const b=j?r.far:r.near;
      base.lower(c,b,j,false);
      pivot(c,b.hip,90);
      c.scale(j?-.335:.335,.264);c.translate(-183,-131);
      c.save();c.clip(cut);
      if(j){c.translate(512,0);c.scale(-1,1);}
      c.drawImage(image,0,0);c.restore();
      c.strokeStyle="#331b12";c.lineWidth=9;c.stroke(cut);c.restore();
    }
    pivot(c,r.root);
    fill(c,"M-45 -9 Q0 -17 45 -9 L43 17 Q0 26 -43 17Z","#573b30",false);
    if(!top)c.drawImage(image,148,65,212,63,-43,-12,86,24);
    c.restore();
  };
}
