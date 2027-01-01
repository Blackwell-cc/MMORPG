import { galeTrial, galeControls } from "../../logic/gale-trial.ts";
import { classLayers } from "./class-costume.ts";
import { fittedHead, type CharacterHead } from "./character-look.ts";
import { outfitLayers, outfitReady } from "./outfit-layers.ts";
import { guardianDaggerOn, hasMain, hasOff } from "../../logic/warrior-look.ts";
import { technique, blinkSmoke, windOrbit } from "./assassin-fx.ts";
import { DAGGERS as D, ASSASSIN_SCALE, KNIFE_MOVES } from "@upclass/shared/data/assassin.ts";
import { gustRing, gustFan } from "./assassin-gust.ts";
import type { WarriorView } from "./warrior.ts";
import { StrideLean } from "./stride-lean.ts";
import { UNIT } from "./units.ts";
import approved from "../../../../../previews/assassin-concept/02-A-intermediate.png?url";
import partsAtlas from "../../../../../previews/assassin-rig/parts.png?url";
import shadow from "../../../../../art/final/warrior-v8/shadow.png?url";
import face from "../../../../../art/final/warrior-v8/idle.png?url";
import parts from "../../../../../art/raw/warrior-v2/rig.png?url";
import archer from "../../../../../previews/archer-stills-v1/a.png?url";
import hunter from "../../../../../previews/archer-a-rig/hunter.png?url";
import mantles from "../../../../../previews/archer-a-rig/mantles.png?url";
import scholar from "../../../../../previews/archer-a-rig/scholar.png?url";
import jacket from "../../../../../previews/archer-a-rig/atlas-jacket.png?url";
import sky from "../../../../../previews/archer-a-rig/atlas-sky.png?url";

