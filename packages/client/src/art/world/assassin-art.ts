import { technique } from "./assassin-fx.ts";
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
const members = new WeakMap<WarriorView,{lean:StrideLean,x:number,y:number,walked:number,start:number,moving:boolean,step:boolean}>();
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
export function set(p:WarriorView,on:boolean,step=false) {
  if (!on) { members.delete(p); return; }
  const current=members.get(p);
  if(current)current.step=step;
  else {
    members.set(p,{lean:new StrideLean(),x:p.wx,y:p.wy,walked:0,start:0,moving:false,step});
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
  if(p.life.kind!=="alive")return;
  if(members.get(p)?.step) {
    c.save();c.translate(p.x,p.y-12);c.scale(1,.42);
    c.rotate(calm?0:now*4);
    for(let i=0;i<3;i++){
      c.rotate(Math.PI*2/3);
      c.strokeStyle="#88ffe0";c.lineWidth=2;c.beginPath();c.arc(0,0,37,0,1.23);c.stroke();
      c.fillStyle="#efffff";c.fillRect(35,-3,4,7);
    }
    c.restore();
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
export function paint(c:Ctx,p:WarriorView,now:number,calm=false) {
  const b=members.get(p);
  if(!b||!art)return;
  const {rig,img,paths}=art;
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
  const lean=b.lean.sample(now,moving,!!a||!alive);
  const base=rig.pose(now*1000,b.walked,moving?Math.min(1,(now-b.start)/.092):0,lean);
  const ms=a?(now-a.startAt)*1000:0;
  const times=move?.beats.map(b=>b.atMs)??[];
  const spinning=move && [D.spin.id,D.storm.id,D.maze.id].includes(move.moveId);
  // Retime the approved IK poses to each contact, including a second pair on Night.
  let poseMs=ms;
  if(move && !gust){
    const pair=times.length===4 && ms>=(times[1]!+times[2]!)/2 ? 2 : 0;
    const from=pair?(times[1]!+times[2]!)/2:0;
    const to=times.length===4 && !pair?(times[1]!+times[2]!)/2:move.durationMs;
    const first=times[pair]!, second=times[pair+1];
    if(ms<=first)poseMs=170*(ms-from)/(first-from);
    else if(!second)poseMs=170+450*(ms-first)/(to-first);
    else if(ms<=second)poseMs=170+180*(ms-first)/(second-first);
    else poseMs=350+270*(ms-second)/(to-second);
  }
  const r=spinning ? rig.whirl(ms,base,times,move.durationMs) : a ? rig.strike(poseMs,base,!!move) : base;
  const side=a?.facing??p.facing,k=ASSASSIN_SCALE/UNIT;
  c.save();
  c.translate(p.x,p.y);
  if(p.disconnected)c.globalAlpha*=.4;
  if(!alive){c.rotate(-side*1.12);c.globalAlpha*=.68;}
  if(move?.moveId===D.lunge.id && !calm && ms>70 && ms<310){
    c.save();c.globalAlpha*=.25;
    for(let i=1;i<=3;i++){
      rig.draw(c,img,kit(p.rigBits),-i*22*Math.cos(a!.angle),-i*22*Math.sin(a!.angle),k,side,r);
      c.globalAlpha*=.55;
    }
    c.restore();
  }
  rig.draw(c,img,kit(p.rigBits),0,0,k,side,r);
  if(a && (!move||gust))rig.drawSlashes(c,paths,ms,r,0,0,k,side,gust);
  if(a&&gust)gustFan(c,ms,a.angle,calm);
  else if(a&&move)technique(c,move,ms,a.angle,true,calm);
  c.restore();
}
