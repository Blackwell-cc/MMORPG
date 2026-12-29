import { GUST_MOVE, GUST_TARGETS, WIND_BLADE } from "../data/assassin.ts";
import type { TargetCandidate } from "./combat.ts";
import { distance, isInArea, type Point } from "./geometry.ts";

// Both cuts retain the close fan, then sweep a narrow lane beyond it.
export function gustContact(origin:Point, angle:number, target:Point, previous:number, front:number){
  const x=target.x-origin.x, y=target.y-origin.y;
  if(previous===0 && isInArea({shape:"cone",x:origin.x,y:origin.y,angle,
    radius:Math.min(front,WIND_BLADE.close),spread:GUST_MOVE.spread},target.x,target.y))return true;
  const along=x*Math.cos(angle)+y*Math.sin(angle);
  const side=Math.abs(y*Math.cos(angle)-x*Math.sin(angle));
  return along>=Math.max(previous, WIND_BLADE.close*.6) && along<=front && side<=WIND_BLADE.halfWidth;
}

// Prefer an actual monster whose direction catches the biggest group.
// At equal counts keep the nearest direction, with stable ties across clients.
export function gustTarget<T extends TargetCandidate>(p:Point, candidates:readonly T[], radius:number=GUST_MOVE.beats[0]!.reach, spread:number=GUST_MOVE.spread, cap:number=GUST_TARGETS, traveling=true) {
  const near = candidates.filter(m => m.hp > 0 && distance(p,m) <= radius)
    .sort((a,b) => distance(p,a)-distance(p,b) || a.id.localeCompare(b.id));
  let best:T | undefined, hits=0;
  for (const target of near) {
    const angle = Math.atan2(target.y-p.y, target.x-p.x);
    const cone = {shape:"cone" as const, x:p.x,y:p.y,angle,radius,spread};
    let count=0;
    for(const m of near) {
      if ((traveling ? gustContact(p,angle,m,0,radius) : isInArea(cone,m.x,m.y)) && ++count === cap) return target;
    }
    if(count>hits){ best=target; hits=count; }
  }
  return best;
}
