import {cloudwingMotion,paintCloudwing} from "./cloudwing-motion.ts";
import { forestArt } from "@upclass/shared/data/forest-monsters.ts";
import type { WorldImages } from "./assets.ts";
import { SlimeView } from "./slime.ts";
import { calmNow,paintBreak } from "./monster-break.ts";
import { loadSheetImage, sheetFailed, sheetFraction, sheetReady } from "./sheet-fetch.ts";
import { WARRIOR_HEIGHT_DEMO } from "./youngleaf-view.ts";
import { paintPlumContact, plumMotionFrame } from "./plum-motion.ts";

export const forestAtlasUrl = new URL("../../../../../data/Monster/hollowwood-shapes/field-review/atlas.png",import.meta.url).href;
import { UNIT } from "./units.ts";
const campUrl=new URL("../../../../../data/Monster/caravan-camp-v1/field-review/atlas.png",import.meta.url).href;
const groveUrl=new URL("../../../../../data/Monster/amber-grove-v1/field-review/atlas.png",import.meta.url).href;
const millUrl=new URL("../../../../../data/Monster/windmill-bluff-v1/field-review/atlas.png",import.meta.url).href;
const towerUrl=new URL("../../../../../data/Monster/watchtower-v1/field-review/atlas.png",import.meta.url).href;
const stairsUrl=new URL("../../../../../data/Monster/forest-stairs-v1/field-review/atlas.png",import.meta.url).href;
const sheets=new Map<string,HTMLImageElement>();
const masks:Record<string,Path2D|undefined>={};
const clips:Record<string,string>={
  "stairs-gale-hawk":"M0 480 H528 V910 L449 918 L448 1023 H0Z",
  "stairs-ember-squirrel":"M545 469 H970 V1023 H476 V730 L527 688Z"
};
export const crystalMonsterUrl=(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/crystal-cavern/monsters/${key}.png`;
export const pollenMonsterUrl=(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/pollen-bells/monsters/${key}.png`;
export const plumMonsterUrl=(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/plum-ridge/monsters/${key}-motion.png`;
export const pineMonsterUrl=(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/pine-watch/monsters/${key}.png`;
export const windMonsterUrl=(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/wind-rise/monsters/${key}.png`;
const atlasUrlOf=(typeId:string)=>/^hollow\.(cw|wc|sv|fg|sw|iq|jc|mm|tp)-/.test(typeId)?`${import.meta.env?.BASE_URL ?? "/"}art/moon-storm/${typeId.split(".")[1]}.png`:typeId.startsWith("hollow.pr-")?plumMonsterUrl(typeId.split(".")[1]!):typeId.startsWith("hollow.bp-")?pineMonsterUrl(typeId.split(".")[1]!):typeId.startsWith("hollow.wr-")?windMonsterUrl(typeId.split(".")[1]!):typeId.startsWith("hollow.pb-")?pollenMonsterUrl(typeId.split(".")[1]!):typeId.startsWith("hollow.cave-")?crystalMonsterUrl(typeId.split(".")[1]!):typeId.startsWith("hollow.grove-")?groveUrl:typeId.startsWith("hollow.mill-")?millUrl:typeId.startsWith("hollow.camp-")?campUrl:typeId.startsWith("hollow.tower-")?towerUrl:typeId.startsWith("hollow.stairs-")?stairsUrl:forestAtlasUrl;
/** (G9.77) แผ่นภาพมอนป่าที่โหลดพลาด: ขอใหม่ (ต่อท้ายเลขรอบ ไม่ใช้แคชของครั้งที่พลาด) · คืนจำนวนที่ขอใหม่ */
let sheetRetries=0;
export function retryForestSheets():number{
  let n=0;
  for(const [url,img] of sheets){
    if(!sheetFailed(img))continue;
    loadSheetImage(img,url+(url.includes("?")?"&":"?")+"retry="+(++sheetRetries));
    n++;
  }
  return n;
}
export function sheetOf(url:string){
  let atlas=sheets.get(url);
  // (G9.77) โหลดผ่าน fetch นับไบต์ให้จอโหลดเปลี่ยนแมพ (sheet-fetch.ts) · แผ่นละครั้งเดียวต่อหน้า
  if(!atlas){atlas=new Image();sheets.set(url,atlas);loadSheetImage(atlas,url)}
  return atlas;
}
/** ภาพย่อมอนป่า (ใช้ในหน้าต่างตั้งค่า AUTO) · ตัดจากภาพชุดเดียวกับที่วาดในเกม · ภาพชุดยังโหลดไม่เสร็จ = วาดทีหลังเมื่อโหลดเสร็จ · ไม่มีภาพ = undefined */
export function forestIcon(typeId:string,size:number):HTMLCanvasElement|undefined {
  const art=forestArt.get(typeId);
  if(!art||typeof document==="undefined"||typeof Image==="undefined")return undefined;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const atlas=sheetOf(atlasUrlOf(typeId));
  const paint=()=>{
    const c=canvas.getContext("2d");
    const [sx,sy,sw,sh]=art.xywh;
    if(!c||!sw||!sh)return;
    const k=Math.min(size/sw,size/sh);
    c.clearRect(0,0,size,size);
    c.drawImage(atlas,sx,sy,sw,sh,(size-sw*k)/2,(size-sh*k)/2,sw*k,sh*k);
  };
  if(atlas.complete&&atlas.naturalWidth)paint();
  else atlas.addEventListener("load",paint,{once:true});
  return canvas;
}
export class ForestView extends SlimeView {
  private readonly art;
  private readonly atlas?: HTMLImageElement;
  private readonly cloudwing:ReturnType<typeof cloudwingMotion>;
  private readonly cloudwingAtlas?:HTMLImageElement;
  private cloudwingStart=-Infinity;
  constructor(id:string,typeId:string) {
    super(id,typeId);
    this.art=forestArt.get(typeId)!;
    this.cloudwing=cloudwingMotion(this.art.key);
    this.burst=true;
    if(typeof Image!=="undefined"){
      this.atlas=sheetOf(atlasUrlOf(typeId));
      if(this.cloudwing)this.cloudwingAtlas=sheetOf(`${import.meta.env?.BASE_URL ?? "/"}art/moon-storm/${this.cloudwing.file}`);
    }
  }
  // Approved camp heights use the 152-world-pixel crested Warrior, including plume.
  override bodyHeight(){return (((this.art.key.startsWith("pr-")||/^(cw|wc|sv|fg|sw|iq|jc|mm|tp|bp)-/.test(this.art.key))||this.art.key.startsWith("wr-")||this.art.key.startsWith("pb-")||this.art.key.startsWith("cave-"))?125.333/UNIT:this.art.key.startsWith("grove-")?136/UNIT:this.art.key.startsWith("mill-")?125/UNIT:this.art.key.startsWith("camp-")?152/UNIT:WARRIOR_HEIGHT_DEMO)*this.art.ratio;}
  override barOffset(){return this.bodyHeight()+24+("lift" in this.art?this.art.lift/(this.art.key.startsWith("grove-")||this.art.key.startsWith("camp-")||this.art.key.startsWith("mill-")||this.art.key.startsWith("cave-")||(this.art.key.startsWith("pr-")||/^(cw|wc|sv|fg|sw|iq|jc|mm|tp|bp)-/.test(this.art.key))||this.art.key.startsWith("wr-")||this.art.key.startsWith("pb-")?UNIT:1):this.art.key==="stairs-gale-hawk"?34:0);}
  override tick(now:number){
    const result=super.tick(now);
    if(this.deadAt!==null && now-this.deadAt>(this.cloudwing?.states.defeat.times.at(-1)!/1000||.48))this.hidden=true;
    return result;
  }
  override lift(){return 0;}
  override artReady(){return sheetReady(this.atlas)&&(!this.cloudwingAtlas||sheetReady(this.cloudwingAtlas));}
  override artFailed(){return sheetFailed(this.atlas)||!!this.cloudwingAtlas&&sheetFailed(this.cloudwingAtlas);}
  override artProgress(){return this.cloudwingAtlas?(sheetFraction(this.atlas)+sheetFraction(this.cloudwingAtlas))/2:sheetFraction(this.atlas);}
  override shadowScale(){return this.bodyHeight()/60;}
  protected override respawn(){super.respawn();this.burst=true;}
  private soundAt=-Infinity;
  private quarryStart=-Infinity;
  private quarryWind=0;
  startStrike(now:number,elapsed:number,wind:number,id=""){
    if(this.cloudwing)this.cloudwingStart=now-elapsed;
    if(/^(sv|fg|sw|iq|jc)-/.test(this.art.key)){this.quarryStart=now-elapsed;this.quarryWind=wind;}
    if(this.art.key==="wr-whale")this.soundAt=now-elapsed+wind;
    this.clock.onAction(id,(now-elapsed)*1000,(now-elapsed+wind)*1000);
  }
  override draw(c:CanvasRenderingContext2D,_img:WorldImages,now:number){
    const atlas=this.atlas;
    if(this.hidden||!atlas?.naturalWidth)return;
    const a=this.art,[sx,sy,sw,sh]=a.xywh;
    const plum=a.key.startsWith("pr-");
    const h=this.bodyHeight(),w=h*sw/sh;
    const [pose,u]=this.clock.pose(now*1000);
    if(this.cloudwing && this.cloudwingAtlas?.naturalWidth){
      const meta=this.cloudwing,stun=this.deadAt===null?this.stunLook(now):undefined;
      if(stun||this.deadAt!==null)this.cloudwingStart=-Infinity;
      const attackTime=(now-this.cloudwingStart)*1000;
      const state=this.deadAt!==null?"defeat":stun?"break":attackTime>=0&&attackTime<=meta.attackEnd?"attack":now-this.hitAt<.205?"hurt":this.moving?"move":"idle";
      const ms=state==="defeat"?(now-this.deadAt!)*1000:state==="break"?stun!.u*meta.states.break.times.at(-1)!:state==="attack"?attackTime:state==="hurt"?(now-this.hitAt)*1000:calmNow()?0:now*1000;
      c.save();c.translate(this.x,this.y);if(stun)paintBreak(c,0,0,h,stun,"back");
      paintCloudwing(c,this.cloudwingAtlas,meta,state,ms,0,0,this.faceRight);
      if(stun)paintBreak(c,0,0,h,stun,"front");c.restore();return;
    }
    const stun=this.deadAt===null?this.stunLook(now):undefined;
    const dying=this.deadAt===null?0:Math.min(1,(now-this.deadAt)/.48);
    const calm=calmNow();
    const step=this.moving&&!calm&&!plum?Math.sin(now*15):0;
    const flight=a.key==="longwing-hornet";
    const quarry=/^(sv|fg|sw|iq|jc)-/.test(a.key);
    const jump=!quarry&&pose==="attack"&&!calm&&!stun&&!plum?Math.sin(Math.PI*u):0;
    const lift=(a.key.startsWith("grove-")||a.key.startsWith("camp-")||a.key.startsWith("mill-")||a.key.startsWith("cave-")||(a.key.startsWith("pr-")||/^(cw|wc|sv|fg|sw|iq|jc|mm|tp|bp)-/.test(a.key))||a.key.startsWith("wr-")||a.key.startsWith("pb-"))&&"lift" in a&&a.lift?a.lift/UNIT+(calm?0:Math.sin(now*5)*2):"lift" in a && a.lift?a.lift:a.key==="stairs-gale-hawk"?34:flight?12+(calm?0:Math.sin(now*6)*4):Math.abs(step)*3;
    c.save();
    if(a.key==="wr-whale" && !calm && !stun && !dying){
      c.save();c.translate(this.x,this.y-h*.45);c.rotate(this.facingAngle);
      for(const delay of [0,.55]){
        const t=(now-this.soundAt-delay)*670/495;
        if(t<0||t>1)continue;
        c.globalAlpha=.45*(1-t);c.strokeStyle="#f6f5df";c.lineWidth=2;
        c.beginPath();c.ellipse(t*495/UNIT,0,16/UNIT,(28+t*46)/UNIT,0,-1.4,1.4);c.stroke();
      }
      c.restore();
    }
    c.translate(this.x+Math.cos(this.facingAngle)*jump*16,this.y+Math.sin(this.facingAngle)*jump*16);
    if(stun)paintBreak(c,0,0,h,stun,"back");
    c.save();
    c.translate(0,-h/2-lift-(a.area==="leap"||a.area==="circle"?jump*15:0)+dying*h*.35);
    const right="right" in a?a.right:["thorn-chestnut","stairs-hidden-pear","stairs-ringtail-civet","stairs-gale-hawk"].includes(a.key);
    c.scale(this.faceRight===right?1:-1,1);
    const roll=(a.key==="camp-gale-wheel"||a.area==="roll")&&this.mode==="windup";
    c.rotate(stun?-.32:dying?-.86*dying:roll&&!calm?-u*Math.PI*2:step*.065-jump*.25);
    if(!calm&&!stun)c.scale(1,1+.02*Math.sin(now*4));
    // Follow the server's windup; locomotion itself comes from authoritative coordinates.
    const elapsed=now-this.quarryStart;
    if(quarry && !calm && !stun && !dying && elapsed>=0 && elapsed<this.quarryWind){
      const t=elapsed/this.quarryWind;
      const flex=Math.sin(Math.PI*t);
      switch(a.key){
        case "sv-lamp": c.rotate(-.28*flex);break;
        case "sv-gate": c.scale(1+.12*flex,1-.1*flex);break;
        case "sv-silk": c.rotate(.31*flex);break;
        case "sv-thorn": c.scale(1-.08*flex,1+.15*flex);break;
        case "sv-echo": c.rotate(-.19*flex);break;
        case "sv-hall": c.scale(1+.07*flex,1-.13*flex);break;
        case "fg-spark": c.rotate(-.24*flex);break;
        case "fg-pine": c.scale(1+.1*flex,1-.08*flex);break;
        case "fg-dew": c.rotate(.28*flex);break;
        case "fg-salt": c.scale(1+.13*flex,1-.12*flex);break;
        case "fg-chime": c.rotate(.24*Math.sin(2*Math.PI*t));break;
        case "fg-rift": c.scale(elapsed<.55?.88:1.1,1+.06*flex);break;
        case "jc-fang": c.rotate(.2*flex);c.scale(1+.06*flex,1-.06*flex);break;
        case "jc-root": c.scale(1+.08*flex,1+.1*flex);break;
        case "jc-eye": c.scale(1+.06*flex,1+.06*flex);break;
        case "jc-current": c.rotate(-.12*flex);c.scale(1-.08*flex,1+.1*flex);break;
        case "jc-executioner": c.rotate(-.14*flex);break;
        case "jc-rift": c.scale(1+.1*flex,1+.05*flex);break;
        case "sw-lamp": c.rotate(-.18*flex);break;
        case "sw-knot": c.scale(1+.09*flex,1-.11*flex);break;
        case "sw-bell": c.rotate(.29*Math.sin(2*Math.PI*t));break;
        case "sw-veil": c.rotate(-.32*flex);break;
        case "sw-anchor": c.rotate(elapsed<.55?-.1:.26*flex);break;
        case "sw-prow": c.rotate(-.14*flex);c.scale(1,1+.12*flex);break;
        case "iq-turn": c.rotate(.48*flex);break;
        case "iq-cart": c.rotate(elapsed<.4?.15*Math.sin(Math.PI*elapsed/.4):-.09);break;
        case "iq-hook": c.rotate(-.22*flex);break;
        case "iq-blade": c.rotate(-.62*flex+.5*Math.sin(2*Math.PI*t));break;
        case "iq-bloom":
        case "iq-spiral":{
          const guard=a.key==="iq-bloom"?.55:.6;
          const tuck=Math.max(0,Math.min(1,elapsed/.1,(guard-elapsed)/.09));
          c.translate(0,h*.08*tuck);c.scale(1-.1*tuck,1-.16*tuck);
          break;
        }
      }
    }
    c.globalAlpha*=1-dying;
    if(a.key==="log-grub"&&this.mode==="idle"&&!this.targeted&&!stun)c.globalAlpha*=.72;
    if(now-this.hitAt<.05)c.filter="brightness(2.2)";
    const clip=clips[a.key];
    if(clip){
      const p=masks[a.key]??=new Path2D(clip);
      const matrix=new DOMMatrix().translate(-w/2,-h/2).scale(w/sw,h/sh).translate(-sx,-sy);
      const mask=new Path2D();mask.addPath(p,matrix);c.clip(mask);
    }
    // The five aligned Plum Ridge cells are idle, two locomotion poses, windup, contact.
    // The server clock selects contact at the actual damage beat.
    const frame=plum&&!calm&&!stun&&!dying?plumMotionFrame(pose,u,this.moving,now):0;
    c.drawImage(atlas,sx+frame*sw,sy,sw,sh,-w/2,-h/2,w,h);
    c.restore();
    if(plum&&pose==="attack"&&!calm&&!stun&&!dying)paintPlumContact(c,a.key,0,0,this.facingAngle,h,u);
    if(stun)paintBreak(c,0,0,h,stun,"front");
    c.restore();
  }
}
