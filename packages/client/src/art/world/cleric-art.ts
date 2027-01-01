import { clericII } from "@upclass/shared/data/cleric-ii.ts";
import {outfitLayers} from "./outfit-layers.ts";
import {fittedHead,type CharacterHead} from "./character-look.ts";
import {classLayers} from "./class-costume.ts";
import { byId, keyOf, recoveryMs, type Id } from "@upclass/shared/data/cleric-plan.ts";
import type { LightFx } from "@upclass/shared/data/cleric.ts";
import { clamp, flare, glow, palette, ring, star, tau } from "./cleric-runes.ts";
import { UNIT } from "./units.ts";
import { isNullCanvas } from "./null-canvas.ts";
import type { WarriorView } from "./warrior.ts";
import priest from "../../../../../previews/priest-a-rig/parts.png?url";
import shadow from "../../../../../art/final/warrior-v8/shadow.png?url";
import parts from "../../../../../art/raw/warrior-v2/rig.png?url";
import hunter from "../../../../../previews/archer-a-rig/hunter.png?url";
import jacket from "../../../../../previews/archer-a-rig/atlas-jacket.png?url";
import focus from "../../../../../previews/archer-a-rig/atlas-focus.png?url";
import { hasMain, hasOff, OUTFIT_03, MEADOW_HANDS } from "../../logic/warrior-look.ts";

type Point = { x:number; y:number };
type Ctx = CanvasRenderingContext2D;
async function prepare() {
  const rig=await import("./codex/cleric/cleric.mjs");
  const images=await rig.load({priest, shadow, parts, hunter, "atlas-jacket":jacket, "atlas-focus":focus});
  const advanced=import.meta.env?.DEV && clericII
    ? await (await import("./cleric-ii/live.mjs")).loadPath(clericII)
    : undefined;
  return {rig,images,advanced};
}
let art:Awaited<ReturnType<typeof prepare>>|undefined;
let loading:Promise<void>|undefined;
export function loaded() { return !!art; }
export function ready() {
  return loading ??= prepare().then(result=>{art=result;}).catch(e=>{loading=undefined;throw e;});
}
function dress(bits:number,head?:CharacterHead){
  const layers=classLayers(outfitLayers({},bits,head?.key,"cleric"),bits);
  return Object.assign({},art!.images,{wind:layers,customHead:fittedHead(head,layers,"wizard")});
}
function kitFor(bits:number) {
  const k=art!.rig.outfit("priest");
  if(bits & (1|OUTFIT_03.body)) { k.body="armor";k.gloves="steel";k.cape="none"; }
  if(bits & (2|OUTFIT_03.legs)) { k.legs="linen";k.boots="leather"; }
  if(bits & MEADOW_HANDS.staff) k.right="staff";
  if(bits & MEADOW_HANDS.book) k.left="book";
  if(!hasMain(bits)) k.right="none";
  if(!hasOff(bits)) k.left="none";
  return k;
}
export function drawPortrait(c:Ctx,bits=0,head?:CharacterHead) {
  if (!art) return false;
  if (art.advanced) return art.advanced.drawPortrait(c,bits);
  const {rig}=art, {width:w,height:h}=c.canvas,kit=kitFor(bits);
  c.clearRect(0,0,w,h);
  const r=rig.skeleton({kit,time:0,moving:false,lean:0,walked:0,moveStart:0},0);
  const dressed=dress(bits,head);
  // Leave room for tall brims and the outside edge of wide staff heads.
  const scale = Math.min(w/365, h/552);
  rig.actor(c,dressed,"priest",kit,r,w*(hasMain(bits) ? .575 : .5),h*.958,scale,1);
  return true;
}
// Static class illustration for the developer picker only. Player portraits
// always go through drawPortrait with their current gear and appearance.
export function portrait() {
  if (!art) return;
  const canvas=document.createElement("canvas");
  canvas.width=388;canvas.height=524;
  const {rig,images}=art,kit=rig.outfit("priest");
  const pose=rig.skeleton({kit,time:0,moving:false,lean:0,walked:0,moveStart:0},0);
  rig.actor(canvas.getContext("2d")!,images,"priest",kit,pose,194,502,1,1);
  return {canvas,url:canvas.toDataURL()};
}
// The room sends a staff action and the matching skill cue. Match both
// IDs so a cancel, another player, or a following basic never inherits a pose.
type Cue = { action:string; skill:Id; release:number; seen?:boolean };
const cues = new Map<string,Cue>();
export function cueSpell(e: Extract<LightFx,{kind:"cast"}>) {
  cues.set(e.actor, {action:e.action,skill:keyOf(e.id),release:e.ms});
}
const lanterns=new Map<string,Point>();
export const lantern=(id:string)=>lanterns.get(id);
export function clearCues() { cues.clear();lanterns.clear(); }

