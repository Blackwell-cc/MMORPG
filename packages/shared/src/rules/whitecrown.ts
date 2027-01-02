import type {MoveDef} from "../data/moves.ts";
import type {AreaShape} from "../protocol.ts";
import {angleTo,isInArea,type Point} from "./geometry.ts";

const deg=(v:number)=>v*Math.PI/180;

export function whitecrownMove(key:string|undefined,move:MoveDef,attackNumber:number,phase:boolean):MoveDef{
  const first=move.beats[0];
  if(!first)return move;
  if(key==="wc-shard" && attackNumber%3===0){
    return {...move,durationMs:move.durationMs+740-first.atMs,beats:[{...first,atMs:740}]};
  }
  if(key==="wc-crown" && phase){
    const firstDamage=Math.round(first.damage*.6);
    return {...move,durationMs:move.durationMs+610,beats:[
      {...first,damage:firstDamage},
      {...first,atMs:first.atMs+610,damage:first.damage-firstDamage}
    ]};
  }
  return move;
}

export function whitecrownAreas(key:string|undefined,area:AreaShape|undefined,move:MoveDef,
  attackNumber:number,phase:boolean,target?:Point):{first:AreaShape|undefined;second?:AreaShape}{
  if(!area)return {first:area};
  if(key==="wc-shard" && area.shape==="rect" && attackNumber%3===0)
    return {first:{...area,angle:area.angle-deg(25),secondAngle:area.angle+deg(25)}};
  if(key==="wc-crescent" && area.shape==="cone" && attackNumber%2===0)
    return {first:{...area,radius:172,innerRadius:82,spread:deg(160)}};
  if(key==="wc-cascade" && target && move.beats.length===2)
    return {first:area,second:{shape:"circle",x:target.x,y:target.y,radius:72}};
  if(key==="wc-crown" && area.shape==="cone" && phase)
    return {first:{...area,angle:area.angle-deg(38),spread:deg(100)},second:{...area,angle:area.angle+deg(38),spread:deg(100)}};
  return {first:area};
}

export function whitecrownRearFactor(elapsed:number,shield:number,direction:number,origin:Point,source:Point):number{
  return shield>0 && elapsed>=0 && elapsed<740 && Math.cos(angleTo(origin,source)-direction)<=-.5+1e-9?.8:1;
}

export function whitecrownContact(key:string,area:AreaShape,target:Point,damage:number):number|undefined{
  // The approved counterplay is based on the player's centre and the locked marks.
  if(!isInArea(area,target.x,target.y,0))return;
  if(key==="wc-reaper" && area.shape==="rect"){
    const along=(target.x-area.x)*Math.cos(area.angle)+(target.y-area.y)*Math.sin(area.angle);
    return Math.round(damage*(along>=149?1.15:.85));
  }
  return damage;
}
