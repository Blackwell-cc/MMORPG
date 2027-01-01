import type { AreaShape } from "@upclass/shared";
import { QUEEN_COMBAT as cfg, QUEEN_MOVES as moves } from "@upclass/shared/data/queen.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { angleTo, distance, type Point } from "@upclass/shared/rules/geometry.ts";

export type QueenArea = Extract<AreaShape,{shape:"circle"}> & {queen:NonNullable<Extract<AreaShape,{shape:"circle"}>["queen"]>};
const {cos,sin,PI,abs}=Math, body=PLAYER.bodyRadius;
const offset=(p:Point,a:number,l:number)=>({x:p.x+cos(a)*l,y:p.y+sin(a)*l});

// V3: area and aim are frozen at windup. A dash hits only its swept segment.
export function queenContact(area:QueenArea,p:Point,from=0,to=area.queen.length){
  const {index,angle,marks}=area.queen;
  const m=moves[index]!,dx=p.x-area.x,dy=p.y-area.y;
  const x=dx*cos(angle)+dy*sin(angle), y=dy*cos(angle)-dx*sin(angle);
  if(m.id==="leaves")return marks.some(q=>distance(q,p)<=m.radius+body);
  if(m.id==="glide")return x>=from-body && x<=to+body && abs(y)<=m.width/2+body;
  if(m.id==="cross")return m.anglesDeg.some(deg=>{
    const a=deg*PI/180, u=x-m.centerDistance;
    return abs(u*cos(a)+y*sin(a))<=m.length/2+body && abs(y*cos(a)-u*sin(a))<=m.width/2+body;
  });
  const r=Math.hypot(x,y), noon=m.id==="noon";
  return r<=(noon?m.outerRadius:m.reach)+body && r>=(noon?m.innerRadius:0)-body &&
    (r<=body || Math.atan2(abs(y),noon?abs(x):x)<=(noon?m.sectorDeg:m.angleDeg)*PI/360+Math.asin(body/r));
}

export function queenAim(index:number,b:Point,targets:[string,Point][],world:CollisionWorld,home:Point){
  const m=moves[index]!,far=[...targets].reverse();
  const open=(q:Point,r:number)=>distance(q,home)<=cfg.leashRadius&&!isBlocked(world,q.x,q.y,r);
  for(const [sid,p] of m.id==="glide"?far:targets){
    const angle=angleTo(b,p);
    const area:QueenArea={shape:"circle",x:b.x,y:b.y,radius:0,queen:{index,angle,length:0,marks:[]}};
    const cast=area.queen;
    if(m.id==="leaves"){
      for(const [,q] of [targets[0]!,...far]){
        if(cast.marks.every(v=>distance(q,v)>=m.minSpacing))cast.marks.push({x:q.x,y:q.y});
        if(cast.marks.length>=m.maxTargets)break;
      }
    }
    if(m.id==="glide"){
      const end=Math.min(m.reach,distance(b,p)+108);
      for(let l=4;l<=end&&open(offset(b,angle,l),cfg.bodyRadius);l+=4)cast.length=l;
      if(cast.length<40)continue;
    }
    if(m.id!=="noon"&&!queenContact(area,p))continue;
    // Leave an exit on foot after a 500 ms reaction, including beside rocks.
    const escape=(q:Point)=>{
      if(!queenContact(area,q))return true;
      const limit=PLAYER.bossEscapeSpeed*(m.windupMs-500)/1000;
      for(let i=0;i<24;i++){
        for(let l=6;l<=limit;l+=6){
          const v=offset(q,angle+PI/2+i*PI/12,l);
          if(!open(v,body))break;
          if(!queenContact(area,v))return true;
        }
      }
      return false;
    };
    if(targets.every(([,q])=>escape(q)))return {area,sid};
    if(m.id==="leaves")break;
  }
}