type Ctx = CanvasRenderingContext2D;
const members = new WeakMap<WarriorView,{lean:StrideLean,x:number,y:number,walked:number,start:number,moving:boolean,step:boolean,blink?:{x:number;y:number;start:number;face:number}}>();
async function loadGale(img:object) {
  const [{createGale}, texture, {useGaleTiming}, {ASSASSIN_BASIC}] = await Promise.all([
    import("./codex/gale-dancer/gale.mjs"),
    import("../../../../../previews/gale-dancer-sop-01/idle-01.png?url"),
    import("@upclass/shared/data/gale-dancer.ts"),
    import("@upclass/shared/data/moves.ts"),
  ]);
  const gale = new Image();
  gale.src = texture.default;
  await gale.decode();
  useGaleTiming(ASSASSIN_BASIC);
  return createGale({...img,gale});
}
async function prepare() {
  const rig = await import("./codex/assassin/assassin.mjs");
  const img = await rig.load({approved,partsAtlas,shadow,face,parts,archer,hunter,mantles,scholar,"atlas-jacket":jacket,"atlas-sky":sky});
  const gale = galeTrial ? await loadGale(img) : undefined;
  return {rig,img,gale,paths:rig.trails(rig.pose(0,0))};
}
let art:Awaited<ReturnType<typeof prepare>>|undefined;
let loading:Promise<void>|undefined;
export function loaded() { return !!art; }
export function ready() {
  return loading ??= prepare().then(data=>{ art=data; });
}
export function blink(p:WarriorView,path:{x:number;y:number;toX:number;toY:number},now:number){
  const b=members.get(p);
  if(b)b.blink={x:path.x/UNIT,y:path.y/UNIT,start:now,face:path.toX>=path.x?1:-1};
}
export function has(p:WarriorView) { return members.has(p); }
export function set(p:WarriorView,on:boolean,step=false) {
  if (!on) { members.delete(p); return; }
  const current=members.get(p);
  if(current)current.step=step;
  else {
    members.set(p,{lean:new StrideLean(),x:p.wx,y:p.wy,walked:0,start:0,moving:false,step});
    void ready();
  }
}
// Per draw state. Never attach another player's head or gear to the shared texture cache.
type PreviewBlades = {dagger?:HTMLImageElement;offDagger?:HTMLImageElement};
function dressed(img:object,bits:number,equipped:boolean,head?:CharacterHead,preview?:PreviewBlades) {
  if(!equipped)return img;
  const layers=classLayers(outfitLayers({},bits,head?.key),bits);
  return {...img, layers:preview?{...layers,...preview}:layers, customHead:fittedHead(head,layers,"hood")};
}
function kit(bits:number, equipped = false) {
  const k={...art!.rig.sets.assassin};
  if (equipped && !hasMain(bits)) k.right="none";
  if (equipped && !hasOff(bits)) k.left="none";
  if(bits&1){ k.body="armor"; k.gloves="steel"; }
  if(bits&2){ k.legs="linen"; k.boots="leather"; }
  if (equipped && guardianDaggerOn(bits)) k.left=k.right="dagger";
  return k;
}
export function portrait(c:Ctx,bits=0,equipped=false,head?:CharacterHead) {
  equipped ||= bits !== 0;
  if (!art || (equipped && !outfitReady(bits))) return false;
  const {width:w,height:h}=c.canvas;
  c.clearRect(0,0,w,h);
  if (art.gale) {
    art.gale.draw(c,dressed(art.img,bits,equipped,head),kit(bits,equipped),{
      x:w/2,y:h*.95,size:Math.min(w/460,h/500),side:1,mode:"idle",cycles:0,ms:0,calm:true,swap:galeControls.swap,
    });
    return true;
  }
  art.rig.draw(c,dressed(art.img,bits,equipped,head),kit(bits,equipped),w/2,h*.95,Math.min(w/335,h/496),1,art.rig.pose(0,0));
  return true;
}
export function ground(c:Ctx,p:WarriorView,now:number,calm:boolean) {
  if(p.life.kind!=="alive")return;
  if(members.get(p)?.step){
    c.save();c.translate(p.x,p.y);windOrbit(c,now,false,calm);c.restore();
  }
  if(!p.action)return;
  const m=KNIFE_MOVES.get(p.action.move.moveId);
  if(!m)return;
  const ms=(now-p.action.startAt)*1000;
  if(m.moveId===D.gust.id)gustRing(c,p.x,p.y,ms,calm);
  else{
    c.save();c.translate(p.x,p.y);
    technique(c,m,ms,p.action.angle,false,calm);
    c.restore();
  }
}
export function paint(c:Ctx,p:WarriorView,now:number,calm=false,preview?:PreviewBlades) {
  const b=members.get(p);
  if(!b||!art)return;
  const {rig,paths}=art;
  const equipped=p.starterOutfit || p.rigBits!==0;
  const worn=kit(p.rigBits,equipped);
  const img=dressed(art.img,p.rigBits,equipped,p.look.head,preview);
  const d=Math.hypot(p.wx-b.x,p.wy-b.y);
  b.x=p.wx;b.y=p.wy;
  const alive=p.life.kind==="alive";
  const move=p.action && KNIFE_MOVES.get(p.action.move.moveId);
  const gust=move?.moveId===D.gust.id;
  const a=alive && (move || p.action?.move.moveId==="assassin.basic") ? p.action : undefined;
  const moving=alive && p.moving && !a;
  if(moving&&!b.moving){ b.start=now;b.walked=.47*rig.stride; }
  b.moving=moving;
  if(moving&&d<100)b.walked+=d*rig.screen/ASSASSIN_SCALE;
  if (art.gale && p.isSelf && !move) {
    const walk=galeControls.walk;
    const cycle=moving ? (cycles.get(p)??.47)+(d<100?d:0)/art.gale.stride(walk) : .47;
    cycles.set(p,cycle);
    const mode=a?"attack":moving?(walk?"walk":"run"):"idle";
    const ms=a?Math.max(0,(now-a.startAt)*1000*art.gale.duration/a.move.durationMs):now*1000;
    const side=a?.facing??p.facing;
    c.save();
    c.translate(p.x,p.y);
    if(p.disconnected)c.globalAlpha*=.4;
    if(!alive){c.rotate(-side*1.12);c.globalAlpha*=.68;}
    art.gale.draw(c,img,worn,{x:0,y:0,size:ASSASSIN_SCALE/UNIT,side,mode,cycles:cycle,ms,calm,swap:galeControls.swap});
    if(b.step && alive)windOrbit(c,now,true,calm);
    c.restore();
    return;
  }
  const lean=b.lean.sample(now,moving,!!a||!alive);
  const base=rig.pose(now*1000,b.walked,moving?Math.min(1,(now-b.start)/.092):0,lean);
  const ms=a?(now-a.startAt)*1000:0;
  const times=move?.beats.map(b=>b.atMs)??[];
  const spinning=move?.moveId===D.storm.id;
  const shadow=move && (move.moveId===D.night.id || move.moveId===D.lunge.id);
  let poseMs=ms;
  if(move && !gust && !shadow){
    const first=times[0]!,second=times[1];
    if(ms<=first)poseMs=170*ms/first;
    else if(!second)poseMs=170+450*(ms-first)/(move.durationMs-first);
    else if(ms<=second)poseMs=170+180*(ms-first)/(second-first);
    else poseMs=350+270*(ms-second)/(move.durationMs-second);
  }
  const r=move?.moveId===D.step.id ? rig.focus(ms,base)
    : move?.moveId===D.spin.id ? rig.doubleTurn(ms,base,times,move.durationMs,calm)
    : move?.moveId===D.venom.id ? rig.levelCut(ms,base)
    : move && (move.moveId===D.mist.id || move.moveId===D.maze.id) ? rig.throwPose(ms,base,times,move.durationMs)
    : shadow ? rig.shadowStrike(ms,base,times,move.durationMs) : spinning ? rig.whirl(ms,base,times,move.durationMs) : a ? rig.strike(poseMs,base,!!move) : base;
  const side=a?.facing??p.facing,k=ASSASSIN_SCALE/UNIT;
  c.save();
  c.translate(p.x,p.y);
  if(p.disconnected)c.globalAlpha*=.4;
  if(!alive){c.rotate(-side*1.12);c.globalAlpha*=.68;}
  if(b.blink){
    const age=(now-b.blink.start)*1000;
    if(age>=520 || !alive)delete b.blink;
    else{
      c.save();c.translate(b.blink.x-p.x,b.blink.y-p.y);
      blinkSmoke(c,age,false,calm);
      if(!calm && age<410){
        c.save();c.globalAlpha*=.77*(1-age/410);
        c.filter="brightness(0.3) saturate(0.6)";
        rig.draw(c,img,worn,0,-age*.035,k,b.blink.face,rig.strike(62,base,true));
        c.restore();
      }
      c.restore();
      blinkSmoke(c,age,true,calm);
    }
  }
  rig.draw(c,img,worn,0,0,k,side,r);
  if(b.step && alive)windOrbit(c,now,true,calm);
  if(a && (!move||gust))rig.drawSlashes(c,paths,ms,r,0,0,k,side,gust,worn);
  if(a&&gust)gustFan(c,ms,a.angle,calm);
  else if(a&&move)technique(c,move,ms,a.angle,true,calm);
  c.restore();
}

