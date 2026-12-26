import { MAGE_BASIC, MAGE_RANGE } from "./mage.ts";
import type { MoveDef } from "./moves.ts";

export const TRIAL_MAGE_DURATION = 1050;
export const FIRE_BALL = "mage541.fire.1";
export const FLAME_PILLAR = "mage541.fire.2";
export const FIRE_CAST_MS = 800;
export const PILLAR_CAST_MS = 900;
export const PILLAR_BURN_BONUS = 0.15;
export function pillarPercent(rank:number) {
  return 75 + 10 * (Math.min(3, Math.max(1,rank)) - 1);
}
export const ICE_LANCE = "mage541.ice.1";
export const FROST_NOVA = "mage541.ice.2";
export const CHAIN_LIGHTNING = "mage541.lightning.1";
export const THUNDER_SPEAR = "mage541.lightning.2";
export const EARTH_SPIKE = "mage541.earth.1";
export const EARTH_CRUSH = "mage541.earth.2";
export const EARTH_CAST_MS = 500;
export const isEarthCast = (id:string) => id===EARTH_SPIKE || id===EARTH_CRUSH;
export const CHAIN_LIMIT = 5;
export const CHAIN_INTERVAL = 90;

const elements = new Map([
  [ICE_LANCE, {name:"Ice Lance", cast:600, cooldown:1800, mp:11, size:38, power:[100,110,120,130,140]}],
  [FROST_NOVA, {name:"Frost Nova", cast:300, cooldown:5000, mp:18, size:184, power:[145,165,185]}],
  [CHAIN_LIGHTNING, {name:"Chain Lightning", cast:400, cooldown:1500, mp:10, size:162, power:[90,100,110,120,130]}],
  [THUNDER_SPEAR, {name:"Thunder Spear", cast:600, cooldown:3500, mp:17, size:47, power:[135,155,175]}],
]);
export function elementSpell(id:string) { return elements.get(id); }

type Shape = "disk" | "line" | "chain" | "single";
export interface TrialMageAttack {
  move: MoveDef;
  shape: Shape;
  size: number;
  mp: number;
  rank: number;
  support?: "shield" | "haste" | "power" | "slow" | "reveal";
  status?: "burn" | "chill" | "freeze" | "shock" | "stagger" | "stun";
}

