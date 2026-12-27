import { GUST, GUST_MOVE } from "@upclass/shared/data/assassin.ts";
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
const members = new WeakMap<WarriorView,{lean:StrideLean,x:number,y:number,walked:number,start:number,moving:boolean}>();
async function prepare() {
  const rig = await import("./codex/assassin/assassin.mjs");
  const img = await rig.load({approved,partsAtlas,shadow,face,parts,archer,hunter,mantles,scholar,"atlas-jacket":jacket,"atlas-sky":sky});
  return {rig,img,paths:rig.trails(rig.pose(0,0))};
}
let art:Awaited<ReturnType<typeof prepare>>|undefined;
let loading:Promise<void>|undefined;
export function ready() {
  return loading ??= prepare().then(data=>{ art=data; });
}
export function has(p:WarriorView) { return members.has(p); }
export function set(p:WarriorView,on:boolean) {
  if (!on) { members.delete(p); return; }
  if (!members.has(p)) {
    members.set(p,{lean:new StrideLean(),x:p.wx,y:p.wy,walked:0,start:0,moving:false});
    void ready();
  }
}
function kit(bits:number) {
  const k={...art!.rig.sets.assassin};
  if(bits&1){ k.body="armor"; k.gloves="steel"; }
  if(bits&2){ k.legs="linen"; k.boots="leather"; }
  return k;
}
export function portrait(c:Ctx,bits=0) {
  if (!art) return false;
  const {width:w,height:h}=c.canvas;
  c.clearRect(0,0,w,h);
  art.rig.draw(c,art.img,kit(bits),w/2,h*.95,Math.min(w/335,h/496),1,art.rig.pose(0,0));
  return true;
}
export function ground(c:Ctx,p:WarriorView,now:number,calm:boolean) {
  if(p.life.kind==="alive" && p.action?.move.moveId===GUST.id)
    gustRing(c,p.x,p.y,(now-p.action.startAt)*1000,calm);
}
export function paint(c:Ctx,p:WarriorView,now:number,calm=false) {
  const b=members.get(p);
  if(!b||!art)return;
  const {rig,img,paths}=art;
  const d=Math.hypot(p.wx-b.x,p.wy-b.y);
  b.x=p.wx;b.y=p.wy;
  const alive=p.life.kind==="alive";
  const gust=p.action?.move.moveId===GUST.id;
  const a=alive && (gust || p.action?.move.moveId==="assassin.basic") ? p.action : undefined;
  const moving=alive && p.moving && !a;
  if(moving&&!b.moving){ b.start=now;b.walked=.47*rig.stride; }
  b.moving=moving;
  if(moving&&d<100)b.walked+=d;
  const lean=b.lean.sample(now,moving,!!a||!alive);
  const base=rig.pose(now*1000,b.walked,moving?Math.min(1,(now-b.start)/.092):0,lean);
  const ms=a?(now-a.startAt)*1000*(gust?GUST_MOVE.durationMs:800)/a.move.durationMs:0;
  const r=a?rig.strike(ms,base,gust):base;
  const side=a?.facing??p.facing,k=rig.screen/UNIT;
  c.save();
  c.translate(p.x,p.y);
  if(p.disconnected)c.globalAlpha*=.4;
  if(!alive){c.rotate(-side*1.12);c.globalAlpha*=.68;}
  rig.draw(c,img,kit(p.rigBits),0,0,k,side,r);
  if(a)rig.drawSlashes(c,paths,ms,r,0,0,k,side,gust);
  if(a&&gust)gustFan(c,ms,a.angle,calm);
  c.restore();
}