function focusLight(c:Ctx,skill:Id,tip:Point,phase:number,calm:boolean) {
  const tone=byId[skill].element, [,mid,light,hot]=palette[tone];
  const large=skill==="pact" || skill==="bloodmoon" || skill==="harvest" || skill==="cathedral" || skill==="sunrise" || skill==="chime" || skill==="tide" || skill==="sun" || skill==="temple";
  const t=clamp(phase), tail=clamp((1.25-phase)*4);
  if(!tail || t<=0) return;
  c.save();
  c.translate(tip.x,tip.y);
  c.globalAlpha *= clamp(t*4)*tail*(calm ? .52 : 1);
  const r=(large?46:32)*(.58+.42*t);
  glow(c,0,0,r*2.6,mid);
  if (!calm) {
    // An incomplete halo closes on the release frame. Wisps spiral
    // inward instead of travelling with the character's old position.
    ring(c,r,3,light,-Math.PI/2,-Math.PI/2+t*tau);
    for(let i=0;i<(large?9:5);i++) {
      const f=(t+i*.381966)%1, angle=i*2.4+t*3;
      const d=r*(2.5-2.3*f);
      star(c,Math.cos(angle)*d,Math.sin(angle)*d,8*Math.sin(f*Math.PI),i%2?light:hot);
    }
  }
  flare(c,0,0,r*(.25+.54*t*t),tone);
  c.restore();
}
type Motion={walked:number;carry?:number;moveStart?:number;tip?:Point;cast?:{id:string;start:number;launched?:boolean}};
export function paint(c:Ctx,p:WarriorView,b:Motion,now:number,ms:number,moving:boolean,side:number,aim:number,calm:boolean) {
  if(!art) return;
  const {rig}=art;
  const time=now*1000;
  if(!moving) b.moveStart=undefined;
  else b.moveStart??=time;
  const cue=cues.get(p.id);
  const spell=cue && cue.action===b.cast?.id ? cue : undefined;
  if (cue && !spell && cue.seen) cues.delete(p.id);
  if (spell) spell.seen=true;
  const elapsed=b.cast ? Math.max(0,time-b.cast.start*1000) : 0;
  if(spell) {
    // Retiming the two halves independently keeps the hand aligned
    // with the server beat even at max haste or after a skipped frame.
    const after=elapsed-spell.release;
    ms=after<=0 ? rig.launch*elapsed/spell.release
      : rig.launch+(rig.period-rig.launch)*clamp(after/recoveryMs(spell.skill));
    if(spell.skill!=="lance" && spell.skill!=="wings") aim=0;
  }
  if (art.advanced) {
    const focus=spell ? (c:Ctx, point:Point)=>focusLight(c,spell.skill,point,ms/rig.launch,calm) : undefined;
    const socket=art.advanced.paint(c,p,b,now,ms,moving,side,aim,calm,focus,spell?.skill);
    if(socket)lanterns.set(p.id,socket);
    else lanterns.delete(p.id);
    return;
  }
  const kit=kitFor(p.rigBits);
  const dressed=dress(p.rigBits,p.look.head);
  const s={kit,time,moving,walked:b.walked,moveStart:b.moveStart??time,lean:b.carry??0,
    ...(b.cast?{cast:{start:time-ms,aim,skill:spell?.skill}}:{})};
  const r=rig.skeleton(s,ms);
  const socket=(pose:typeof r)=>{
    const fitted=dressed.wind.focus;
    if(fitted)return fitted(pose as Parameters<typeof fitted>[0]);
    const tip=rig.emitter(pose);
    if(kit.right==="staff"){
      const hand=pose.right.hand;
      return {x:hand.x+(tip.x-hand.x)*111/145,y:hand.y+(tip.y-hand.y)*111/145};
    }
    return tip;
  };
  if (!spell && b.cast && !b.cast.launched) {
    const tip=socket(rig.skeleton(s,rig.launch));
    b.tip={x:p.wx+side*tip.x*rig.scale,y:p.wy+tip.y*rig.scale};
  }
  if(isNullCanvas(c))return;
  rig.actor(c,dressed,"priest",kit,r,0,0,rig.scale/UNIT,side);
  if(spell) {
    c.save();c.scale(side*rig.scale/UNIT,rig.scale/UNIT);
    focusLight(c,spell.skill,socket(r),ms/rig.launch,calm);
    c.restore();
  } else if(b.cast && !b.cast.launched && ms>152 && ms<rig.launch){
    c.save();c.scale(side*rig.scale/UNIT,rig.scale/UNIT);
    rig.paintLight(c,{phase:"charge"},ms,socket(r),calm);c.restore();
  }
}
export function flight(c:Ctx,b:Point & {d:number;angle:number},origin:Point,age:number,calm:boolean){
  if(!art)return;
  if(art.advanced)return art.advanced.flight(c,b,origin,age,calm);
  const {rig}=art,k=rig.scale;
  c.save();c.translate(origin.x,origin.y);c.scale(k,k);
  rig.paintLight(c,{phase:"flight",origin:{x:0,y:0},angle:b.angle,x:(b.x-origin.x)/k,y:(b.y-origin.y)/k,
    travel:b.d/k,flash:Math.max(0,1-age/96)**1.45},rig.launch+age,null,calm);
  c.restore();
}
export function burst(c:Ctx,b:Point,angle:number,age:number,calm:boolean){
  if(!art)return;
  const {rig}=art;
  if(art.advanced)return art.advanced.burst(c,b,angle,age,calm);
  c.save();c.translate(b.x,b.y);c.scale(rig.scale,rig.scale);
  rig.paintLight(c,{phase:"impact",x:0,y:0,angle,progress:age/rig.impactDuration},age,null,calm);
  c.restore();
}
