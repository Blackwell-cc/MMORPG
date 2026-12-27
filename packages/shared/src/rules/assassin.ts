import { GUST_MOVE, GUST_TARGETS } from "../data/assassin.ts";
import type { TargetCandidate } from "./combat.ts";
import { distance, isInArea, type Point } from "./geometry.ts";

// Prefer an actual monster whose direction catches the biggest group.
// At equal counts keep the nearest direction, with stable ties across clients.
export function gustTarget<T extends TargetCandidate>(p:Point, candidates:readonly T[], radius:number=GUST_MOVE.beats[0]!.reach, spread:number=GUST_MOVE.spread, cap:number=GUST_TARGETS) {
  const near = candidates.filter(m => m.hp > 0 && distance(p,m) <= radius)
    .sort((a,b) => distance(p,a)-distance(p,b) || a.id.localeCompare(b.id));
  let best:T | undefined, hits=0;
  for (const target of near) {
    const angle = Math.atan2(target.y-p.y, target.x-p.x);
    const cone = {shape:"cone" as const, x:p.x,y:p.y,angle,radius,spread};
    let count=0;
    for(const m of near) {
      if (isInArea(cone,m.x,m.y) && ++count === cap) return target;
    }
    if(count>hits){ best=target; hits=count; }
  }
  return best;
}
