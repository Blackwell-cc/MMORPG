import { MAGE_BASIC, MAGE_RANGE } from "./mage.ts";
import type { MoveDef } from "./moves.ts";

export const TRIAL_MAGE_DURATION = 1050;
export const FIRE_BALL = "mage541.fire.1";
export const FLAME_PILLAR = "mage541.fire.2";
export const FIRE_CAST_MS = 800;
export const PILLAR_CAST_MS = 900;
export const PILLAR_BURN_BONUS = 0.15;
export function pillarPercent(rank:number) {
  // (G4.38 28 ธ.ค. 2026) เดิม 75 + 10: ระดับ 1–3 คุ้มมานาน้อยกว่า Fire Ball ระดับเดียวกัน
  return 95 + 8 * (Math.min(5, Math.max(1,rank)) - 1);
}
export const ICE_LANCE = "mage541.ice.1";
export const FROST_NOVA = "mage541.ice.2";
export const CHAIN_LIGHTNING = "mage541.lightning.1";
export const THUNDER_SPEAR = "mage541.lightning.2";
export const EARTH_SPIKE = "mage541.earth.1";
export const EARTH_CRUSH = "mage541.earth.2";
export const EARTH_CAST_MS = 500;
/** (G5.111 28 ธ.ค. 2026) ท่าใหญ่ 4 ธาตุ: 5 ระดับ ดาเมจต่อระลอกเพิ่ม 20% ของ MATK ต่อระดับ */
export const ULTIMATE_RANKS = 5;
export const ultimatePower = (element:string,rank:number) =>
  (element==="fire"?16:14) + 2*(Math.max(1,Math.min(ULTIMATE_RANKS,rank))-1);
/** (G4.38 28 ธ.ค. 2026) ท่าใหญ่ใช้ได้บ่อยขึ้นทุกระดับ: 8 วินาทีที่ระดับ 1 เหลือ 6 วินาทีที่ระดับ 5 */
export const ultimateCooldown = (rank:number) => 8000 - 500*(Math.max(1,Math.min(ULTIMATE_RANKS,rank))-1);
export const isEarthCast = (id:string) => id===EARTH_SPIKE || id===EARTH_CRUSH;
export const CHAIN_LIMIT = 5;
export const CHAIN_INTERVAL = 90;

export const MAGE_COMMON_PASSIVES=["mage541.cooldown","mage541.haste","mage541.mana"] as const;
// Values are percentages except for Mana Flow (extra MP per second).
const growth:Record<string,readonly number[]>={
  "mage541.cooldown":[2,3,4,5,7,9,11,13,15,18],
  "mage541.haste":[2,3,4,6,8,10,12,15,18,22],
  "mage541.mana":[.4,.5,.6,.8,1,1.3,1.6,2,2.5,3],
};
export function mageBonus(id:string,rank:number) {
  return (id.endsWith(".passive")?[2,4,7,10,15]:growth[id])?.[rank-1]??0;
}

const elements = new Map([
  [ICE_LANCE, {name:"Ice Lance", cast:600, cooldown:1800, mp:11, size:38, power:[100,110,120,130,140,150,160,170,180,190]}],
  [FROST_NOVA, {name:"Frost Nova", cast:300, cooldown:4000, mp:18, size:184, power:[165,185,205,225,245]}],
  [CHAIN_LIGHTNING, {name:"Chain Lightning", cast:400, cooldown:1500, mp:10, size:162, power:[90,100,110,120,130,140,150,160,170,180]}],
  [THUNDER_SPEAR, {name:"Thunder Spear", cast:600, cooldown:3000, mp:17, size:47, power:[135,155,175,195,215]}],
]);
export function elementSpell(id:string) { return elements.get(id); }

type Shape = "disk" | "line" | "chain" | "single";
export interface TrialMageAttack {
  move: MoveDef;
  shape: Shape;
  size: number;
  mp: number;
  rank: number;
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
      status:nova ? "freeze" : id===ICE_LANCE && rank>=5 ? "chill" : undefined,
      move:{...MAGE_BASIC,moveId:id,name:spell.name,targeting:nova?"self":"lock",
        // (G4.38) จบพร้อมภาพ (mageClock ใช้ +250) เดิมเซิร์ฟเวอร์ค้างต่ออีก 50 ms
        durationMs:spell.cast+250,cooldownMs:spell.cooldown,beats},
    };
  }
  if (id === FLAME_PILLAR) {
    const rank = Math.min(5, Math.max(1,learned ?? 1));
    // As with other Mage moves, ten base power corresponds to 100% of MATK.
    const damage = pillarPercent(rank) / 10;
    return {
      shape:"disk", size:96, mp:19, rank,
      move:{
        ...MAGE_BASIC, moveId:id, name:"Flame Pillar", durationMs:PILLAR_CAST_MS+TRIAL_MAGE_DURATION-FIRE_CAST_MS, cooldownMs:3000,
        beats:[0,380,760].map(offset => ({
          atMs:PILLAR_CAST_MS+offset, damage, reach:MAGE_RANGE, push:0, hitStopMs:0, lunge:0,
        })),
      },
    };
  }
  if (!id) return;
  const final=/^mage541\.(fire|ice|lightning|earth)\.advanced$/.exec(id)?.[1];
  if (final) {
    const rank=Math.max(1,Math.min(ULTIMATE_RANKS,learned??1));
    const status=final==="ice"?"chill":final==="lightning"?"shock":final==="earth"?"stagger":undefined;
    return {
      shape:"disk",size:142,mp:28,rank,status,
      move:{...MAGE_BASIC,moveId:id,name:final+" ultimate",durationMs:1250,cooldownMs:ultimateCooldown(rank),
        beats:[1000,1350,1700].map(atMs=>({atMs,damage:ultimatePower(final,rank),reach:MAGE_RANGE,push:0,hitStopMs:0,lunge:0}))},
    };
  }
  if (id!==FIRE_BALL && !isEarthCast(id)) return;
  const crush=id===EARTH_CRUSH;
  const rank=Math.max(1,Math.min(crush?5:10,learned??1));
  const status=crush || rank>=5 ? id===FIRE_BALL?"burn":"stagger" : undefined;
  return {
    shape:"disk",size:72,mp:13,rank,status,
    move:{...MAGE_BASIC,moveId:id,name:id===FIRE_BALL?"Fire Ball":crush?"Rune Crush":"Earth Spike",
      // (G4.38) ท่าดินจบพร้อมภาพ (500 + 250): เดิมเซิร์ฟเวอร์ค้างต่ออีก 300 ms หลังภาพจบ
      durationMs:id===FIRE_BALL?TRIAL_MAGE_DURATION:EARTH_CAST_MS+250,cooldownMs:2000,
      beats:[{atMs:id===FIRE_BALL?FIRE_CAST_MS:EARTH_CAST_MS,damage:(crush?23:19)+rank-1,reach:MAGE_RANGE,push:0,hitStopMs:0,lunge:0}]},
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
