// node --import tsx tools/oak-v3-balance.mjs
import assert from "node:assert/strict";
import {noviceCombat,noviceDefenseFactor} from "../packages/shared/src/rules/novice.ts";
import {applyShieldHit} from "../packages/shared/src/rules/monster-shield.ts";
import {OAK_MOVES,oakBudget} from "../packages/shared/src/data/oakheart.ts";
import {OAK_BOSS} from "../packages/shared/src/data/slime.ts";
for(const job of ["warrior","mage","cleric","archer","assassin"]){
  const hero=noviceCombat(12,job,{vit:5});
  const hits=OAK_MOVES.map(m=>Math.round(m.damage*noviceDefenseFactor(hero.def)));
  assert.ok(hits.at(-1)<hero.maxHp && hits.at(-1)+hits[0]>hero.maxHp);
  console.log(job,hero.maxHp,hero.def,hero.matk,hits);
}
// One equal post-armor contribution per second per player. Excludes misses,
// potion use, downtime and deaths. Times beyond 480s are extrapolations only.
function duration({maxHp,shieldMax},size,dps){
  let state={hp:maxHp,shield:shieldMax,stunUntil:0},phase=0,breaks=0;
  for(let sec=1;sec<=3600;sec++){
    for(let n=0;n<size;n++){
      const now=(sec-1+(n+1)/size)*1000;
      const r=applyShieldHit(state,OAK_BOSS.shield,dps,now,0,65);
      if(r.broke)breaks++;
      if(r.killed){assert.equal(breaks,3);return Math.ceil(now/1000)}
      const refill=phase<2 && r.hpAfter<=maxHp*(phase===0 ? .7 : .4);
      if(refill)phase++;
      state={hp:r.hpAfter,shield:refill?shieldMax:r.shieldAfter,stunUntil:r.stunUntil};
    }
  }
  throw Error("no result");
}
const old={maxHp:150000,shieldMax:25000};
for(const n of [1,3,5,10]){
  const stats=oakBudget(n);
  let lo=1,needed=600;
  while(needed>lo){const mid=Math.floor((lo+needed)/2);if(duration(stats,n,mid)>480)lo=mid+1;else needed=mid;}
  console.log(n,stats,"old150",duration(old,n,150),"new150",duration(stats,n,150),"new225",duration(stats,n,225),"minDpsEach",needed);
}
