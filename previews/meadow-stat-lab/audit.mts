import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { OPENING, basicCycle, basicPower, openingFactor, openingJobExp } from "../../packages/shared/src/rules/class-opening.ts";
import { progressionCombat } from "../../packages/shared/src/rules/derived-stats.ts";
import { applyShieldHit } from "../../packages/shared/src/rules/monster-shield.ts";
import { MEADOW_DROPS } from "../../packages/shared/src/data/youngleaf.ts";
import { ITEM } from "../../packages/shared/src/data/items.ts";
import { EXP_TO_NEXT } from "../../packages/shared/src/data/progression.ts";
import { applyJobExpGain, jobExpFromBaseExp } from "../../packages/shared/src/rules/growth.ts";
import { TRAINEE_JOB_ID } from "../../packages/shared/src/data/combat-stats.ts";
const read=(file:string)=>JSON.parse(readFileSync(new URL("../../data/Monster/"+file+".json",import.meta.url),"utf8"));
const roles=Object.keys(OPENING) as (keyof typeof OPENING)[];
const targets=[...Object.keys(MEADOW_DROPS), ...read("hollowwood-levels/index").files.map((s:string)=>"hollowwood-levels/"+s.slice(0,-5))];
type Profile={level:number,maxHp:number,maxShield:number,basicDamage:number,exp:number};
const rows = targets.flatMap(key=>{
  const d=read(key).design;
  return (d.levelProfiles as Profile[]).map(p=>{
    const level=Math.min(10,p.level);
    const timings=roles.map(role=>{
      const c=progressionCombat({level,jobId:TRAINEE_JOB_ID,stats:OPENING[role]},"level");
      const {moves}=basicCycle(role);
      let target={hp:p.maxHp,shield:p.maxShield,stunUntil:0};
      let now=0;
      for(let i=0;i<100;i++){
        const move=moves[i%moves.length]!,beat=move.beats[0]!;
        const at=now+beat.atMs;
        const damage=Math.round(basicPower(role,move.moveId,beat.damage)*openingFactor(role,level,c));
        const hit=applyShieldHit(target,{...d.combat.shield,max:p.maxShield},damage,at);
        if(hit.killed)return {hits:i+1,seconds:+(at/1000).toFixed(3),cycle:+((now+move.durationMs)/1000).toFixed(3)};
        target={hp:hit.hpAfter,shield:hit.shieldAfter,stunUntil:hit.stunUntil};
        now+=move.durationMs;
      }
      throw Error(key);
    });
    return {key,...p,level,monsterLevel:p.level,job:MEADOW_DROPS[key]?openingJobExp(p.exp):jobExpFromBaseExp(p.exp),timings};
  });
});
for(const site of read("meadow-levels/sites").sites)assert.ok(rows.some(r=>r.key===site.key&&r.monsterLevel===site.level));
const path=["leaf-slime","puffcap","sprout-bun","pebble-crab","pebble-crab","acorn-beetle","acorn-beetle","rookie-goblin","rookie-goblin"];
let carry=0,job=0,originalJob=0,kills=0,firstJob=0;
const seconds=roles.map(()=>0);
const noDrop=new Map<string,number>();
for(const [i,key] of path.entries()){
  const row=rows.find(r=>r.key===key&&r.monsterLevel===i+1)!;
  const need=EXP_TO_NEXT[i]!;
  while(carry<need){
    carry+=row.exp;
    job+=row.job;
    originalJob+=jobExpFromBaseExp(row.exp);
    kills++;
    if(!firstJob && applyJobExpGain(1,0,job).jobLevel>1)firstJob=kills;
    row.timings.forEach((t,n)=>seconds[n]!+=t.cycle);
    for(const d of MEADOW_DROPS[key]!)noDrop.set(d.itemTypeId,(noDrop.get(d.itemTypeId)??1)*(1-d.winnerChance!));
  }
  carry-=need;
}
const p=(id:string)=> +((1-noDrop.get(id)!)*100).toFixed(3);
const weapons=[ITEM.trackerSword,ITEM.leafStaff,ITEM.acornBow].map(p);
assert.equal(new Set(weapons).size,1);
const report={kills,job,originalJob,firstJob,baseJobLv:applyJobExpGain(1,0,originalJob).jobLevel,jobLv:applyJobExpGain(1,0,job).jobLevel,seconds:seconds.map(t=>+t.toFixed(2)),weapons,ring:p(ITEM.amberRing),profiles:rows.length};
assert.ok(Math.max(...seconds)/Math.min(...seconds)<1.08);
console.log(report);
const csv=["monster,monsterLevel,playerLevel,hp,shield,baseExp,jobExp,"+roles.map(r=>r+"Hits,"+r+"Seconds,"+r+"Cycle").join(","),
  ...rows.map(r=>[r.key,r.monsterLevel,r.level,r.maxHp,r.maxShield,r.exp,r.job,...r.timings.flatMap(t=>[t.hits,t.seconds,t.cycle])].join(","))];
console.log(csv.filter(s=>/^(leaf-slime,1|rookie-goblin,1|hollowwood-levels\/thorn-chestnut,10)/.test(s)));
if(process.argv.includes("--write")) writeFileSync(new URL("audit.csv",import.meta.url),csv.join("\n")+"\n");