export function trialMageAttack(id: string | undefined, learned?: number): TrialMageAttack | undefined {
  const spell=id && elementSpell(id);
  if (id && spell) {
    const rank=Math.min(spell.power.length,Math.max(1,learned ?? 1));
    const nova=id===FROST_NOVA;
    const damage=spell.power[rank-1]!/10;
    const beats=[{atMs:spell.cast,damage,reach:MAGE_RANGE,push:0,hitStopMs:0,lunge:0}];
    if (id===THUNDER_SPEAR) beats.push({...beats[0]!, atMs:spell.cast+340,damage:4+rank*2/3});
    return {
      rank, mp:spell.mp, size:spell.size,
      shape:nova ? "disk" : id===CHAIN_LIGHTNING ? "chain" : "line",
      status:nova ? "freeze" : id===ICE_LANCE && rank===5 ? "chill" : undefined,
      move:{...MAGE_BASIC,moveId:id,name:spell.name,targeting:nova?"self":"lock",
        durationMs:spell.cast+300,cooldownMs:spell.cooldown,beats},
    };
  }
  if (id === FLAME_PILLAR) {
    const rank = Math.min(3, Math.max(1,learned ?? 1));
    // As with other Mage moves, ten base power corresponds to 100% of MATK.
    const damage = pillarPercent(rank) / 10;
    return {
      shape:"disk", size:96, mp:19, rank,
      move:{
        ...MAGE_BASIC, moveId:id, name:"Flame Pillar", durationMs:PILLAR_CAST_MS+TRIAL_MAGE_DURATION-FIRE_CAST_MS, cooldownMs:4000,
        beats:[0,380,760].map(offset => ({
          atMs:PILLAR_CAST_MS+offset, damage, reach:MAGE_RANGE, push:0, hitStopMs:0, lunge:0,
        })),
      },
    };
  }
  const support = /^mage541\.(shield|haste|power|slow|reveal)$/.exec(id ?? "")?.[1] as TrialMageAttack["support"];
  if (support) return {
    shape:"disk",size:support === "reveal" ? 360 : 150,mp:support === "reveal" ? 6 : 12,support,rank:learned ?? 10,
    move:{...MAGE_BASIC,moveId:id!,name:support,targeting:"self",durationMs:TRIAL_MAGE_DURATION,cooldownMs:6500,
      beats:(support==="slow" ? [500,1250,2000,2750,3500] : [500]).map(atMs=>({atMs,damage:0,reach:MAGE_RANGE,push:0,hitStopMs:0,lunge:0}))},
  };
  const match = /^mage541\.(fire|ice|lightning|earth|spirit)\.(1|2|3|advanced(?:1|5)?)$/.exec(id ?? "");
  if (!match) return;
  const [,element,stage] = match;
  const advanced = stage?.startsWith("advanced") ?? false;
  const advancedRank = learned ?? (stage === "advanced1" ? 1 : stage === "advanced5" ? 5 : 10);
  if (advanced && element === "spirit") return;
  const tier = advanced ? 3 : Number(stage);
  const radius = tier === 3 ? 110 : 72;
  const shape: Shape = advanced || element === "fire" || element === "earth" ? "disk"
    : element === "ice" ? "line" : element === "lightning" ? "chain" : tier === 3 ? "disk" : "single";
  const size = advanced ? (element === "fire" && advancedRank >= 5 || advancedRank === 10 ? 148 : 112) : element === "spirit" ? 72 : shape === "line" ? 28 : radius;
  const milestone = tier > 1 || (learned ?? 5) >= 5;
  const status = element === "fire" && !advanced && milestone ? "burn"
    : element === "ice" ? (advanced ? advancedRank >= 5 : tier === 3) ? "freeze" : advanced || milestone ? "chill" : undefined
    : element === "lightning" && !advanced && milestone ? "shock"
    : element === "earth" ? advanced ? advancedRank >= 5 ? "stagger" : undefined : tier === 3 ? "stun" : milestone ? "stagger" : undefined : undefined;
  // The Fire Ball beat releases a projectile. Only its arrival deals damage.
  const offsets = id === FIRE_BALL ? [FIRE_CAST_MS] : isEarthCast(id!) ? [EARTH_CAST_MS] :
    advanced && (element !== "fire" || advancedRank < 10) ? [500, 850, 1200] : [500];
  const power = advanced ? element === "fire" && advancedRank === 10 ? 55 : advancedRank === 10 ? 16 : advancedRank >= 5 && element === "lightning" ? 14 : 12 : element === "lightning" && tier === 3 ? 39 : [19,23,28][tier-1]!;
  return {
    shape, size, status, rank:advancedRank, mp:advanced ? 22 : element === "spirit" ? 8 : 13,
    move: {
      ...MAGE_BASIC, moveId:id!, name:`Mage ${element} ${stage}`,
      durationMs:TRIAL_MAGE_DURATION, cooldownMs:advanced ? 4500 : element === "spirit" ? 1150 : 2000,
      beats:offsets.map(atMs => ({ atMs, damage:power + (!advanced && learned !== undefined && tier < 3 ? learned-1 : 0), reach:MAGE_RANGE, push:0, hitStopMs:0, lunge:0 })),
    },
  };
}

type Point = {x:number; y:number};
export function trialMageTargets<T extends Point>(spell:TrialMageAttack,origin:Point,focus:Point,candidates:readonly T[]): T[] {
  const d = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y);
  switch (spell.shape) {
    case "single": return candidates.filter(item => item === focus);
    case "disk": return candidates.filter(item=>d(item,focus)<=spell.size);
    case "line": {
      const heading=Math.atan2(focus.y-origin.y,focus.x-origin.x);
      const x=Math.cos(heading),y=Math.sin(heading);
      return candidates.filter(item=>{
        const dx=item.x-origin.x,dy=item.y-origin.y;
        const along=dx*x+dy*y;
        return along>=0 && along<=MAGE_RANGE && Math.abs(dx*y-dy*x)<=spell.size;
      });
    }
    case "chain": {
      const remaining=new Set(candidates);
      const chain:T[]=[];
      let previous=focus;
      const limit=spell.move.moveId===CHAIN_LIGHTNING ? CHAIN_LIMIT : 3;
      for(let i=0;i<limit;i++){
        const next=[...remaining].filter(item=>d(item,previous)<=spell.size).sort((a,b)=>d(a,previous)-d(b,previous))[0];
        if(!next) break;
        chain.push(next);
        remaining.delete(next);
        previous=next;
      }
      return chain;
    }
  }
}

export const trialMageCooldownId = (id: string) => id.replace(/\.advanced[15]$/, ".advanced");