const cycles=new WeakMap<WarriorView,number>();
type Contact = {at:number; x:number; y:number; side:number; i:number};
// Per world, in demo coordinates. Match the index delivered before showDamage
// against the same server action and target, even if the attacker has moved.
export class GaleContacts {
  private pending?: {action:string; target:string; i:number};
  private flashes:Contact[]=[];
  remember(action:string,target:string|undefined,i:number) {
    if (target) this.pending={action,target,i};
  }
  confirm(action:string|undefined,target:string|undefined,x:number,y:number,attacker:WarriorView,now:number) {
    const hit=this.pending;
    if(!art?.gale||!hit||action!==hit.action||target!==hit.target||hit.i<0||hit.i>=art.gale.beats.length)return;
    delete this.pending;
    const dx=x-attacker.x,dy=y-attacker.y,len=Math.hypot(dx,dy)||1;
    this.flashes.push({at:now,x:x-11/UNIT*dx/len,y:y-(30+11*dy/len)/UNIT,side:dx<0?-1:1,i:hit.i});
  }
  draw(c:Ctx,now:number,calm:boolean) {
    if(!art?.gale)return;
    while(this.flashes.length&&now-this.flashes[0]!.at>=.35)this.flashes.shift();
    if(calm)return;
    const size=ASSASSIN_SCALE/UNIT;
    for(const h of this.flashes){
      c.save();
      c.translate(h.x,h.y);c.scale(h.side*size,size);
      art.gale.impact(c,Math.max(0,(now-h.at)*1000),{ms:0,i:h.i,x:0,y:0});
      c.restore();
    }
  }
  reset(){this.flashes.length=0;delete this.pending;}
}
