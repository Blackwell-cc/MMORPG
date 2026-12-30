import type { MageBoltEvent } from "@upclass/shared";
import { ARCHER_PIERCE, PIERCE_PATH, SHAFT } from "@upclass/shared/data/archer.ts";
import { isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import type { MonsterBrain } from "./monsters.ts";

type Ray = NonNullable<MageBoltEvent["pierce"]>;
export interface PierceFlight {
  ray: Ray;
  releasedAt: number;
  traveled: number;
  pierced: Set<string>;
}

type Profile = { speed:number; halfWidth:number; nose:number; targets:number; shaft:number; reach:number };
const wind:Profile={...PIERCE_PATH,shaft:SHAFT,reach:ARCHER_PIERCE.beats[0].reach};
// The target sets direction once. Movement, death and retargeting cannot steer a released arrow.
export function firePierce(p: Point, target: Point, sight: CollisionWorld, releasedAt: number, rangeFactor = 1, path:Profile = wind): PierceFlight {
  const a = Math.atan2(target.y-p.y, target.x-p.x);
  const dx = Math.cos(a), dy = Math.sin(a);
  let length = 0;
  const reach = Math.round(path.reach * rangeFactor);
  while (length < reach) {
    const d = Math.min(reach, length + 4);
    if (isBlocked(sight,p.x+dx*d,p.y+dy*d,2)) break;
    length = d;
  }
  return {ray:{x:p.x,y:p.y,dx,dy,length}, releasedAt, traveled:0, pierced:new Set()};
}

// Sweep the distance traveled this tick so a fast shot cannot skip small targets.
// Sort by where the front enters each body, not by room insertion order.
export function pierceContacts(f: PierceFlight, now: number, mobs: Iterable<MonsterBrain>, sight: CollisionWorld, path:Profile = wind) {
  const {x,y,dx,dy,length} = f.ray;
  const front = Math.min(length, path.shaft + path.speed * (now-f.releasedAt)/1000);
  const contacts: {m: MonsterBrain; enter: number}[] = [];
  for (const m of mobs) {
    if (!m.alive || m.shieldedFrom(f.ray) || f.pierced.has(m.id)) continue;
    const u=m.state.x-x, v=m.state.y-y;
    const along=u*dx+v*dy, side=u*dy-v*dx;
    const radius=path.halfWidth+m.def.bodyRadius;
    if (along<0 || along>length || Math.abs(side)>radius) continue;
    // Widen the wind across the shot without advancing the first impact.
    // An elliptical front keeps the original depth at the centre, thinning to the wing tips.
    const half=(path.nose+m.def.bodyRadius)*Math.sqrt(Math.max(0,1-(side/radius)**2));
    if (along+half<f.traveled || along-half>front || !lineOfSight(sight,f.ray,m.state)) continue;
    contacts.push({m,enter:Math.max(0,along-half)});
  }
  f.traveled=front;
  return contacts.sort((a,b)=>a.enter-b.enter || a.m.id.localeCompare(b.m.id))
    .slice(0,path.targets-f.pierced.size);
}
